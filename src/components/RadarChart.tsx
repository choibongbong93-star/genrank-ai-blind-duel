import type { Surface } from '../lib/types';
import { pct } from '../lib/format';

export const SHORT_SURFACE_NAMES: Record<string, string> = {
  chatgpt: 'ChatGPT',
  'naver-briefing': 'AI 브리핑',
  claude: 'Claude',
  gemini: 'Gemini',
  'google-aio': 'AI 개요',
  'naver-tab': 'AI탭',
};

interface Props {
  surfaces: Surface[];
  values: number[]; // mention rate per surface (0..1)
  compareValues?: number[] | null; // category average polygon
  brandName: string;
  compareName?: string;
}

export default function RadarChart({ surfaces, values, compareValues, brandName, compareName = '상위 5개 평균' }: Props) {
  const size = 340;
  const cx = size / 2;
  const cy = 172;
  const R = 96;
  const n = surfaces.length;
  if (!n) return null;

  const maxVal = Math.max(0.05, ...values, ...(compareValues || [0]));
  const scaleMax = Math.ceil(maxVal * 20) / 20; // round up to 5% steps

  const point = (i: number, value: number) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const r = (value / scaleMax) * R;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
  };
  const pathOf = (vals: number[]) => vals.map((v, i) => `${i === 0 ? 'M' : 'L'}${point(i, v)[0].toFixed(1)},${point(i, v)[1].toFixed(1)}`).join(' ') + ' Z';

  const rings = [0.25, 0.5, 0.75, 1];
  const labelPos = (i: number) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const r = R + 26;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle), cos: Math.cos(angle), sin: Math.sin(angle) };
  };

  return (
    <div className="radar-wrap">
      <svg viewBox={`0 0 ${size} 344`} role="img" aria-label={`${brandName} AI 서비스별 언급률 레이더 차트`} className="radar-svg">
        {rings.map((ring) => (
          <polygon
            key={ring}
            points={surfaces.map((_, i) => point(i, scaleMax * ring).join(',')).join(' ')}
            fill="none"
            stroke="rgba(255,255,255,0.10)"
            strokeWidth={1}
          />
        ))}
        {surfaces.map((_, i) => {
          const [x, y] = point(i, scaleMax);
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,0.10)" strokeWidth={1} />;
        })}
        {compareValues && (
          <path d={pathOf(compareValues)} fill="rgba(152,164,191,0.10)" stroke="rgba(152,164,191,0.75)" strokeWidth={1.6} strokeDasharray="5 4" />
        )}
        <path d={pathOf(values)} fill="rgba(215,255,63,0.16)" stroke="#D7FF3F" strokeWidth={2.4} strokeLinejoin="round" />
        {values.map((v, i) => {
          const [x, y] = point(i, v);
          return <circle key={i} cx={x} cy={y} r={4.2} fill={surfaces[i].color || '#D7FF3F'} stroke="#0B1020" strokeWidth={1.5} />;
        })}
        {surfaces.map((s, i) => {
          const lp = labelPos(i);
          const anchor = lp.cos > 0.25 ? 'start' : lp.cos < -0.25 ? 'end' : 'middle';
          const dy = lp.sin > 0.45 ? 18 : lp.sin < -0.45 ? -8 : 4;
          const textX = lp.x + (anchor === 'start' ? 10 : anchor === 'end' ? -10 : 0);
          const dotX = anchor === 'start' ? lp.x + 1 : anchor === 'end' ? lp.x - 1 : lp.x - 28;
          return (
            <g key={s.id}>
              <circle cx={dotX} cy={lp.y + dy - 4} r={3.5} fill={s.color || '#D7FF3F'} />
              <text x={textX} y={lp.y + dy} textAnchor={anchor} className="radar-label">
                {SHORT_SURFACE_NAMES[s.id] || s.name}
              </text>
              <text x={textX} y={lp.y + dy + 14} textAnchor={anchor} className="radar-value">
                {pct(values[i], 1)}
              </text>
            </g>
          );
        })}
        <text x={cx} y={10} textAnchor="middle" className="radar-scale">
          최대 {pct(scaleMax, 0)} · 답변 대비 언급률
        </text>
      </svg>
      <div className="legend radar-legend">
        <span className="legend-item">
          <i style={{ background: '#D7FF3F' }} />
          {brandName}
        </span>
        {compareValues && (
          <span className="legend-item muted">
            <i className="dashed" />
            {compareName}
          </span>
        )}
      </div>
    </div>
  );
}
