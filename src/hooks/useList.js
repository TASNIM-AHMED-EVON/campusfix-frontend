import { useCallback, useEffect, useState } from 'react';
import client from '../api/client.js';
import { errorMessage } from '../api/errors.js';

/** Loads a list from the API once, and lets the caller reload it after a change. */
export default function useList(url, failureMessage) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      const { data } = await client.get(url);
      setItems(data);
      setError('');
    } catch (err) {
      setError(errorMessage(err, failureMessage));
    } finally {
      setLoading(false);
    }
  }, [url, failureMessage]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, loading, error, setError, reload };
}
