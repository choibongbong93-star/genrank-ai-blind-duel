import type { CitationType } from '../lib/types';
import { pct } from '../lib/format';

const TYPE_COLORS: Record<string, string> = {
  portal: '#60A5FA',
  media: '#F87171',
  community: '#FBBF24',
  public: '#34D399',
  social: '#F472B6',
  directory: '#A78BFA',
  reference: '#22D3EE',
  shopping: '#FB923C',
  other: '#64748B',
};

interface Props {
  types: CitationType[];
  size?: number;
}

export default function DonutChart({ types, size = 168 }: Props) {
  const total = types.reduce((a, t) => a + t.count, 0);
  const R = 62;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 168 168" width={size} height={size} role="img" aria-label="AI가 인용한 출처 유형 분포">
        <circle cx="84" cy="84" r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="24" />
        {total > 0 &&
          types.map((t) => {
            const frac = t.count / total;
            const len = frac * C;
            const dash = `${Math.max(0, len - 2)} ${C - Math.max(0, len - 2)}`;
            const el = (
              <circle
                key={t.type}
                cx="84"
                cy="84"
                r={R}
                fill="none"
                stroke={TYPE_COLORS[t.type] || '#64748B'}
                strokeWidth="24"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                transform="rotate(-90 84 84)"
                strokeLinecap="butt"
              >
                <title>{`${t.label} ${pct(t.share, 1)}`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        <text x="84" y="80" textAnchor="middle" className="donut-center-num">
          {total.toLocaleString('ko-KR')}
        </text>
        <text x="84" y="98" textAnchor="middle" className="donut-center-label">
          인용 집계
        </text>
      </svg>
      <ul className="donut-legend">
        {types.map((t) => (
          <li key={t.type}>
            <i style={{ background: TYPE_COLORS[t.type] || '#64748B' }} />
            <span className="dl-label">{t.label}</span>
            <span className="dl-value">{pct(t.share, 0)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { TYPE_COLORS };
