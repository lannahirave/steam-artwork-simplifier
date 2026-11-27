import { useEffect, useRef, useState } from 'react'
import { getBaseProgress, getWorkerStageWeight, parseWorkerStage } from '../../agents/appAgents'
import type { ConversionProgress } from '../../lib/conversion'

/**
 * The progress bar, its label, the live progress log and the elapsed-time clock for one run.
 * Worker stages advance the bar from 30% to 96% by the average stage reached across all jobs.
 */
export function useConversionProgress(busy: boolean) {
  const [progress, setProgress] = useState<ConversionProgress[]>([])
  const [progressPercent, setProgressPercent] = useState(0)
  const [progressLabel, setProgressLabel] = useState('')
  const [elapsedMs, setElapsedMs] = useState(0)
  const [lastElapsedMs, setLastElapsedMs] = useState<number | null>(null)
  const totalJobsRef = useRef(1)
  const workerWeightsRef = useRef<Record<number, number>>({})
  const startedAtRef = useRef<number | null>(null)

  useEffect(() => {
    if (!busy) {
      return
    }

    const timer = window.setInterval(() => {
      const startedAt = startedAtRef.current
      if (!startedAt) {
        return
      }
      setElapsedMs(Date.now() - startedAt)
    }, 200)

    return () => {
      window.clearInterval(timer)
    }
  }, [busy])

  function updateProgressView(entry: ConversionProgress): void {
    setProgressLabel(`[${entry.time}] [${entry.stage}] ${entry.message}`)

    const workerStage = parseWorkerStage(entry.stage)
    if (workerStage) {
      const nextWeight = getWorkerStageWeight(workerStage.stage)
      const currentWeight = workerWeightsRef.current[workerStage.workerIndex] ?? 0
      if (nextWeight > currentWeight) {
        workerWeightsRef.current[workerStage.workerIndex] = nextWeight
      }

      const totalJobs = Math.max(1, totalJobsRef.current)
      const sum = Object.values(workerWeightsRef.current).reduce((acc, value) => acc + value, 0)
      const average = Math.min(1, sum / totalJobs)
      const estimated = 30 + average * 66
      setProgressPercent((prev) => Math.max(prev, Math.min(96, estimated)))
      return
    }

    const base = getBaseProgress(entry.stage)
    if (base > 0) {
      setProgressPercent((prev) => Math.max(prev, base))
    }
  }

  return {
    progress,
    progressPercent,
    progressLabel,
    elapsedMs,
    lastElapsedMs,

    setLabel: setProgressLabel,

    /** Fills the bar for a finished run and freezes the clock at `totalMs`. */
    complete: (totalMs: number, label: string): void => {
      setProgressPercent(100)
      setElapsedMs(totalMs)
      setLastElapsedMs(totalMs)
      setProgressLabel(label)
    },

    /** Shows a run that could not start: its diagnostic lines, a sliver of bar, and a zero clock. */
    showStartFailure: (entries: ConversionProgress[], label: string): void => {
      setProgress(entries)
      setProgressPercent(1)
      setProgressLabel(label)
      setElapsedMs(0)
      setLastElapsedMs(0)
    },

    /** Adds a progress line (the log keeps the newest 200) and advances the bar. */
    append: (entry: ConversionProgress): void => {
      setProgress((prev) => [...prev.slice(-199), entry])
      updateProgressView(entry)
    },

    reset: (): void => {
      setProgress([])
      setProgressPercent(0)
      setProgressLabel('')
      setElapsedMs(0)
      setLastElapsedMs(null)
      workerWeightsRef.current = {}
      startedAtRef.current = null
    },

    /** Starts the clock for a run of `jobCount` jobs; returns the start time. */
    start: (jobCount: number, label: string): number => {
      totalJobsRef.current = jobCount
      workerWeightsRef.current = {}
      const startedAt = Date.now()
      startedAtRef.current = startedAt
      setProgressPercent(2)
      setProgressLabel(label)
      setElapsedMs(0)
      setLastElapsedMs(null)
      return startedAt
    },

    /** Freezes the clock at `totalMs` and keeps it as the last run's time. */
    stopClock: (totalMs: number): void => {
      setElapsedMs(totalMs)
      setLastElapsedMs(totalMs)
    },

    /** Milliseconds since `start`, or null when no run is timing. */
    elapsedSinceStart: (): number | null => {
      const startedAt = startedAtRef.current
      return startedAt ? Date.now() - startedAt : null
    },

    clearStart: (): void => {
      startedAtRef.current = null
    },
  }
}
