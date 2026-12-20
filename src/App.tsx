import { useEffect, useState } from 'react';
import type { CategoryRow, Meta } from './lib/types';
import { getCategories, getMeta, pickStartCategory } from './lib/api';
import Header, { type TabId } from './components/Header';
import Footer from './components/Footer';
import QuizView from './components/QuizView';
import CompareView from './components/CompareView';
import ReportView from './components/ReportView';
import { IconRefresh } from './components/Icons';

function initialTab(): TabId {
  const t = new URLSearchParams(window.location.search).get('tab');
  return t === 'compare' || t === 'report' || t === 'quiz' ? t : 'quiz';
}

export default function App() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [tab, setTab] = useState<TabId>(initialTab);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    (async () => {
      try {
        const [m, c] = await Promise.all([getMeta(), getCategories()]);
        if (cancelled) return;
        setMeta(m);
        setCategories(c.categories);
        const qKey = new URLSearchParams(window.location.search).get('c');
        setSelectedKey(qKey && c.categories.some((x) => x.key === qKey) ? qKey : pickStartCategory(c.categories));
        setStatus('ready');
      } catch {
        if (cancelled) return;
        setStatus('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  useEffect(() => {
    if (status !== 'ready') return;
    const params = new URLSearchParams(window.location.search);
    params.set('tab', tab);
    if (selectedKey) params.set('c', selectedKey);
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  }, [tab, selectedKey, status]);

  if (status === 'loading') {
    return (
      <div className="splash">
        <span className="brand-mark brand-mark-lg" aria-hidden="true">
          6
        </span>
        <h1>AI 6인의 선택</h1>
        <p>GenRank.com 이번 주 데이터를 불러오는 중…</p>
        <div className="spinner" />
      </div>
    );
  }

  if (status === 'error' || !meta) {
    return (
      <div className="splash">
        <span className="brand-mark brand-mark-lg" aria-hidden="true">
          !
        </span>
        <h1>데이터를 불러오지 못했어요</h1>
        <p>네트워크 연결을 확인한 뒤 다시 시도해 주세요. 문제가 계속되면 잠시 후 다시 열어 주세요.</p>
        <button type="button" className="btn btn-primary" onClick={() => setAttempt((n) => n + 1)}>
          <IconRefresh width={18} height={18} /> 다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="app">
      <Header meta={meta} tab={tab} onTab={setTab} />
      <main className="wrap">
        {tab === 'quiz' && (
          <QuizView
            meta={meta}
            categories={categories}
            onOpenCompare={(key) => {
              setSelectedKey(key);
              setTab('compare');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {tab === 'compare' && (
          <CompareView
            meta={meta}
            categories={categories}
            selectedKey={selectedKey}
            onSelectKey={setSelectedKey}
            onOpenReport={() => {
              setTab('report');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {tab === 'report' && (
          <ReportView
            meta={meta}
            categories={categories}
            selectedKey={selectedKey}
            onSelectKey={setSelectedKey}
            onOpenCompare={() => {
              setTab('compare');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>
      <Footer meta={meta} />
    </div>
  );
}
