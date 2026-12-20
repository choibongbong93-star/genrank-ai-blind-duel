interface Props {
  value: number | null; // 0..100
  tone: 'strong' | 'mixed' | 'split' | 'unknown';
  label?: string;
}

const TONE_COLOR: Record<string, string> = {
  strong: '#D7FF3F',
  mixed: '#FBBF24',
  split: '#FF5C7A',
  unknown: '#64748B',
};

export default function Gauge({ value, tone, label = 'AI 합의도' }: Props) {
  const v = value == null ? 0 : Math.max(0, Math.min(100, value));
  const R = 84;
  const cx = 110;
  const cy = 108;
  const arcLen = Math.PI * R;
  const dash = (v / 100) * arcLen;
  const d = `M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`;
  const color = TONE_COLOR[tone] || TONE_COLOR.unknown;

  return (
    <div className="gauge-wrap">
      <svg viewBox="0 0 220 140" className="gauge-svg" role="img" aria-label={`${label} ${value == null ? '측정 불가' : value + '점'}`}>
        <path d={d} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="18" strokeLinecap="round" />
        <path d={d} fill="none" stroke={color} strokeWidth="18" strokeLinecap="round" strokeDasharray={`${dash} ${arcLen}`} />
        <text x={cx} y={cy - 20} textAnchor="middle" className="gauge-num">
          {value == null ? '–' : value}
        </text>
        <text x={cx} y={cy + 4} textAnchor="middle" className="gauge-label">
          {label} / 100
        </text>
      </svg>
      <div className="gauge-scale">
        <span>0 크게 갈림</span>
        <span>100 한마음</span>
      </div>
    </div>
  );
}
