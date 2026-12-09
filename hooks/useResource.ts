import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatApiError } from '@/lib/api/client';

type State<T> = { data: T | null; error: string; loading: boolean };

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<State<T>>({ data: null, error: '', loading: true });
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setState((previous) => ({ ...previous, loading: true, error: '' }));
    load(controller.signal).then((data) => {
      if (!controller.signal.aborted) setState({ data, error: '', loading: false });
    }).catch((error) => {
      if (!controller.signal.aborted) setState((previous) => ({ ...previous, error: formatApiError(error), loading: false }));
    });
    return () => controller.abort();
  }, [load, revision]);

  return { ...state, refresh };
}

// useResource already fetches on mount. Refresh when a retained tab regains focus.
export function useRefreshOnFocus(refresh: () => void) {
  const hasFocused = useRef(false);
  useFocusEffect(useCallback(() => {
    if (hasFocused.current) refresh();
    hasFocused.current = true;
  }, [refresh]));
}
