import { useEffect, useRef } from 'react'
import { ConversionWorkerPool } from '../../lib/conversionWorkerPool'

/** One ffmpeg worker pool per session, rebuilt when the worker count changes and disposed on unmount. */
export function useWorkerPool() {
  const poolRef = useRef<ConversionWorkerPool | null>(null)

  useEffect(() => {
    return () => {
      poolRef.current?.dispose()
    }
  }, [])

  function ensurePool(workerCount: number): ConversionWorkerPool {
    if (!poolRef.current) {
      poolRef.current = new ConversionWorkerPool({ workerCount })
      return poolRef.current
    }

    const existing = poolRef.current
    if (existing.size === workerCount) {
      return existing
    }

    existing.dispose()
    poolRef.current = new ConversionWorkerPool({ workerCount })
    return poolRef.current
  }

  return {
    ensurePool,
    finishCurrent: (): void => {
      void poolRef.current?.finishCurrent()
    },
    cancelAll: (): void => {
      poolRef.current?.cancelAll()
    },
  }
}
