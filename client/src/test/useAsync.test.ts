import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAsync } from '@/hooks/useAsync';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useAsync custom hook', () => {
  it('handles idle -> loading -> success and empty responses cleanly', async () => {
    const fn = vi.fn(async () => [] as string[]);
    const { result } = renderHook(() => useAsync(fn));

    expect(result.current.status).toBe('idle');
    expect(result.current.isLoading).toBe(false);

    await act(async () => {
      await result.current.execute();
    });

    expect(result.current.isSuccess).toBe(true);
    expect(result.current.data).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('handles API failure and supports retrying the operation', async () => {
    const fn = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('Temporary outage'))
      .mockResolvedValueOnce('Recovered payload');

    const { result } = renderHook(() => useAsync(fn));

    await act(async () => {
      await result.current.execute();
    });
    expect(result.current.isError).toBe(true);
    expect(result.current.error?.message).toBe('Temporary outage');

    await act(async () => {
      await result.current.execute();
    });
    expect(result.current.isSuccess).toBe(true);
    expect(result.current.data).toBe('Recovered payload');
    expect(result.current.error).toBeNull();
  });

  it('ignores stale responses when rapid repeated requests resolve out of order', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    let callCount = 0;

    const { result } = renderHook(() =>
      useAsync(async () => {
        callCount += 1;
        return callCount === 1 ? first.promise : second.promise;
      }),
    );

    act(() => {
      void result.current.execute();
      void result.current.execute();
    });

    await act(async () => {
      second.resolve('Fresh result');
      await second.promise;
    });
    expect(result.current.data).toBe('Fresh result');

    await act(async () => {
      first.resolve('Stale result');
      await first.promise;
    });
    expect(result.current.data).toBe('Fresh result');
  });

  it('aborts the AbortSignal when the consuming component unmounts', async () => {
    let capturedSignal: AbortSignal | undefined;
    const pending = deferred<string>();

    const { result, unmount } = renderHook(() =>
      useAsync(async (signal) => {
        capturedSignal = signal;
        return pending.promise;
      }),
    );

    act(() => {
      void result.current.execute();
    });

    await waitFor(() => {
      expect(capturedSignal).toBeDefined();
    });
    expect(capturedSignal?.aborted).toBe(false);

    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});
