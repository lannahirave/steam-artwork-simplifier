import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { centeredCropForAspect, dragCrop, type CropDragEdges, type CropRect } from '../lib/sourceEdit'

export type AspectOption = 'free' | '1:1' | '4:3' | '16:9' | '9:16'

export const ASPECT_RATIOS: Record<Exclude<AspectOption, 'free'>, number> = {
  '1:1': 1,
  '4:3': 4 / 3,
  '16:9': 16 / 9,
  '9:16': 9 / 16,
}

export const HANDLES: { name: string; edges: CropDragEdges; corner: boolean }[] = [
  { name: 'nw', edges: { left: true, right: false, top: true, bottom: false }, corner: true },
  { name: 'n', edges: { left: false, right: false, top: true, bottom: false }, corner: false },
  { name: 'ne', edges: { left: false, right: true, top: true, bottom: false }, corner: true },
  { name: 'e', edges: { left: false, right: true, top: false, bottom: false }, corner: false },
  { name: 'se', edges: { left: false, right: true, top: false, bottom: true }, corner: true },
  { name: 's', edges: { left: false, right: false, top: false, bottom: true }, corner: false },
  { name: 'sw', edges: { left: true, right: false, top: false, bottom: true }, corner: true },
  { name: 'w', edges: { left: true, right: false, top: false, bottom: false }, corner: false },
]

export const MOVE_EDGES: CropDragEdges = { left: false, right: false, top: false, bottom: false }

interface DragState {
  pointerId: number
  clientX: number
  clientY: number
  crop: CropRect
  edges: CropDragEdges
}

interface UseCropDragOptions {
  srcWidth: number
  srcHeight: number
  initialCrop: CropRect
}

/**
 * Crop box state for the source editor: the crop rect, the aspect lock, and pointer handlers that move
 * the box or drag its edges. Pointer deltas are scaled from the on-screen canvas to source pixels.
 */
export function useCropDrag({ srcWidth, srcHeight, initialCrop }: UseCropDragOptions) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const [crop, setCrop] = useState<CropRect>(initialCrop)
  const [aspect, setAspect] = useState<AspectOption>('free')
  const aspectRatio = aspect === 'free' ? null : ASPECT_RATIOS[aspect]

  function startDrag(event: ReactPointerEvent<HTMLElement>, edges: CropDragEdges): void {
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      crop,
      edges,
    }
  }

  function moveDrag(event: ReactPointerEvent<HTMLElement>): void {
    const drag = dragRef.current
    const canvas = canvasRef.current
    if (!drag || drag.pointerId !== event.pointerId || !canvas) {
      return
    }
    const rect = canvas.getBoundingClientRect()
    const dx = ((event.clientX - drag.clientX) * srcWidth) / rect.width
    const dy = ((event.clientY - drag.clientY) * srcHeight) / rect.height
    setCrop(dragCrop(drag.crop, drag.edges, dx, dy, srcWidth, srcHeight, aspectRatio))
  }

  function endDrag(event: ReactPointerEvent<HTMLElement>): void {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null
    }
  }

  function changeAspect(next: AspectOption): void {
    setAspect(next)
    if (next !== 'free') {
      setCrop(centeredCropForAspect(ASPECT_RATIOS[next], srcWidth, srcHeight))
    }
  }

  return { canvasRef, crop, setCrop, aspect, setAspect, aspectRatio, changeAspect, startDrag, moveDrag, endDrag }
}
