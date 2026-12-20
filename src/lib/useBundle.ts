import { useEffect, useState } from 'react';
import type { Bundle } from './types';
import { getCategory } from './api';

export interface BundleState {
  loading: boolean;
  bundle: Bundle | null;
  error: string | null;
}

export function useCategoryBundle(key: string | null): BundleState {
  const [state, setState] = useState<BundleState>({ loading: false, bundle: null, error: null });

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    setState((prev) => ({ loading: true, bundle: prev.bundle && prev.bundle.category.key === key ? prev.bundle : null, error: null }));
    getCategory(key)
      .then((bundle) => {
        if (!cancelled) setState({ loading: false, bundle, error: null });
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, bundle: null, error: '이 카테고리 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' });
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return state;
}
