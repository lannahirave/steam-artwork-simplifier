import { useEffect, useRef, useState } from 'react'

export const sketches = ['chase', 'vanish', 'fisherman', 'whale', 'surfer', 'echoes', 'midnight'] as const

type Sketch = typeof sketches[number]
type Download = { sketch: Sketch; url?: string; failed?: boolean }

export function useVideoGallery(sketch: Sketch) {
  const preview = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const [visible, setVisible] = useState(() => !document.hidden)
  const [download, setDownload] = useState<Download>()
  const [attempt, retry] = useState(0)
  const current = download?.sketch === sketch ? download : undefined
  const active = playing && visible
  const requested = active || current ? sketch : undefined

  useEffect(() => {
    const element = preview.current
    if (!element) return
    const visibility = { inView: true }
    const update = () => setVisible(visibility.inView && !document.hidden)
    const observer = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(([entry]) => {
      visibility.inView = entry.isIntersecting
      update()
    })
    observer?.observe(element)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  useEffect(() => {
    if (!requested) return
    const controller = new AbortController()
    const load = async () => {
      try {
        const response = await fetch(`/sketches/${requested}.gif`, {
          signal: controller.signal,
          cache: attempt ? 'reload' : 'default',
        })
        if (!response.ok) throw new Error(response.statusText)
        const blob = await response.blob()
        if (controller.signal.aborted) return
        const url = URL.createObjectURL(blob)
        controller.signal.addEventListener('abort', () => URL.revokeObjectURL(url), { once: true })
        const image = new Image()
        image.src = url
        await image.decode()
        if (!controller.signal.aborted) setDownload({ sketch: requested, url })
      } catch {
        if (!controller.signal.aborted) setDownload({ sketch: requested, failed: true })
      }
    }
    void load()
    return () => {
      controller.abort()
      setDownload(undefined)
    }
  }, [requested, attempt])

  return {
    preview,
    playing,
    toggle: () => setPlaying(value => !value),
    retry: () => retry(count => count + 1),
    failed: current?.failed,
    loading: active && !current,
    src: (active && current?.url) || `/sketches/${sketch}.png`,
  }
}
