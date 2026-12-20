import type { Matrix, Surface } from '../lib/types';
import { pct } from '../lib/format';
import { SHORT_SURFACE_NAMES } from './RadarChart';

interface Props {
  matrix: Matrix;
  surfaces: Surface[];
  selected: string | null;
  onSelect: (name: string) => void;
  maxRows?: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function Heatmap({ matrix, surfaces, selected, onSelect, maxRows = 8 }: Props) {
  const rows = matrix.rows.slice(0, maxRows);
  const trials = matrix.trials || rows[0]?.cells?.[0]?.trials || 0;
  if (!rows.length) return <p className="empty-note">이 카테고리는 AI 서비스별 언급 데이터가 아직 없어요.</p>;

  return (
    <div className="heatmap-scroll">
      <table className="heatmap">
        <thead>
          <tr>
            <th className="hm-brand">브랜드</th>
            {surfaces.map((s) => (
              <th key={s.id} style={{ color: s.color }}>
                <span className="hm-dot" style={{ background: s.color }} />
                {SHORT_SURFACE_NAMES[s.id] || s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isSelected = selected === row.name;
            return (
              <tr
                key={row.name}
                className={isSelected ? 'is-selected' : ''}
                onClick={() => onSelect(row.name)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(row.name);
                  }
                }}
                role="button"
                aria-pressed={isSelected}
                aria-label={`${row.rank}위 ${row.name} — 레이더 차트로 보기`}
              >
                <th className="hm-brand">
                  <span className="hm-rank">{row.rank}</span>
                  <span className="hm-name">{row.name}</span>
                </th>
                {surfaces.map((s) => {
                  const cell = row.cells.find((c) => c.surface_id === s.id);
                  const mentions = cell?.mentions ?? 0;
                  const t = cell?.trials || trials || 1;
                  const rate = mentions / t;
                  // colour intensity relative to the surface's own maximum in this table
                  const maxMentions = Math.max(1, ...rows.map((r) => r.cells.find((c) => c.surface_id === s.id)?.mentions ?? 0));
                  const intensity = mentions / maxMentions;
                  return (
                    <td
                      key={s.id}
                      style={{ background: mentions === 0 ? 'rgba(255,255,255,0.03)' : hexToRgba(s.color || '#D7FF3F', 0.08 + 0.62 * intensity) }}
                      title={`${row.name} · ${s.name}: 답변 ${t}개 중 ${mentions}개 언급 (${pct(rate, 1)})`}
                    >
                      <span className={mentions === 0 ? 'hm-zero' : 'hm-val'}>{mentions}</span>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="table-foot">
        칸의 숫자는 AI 서비스마다 <b>답변 {trials}개 중 브랜드를 언급한 답변 수</b>예요. 색이 진할수록 많이 언급했고, 브랜드를 누르면 오른쪽 레이더가 바뀌어요.
      </p>
    </div>
  );
}
