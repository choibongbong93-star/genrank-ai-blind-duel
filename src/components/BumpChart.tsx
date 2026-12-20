import type { History, Ranking } from '../lib/types';
import { shortDate } from '../lib/format';

interface Props {
  history: History;
  rankings: Ranking[];
}

const LINE_COLORS = ['#D7FF3F', '#60A5FA', '#F08A5D', '#C084FC', '#34D399', '#FBBF24'];

export default function BumpChart({ history, rankings }: Props) {
  const weeks = history.weeks || [];
  if (weeks.length < 2 || !history.entities?.length) {
    return <p className="empty-note">아직 순위 추이 데이터가 충분하지 않아요.</p>;
  }
  const topNames = rankings.slice(0, 5).map((r) => r.name);
  const lines = topNames
    .map((name, idx) => {
      const entity = history.entities.find((e) => e.name === name);
      if (!entity) return null;
      const points = weeks.map((w) => {
        const p = entity.points.find((pt) => pt.week_start === w);
        return p?.rank ?? null;
      });
      return { name, idx, color: LINE_COLORS[idx % LINE_COLORS.length], points };
    })
    .filter(Boolean) as { name: string; idx: number; color: string; points: (number | null)[] }[];

  const allRanks = lines.flatMap((l) => l.points.filter((p): p is number => p != null));
  if (!allRanks.length) return <p className="empty-note">아직 순위 추이 데이터가 충분하지 않아요.</p>;
  const maxRank = Math.max(6, ...allRanks);
  const W = 680;
  const H = 270;
  const left = 40;
  const right = 150;
  const top = 18;
  const bottom = 34;
  const innerW = W - left - right;
  const innerH = H - top - bottom;
  const xOf = (i: number) => left + (weeks.length === 1 ? innerW / 2 : (i * innerW) / (weeks.length - 1));
  const yOf = (rank: number) => top + ((rank - 1) / Math.max(1, maxRank - 1)) * innerH;

  // label collision avoidance on the right edge
  type EndLabel = { name: string; idx: number; color: string; points: (number | null)[]; lastRank: number; lastIdx: number; labelY: number };
  const endLabels: EndLabel[] = lines
    .map((l) => {
      const lastRank = [...l.points].reverse().find((p) => p != null) ?? null;
      const lastIdx = l.points.map((p) => p != null).lastIndexOf(true);
      return { name: l.name, idx: l.idx, color: l.color, points: l.points, lastRank: lastRank as number, lastIdx };
    })
    .filter((l) => l.lastRank != null)
    .sort((a, b) => a.lastRank - b.lastRank)
    .map((l) => ({ ...l, labelY: 0 }));
  let lastY = -999;
  for (const l of endLabels) {
    l.labelY = Math.max(yOf(l.lastRank), lastY + 17);
    lastY = l.labelY;
  }

  return (
    <div className="bump-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="bump-svg" role="img" aria-label="최근 8주 상위 5개 브랜드 순위 추이">
        {Array.from({ length: maxRank }, (_, i) => i + 1).map((r) => (
          <g key={r}>
            <line x1={left} x2={W - right} y1={yOf(r)} y2={yOf(r)} stroke="rgba(255,255,255,0.07)" strokeWidth={1} />
            <text x={left - 12} y={yOf(r) + 4} textAnchor="end" className="bump-axis">
              {r}위
            </text>
          </g>
        ))}
        {weeks.map((w, i) => {
          if (i !== 0 && i !== weeks.length - 1 && i !== Math.floor((weeks.length - 1) / 2)) return null;
          return (
            <text key={w} x={xOf(i)} y={H - 10} textAnchor={i === 0 ? 'start' : i === weeks.length - 1 ? 'end' : 'middle'} className="bump-axis">
              {shortDate(w)}주
            </text>
          );
        })}
        {lines.map((l) => {
          const segs: string[] = [];
          let current = '';
          l.points.forEach((p, i) => {
            if (p == null) {
              if (current) segs.push(current);
              current = '';
              return;
            }
            current += `${current ? 'L' : 'M'}${xOf(i).toFixed(1)},${yOf(p).toFixed(1)} `;
          });
          if (current) segs.push(current);
          return (
            <g key={l.name}>
              {segs.map((d, i) => (
                <path key={i} d={d} fill="none" stroke={l.color} strokeWidth={l.idx === 0 ? 3.4 : 2.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.92} />
              ))}
              {l.points.map((p, i) =>
                p == null ? null : <circle key={i} cx={xOf(i)} cy={yOf(p)} r={l.idx === 0 ? 4.4 : 3.2} fill="#0B1020" stroke={l.color} strokeWidth={2.2} />,
              )}
            </g>
          );
        })}
        {endLabels.map((l) => (
          <g key={l.name}>
            <rect x={W - right + 8} y={(l.labelY as number) - 12} width={4} height={18} rx={2} fill={l.color} />
            <text x={W - right + 20} y={(l.labelY as number) + 3} className="bump-end">
              {l.lastRank}위 {l.name.length > 13 ? `${l.name.slice(0, 12)}…` : l.name}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
