'use client';

import { useCallback, useEffect, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function useFetch(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const isStatic = url.startsWith('/data/');
      const endpoint = isStatic ? url : `${API_URL}${url}`;

      const token = sessionStorage.getItem('qaseer_access_token');

      if (isStatic) {
        const saved = sessionStorage.getItem(url);

        if (saved) {
          setData(JSON.parse(saved));
          return;
        }
      }

      const headers = {
        Accept: 'application/json',
      };

      if (token && !isStatic) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(endpoint, { headers });

      if (res.status === 401 && !isStatic) {
        sessionStorage.removeItem('qaseer_access_token');
        localStorage.removeItem('qaseer_user');
        window.location.href = '/login';
        return;
      }

      if (!res.ok) {
        throw new Error(`Server membalas dengan status ${res.status}.`);
      }

      const result = await res.json();

      if (!isStatic && result.success === false) {
        throw new Error(result.message || 'Gagal mengambil data.');
      }

      setData(isStatic ? result : result.data ?? result);

    } catch (err) {
      setError(err.message || 'Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load]);

  const saveData = (newData) => {
    setData(newData);

    if (url.startsWith('/data/')) {
      try {
        sessionStorage.setItem(url, JSON.stringify(newData));
      } catch {}
    }
  };

  return {
    data,
    setData: saveData,
    loading,
    error,
    retry: load,
  };
}