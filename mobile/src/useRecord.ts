import { useCallback, useEffect, useState } from 'react';
import type { Request } from './api';

export function useRecord<T>(api: Request, path: `/api/${string}`) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision(count => count + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort('timeout'), 15_000);
    let active = true;
    api<T>(path, 'GET', undefined, controller.signal).then(value => {
      if (active) { setData(value); setError(''); }
    }).catch((reason: unknown) => {
      if (active) setError(controller.signal.aborted ? 'The request timed out.' : reason instanceof Error ? reason.message : 'Unable to load this section.');
    }).finally(() => {
      clearTimeout(timeout);
      if (active) setLoading(false);
    });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [api, path, revision]);
  return { data, error, loading, reload };
}

export function useWrite(reload: () => void) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function write(operation: () => Promise<unknown>, done?: () => void) {
    if (saving) return;
    setError('');
    setSaving(true);
    try { await operation(); done?.(); reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save.'); }
    finally { setSaving(false); }
  }
  return { saving, error, write };
}
