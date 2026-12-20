import type { CategoryRow } from '../lib/types';

interface Props {
  categories: CategoryRow[];
  activeKey: string | null;
  onChange: (key: string) => void;
  label?: string;
}

export default function CategoryChips({ categories, activeKey, onChange, label }: Props) {
  return (
    <div className="cat-row" role="tablist" aria-label={label || '카테고리 선택'}>
      {categories.map((c) => (
        <button
          key={c.key}
          type="button"
          role="tab"
          aria-selected={activeKey === c.key}
          className={`cat-chip ${activeKey === c.key ? 'is-active' : ''}`}
          onClick={() => onChange(c.key)}
        >
          <span aria-hidden="true">{c.emoji}</span>
          {c.name}
        </button>
      ))}
    </div>
  );
}
