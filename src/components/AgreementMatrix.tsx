import { SHORT_SURFACE_NAMES } from './RadarChart';

interface Props {
  ids: string[];
  names?: Record<string, string>;
  values: (number | null)[][];
}

function cellColor(v: number | null): string {
  if (v == null) return 'rgba(255,255,255,0.06)';
  const t = Math.max(0, Math.min(1, v));
  const hue = 8 + 126 * t; // red → amber → green
  const alpha = 0.22 + 0.62 * Math.abs(t);
  return `hsla(${hue}, 72%, 48%, ${alpha})`;
}

export default function AgreementMatrix({ ids, names = {}, values }: Props) {
  if (!ids.length) return null;
  return (
    <div className="agree-scroll">
      <table className="agree-matrix">
        <thead>
          <tr>
            <th />
            {ids.map((id) => (
              <th key={id}>{SHORT_SURFACE_NAMES[id] || names[id] || id}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ids.map((rowId, i) => (
            <tr key={rowId}>
              <th>{SHORT_SURFACE_NAMES[rowId] || names[rowId] || rowId}</th>
              {ids.map((colId, j) => {
                const v = values[i]?.[j];
                return (
                  <td key={colId} style={{ background: cellColor(v) }} title={`${names[rowId] || rowId} ↔ ${names[colId] || colId}: ${v == null ? '비교 불가' : v.toFixed(2)}`}>
                    {v == null ? '–' : v.toFixed(2)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="table-foot">
        두 AI가 상위 8개 브랜드의 <b>언급 수 순위</b>를 얼마나 비슷하게 매겼는지(스피어만 상관계수, 1에 가까울수록 같은 취향)예요.
      </p>
    </div>
  );
}
