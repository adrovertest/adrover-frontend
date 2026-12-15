import { useCallback, useEffect, useState } from "react";

const inflightRequests = new WeakMap<
  () => Promise<unknown>,
  Promise<unknown>
>();

function loadOnce<T>(load: () => Promise<T>): Promise<T> {
  const cached = inflightRequests.get(load) as Promise<T> | undefined;
  if (cached) return cached;
  const request = load().finally(() => {
    inflightRequests.delete(load);
  });
  inflightRequests.set(load, request as Promise<unknown>);
  return request;
}

export function useClientResource<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const refresh = useCallback(() => setAttempt((value) => value + 1), []);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
      setError("");
    setData(null);
    loadOnce(load)
      .then((value) => {
        if (!cancelled) setData(value);
      })
      .catch((failure: unknown) => {
        if (!cancelled)
          setError(
            failure instanceof Error
              ? failure.message
              : "Could not load your account. Please try again.",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load, attempt]);
  return { data, loading, error, refresh };
}
