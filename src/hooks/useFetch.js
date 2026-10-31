'use client';

import { useCallback, useEffect, useState } from 'react';

// Hook fetch dipakai semua halaman: kembalikan data, status loading, pesan error, dan fungsi retry.
export default function useFetch(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Server membalas dengan status ${res.status}.`);
      setData(await res.json());
    } catch (err) {
      setError(err.message || 'Periksa koneksi internet lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, setData, loading, error, retry: load };
}
