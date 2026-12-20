import type { Meta } from '../lib/types';
import { dataModeLabel } from '../lib/api';
import { IconBolt, IconBars, IconTarget } from './Icons';

export type TabId = 'quiz' | 'compare' | 'report';

export const TABS: { id: TabId; label: string; short: string; icon: typeof IconBolt }[] = [
  { id: 'quiz', label: '블라인드 1위', short: '퀴즈', icon: IconBolt },
  { id: 'compare', label: 'AI 서비스 비교', short: '비교', icon: IconBars },
  { id: 'report', label: 'AI 편향 리포트', short: '리포트', icon: IconTarget },
];

interface Props {
  meta: Meta;
  tab: TabId;
  onTab: (tab: TabId) => void;
}

export default function Header({ meta, tab, onTab }: Props) {
  const mode = dataModeLabel(meta);
  return (
    <header className="top">
      <div className="top-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            6
          </span>
          <div className="brand-text">
            <span className="brand-name">AI 6인의 선택</span>
            <span className="brand-sub">블라인드 1위 월드컵 · AI 편향 레이더</span>
          </div>
        </div>

        <nav className="tabbar" aria-label="화면 전환">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} type="button" className={`tabbtn ${active ? 'is-active' : ''}`} aria-current={active ? 'page' : undefined} onClick={() => onTab(t.id)}>
                <Icon width={17} height={17} />
                <span className="tab-label-full">{t.label}</span>
                <span className="tab-label-short">{t.short}</span>
              </button>
            );
          })}
        </nav>

        <div className="top-right">
          <span className={`mode-chip mode-${mode.tone}`} title={meta.notice || `데이터 출처: GenRank.com · ${meta.week_label}주`}>
            <i />
            {mode.label}
          </span>
          <span className="week-chip" title="측정 주 (일요일 시작)">
            {meta.week_label}주
          </span>
        </div>
      </div>
    </header>
  );
}
