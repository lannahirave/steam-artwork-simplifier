import { act, renderHook } from '@testing-library/react'
import type { ChangeEvent } from 'react'
import { describe, expect, it } from 'vitest'
import { useSourceFile } from './useSourceFile'

function changeEvent(file: File | null): ChangeEvent<HTMLInputElement> {
  const input = document.createElement('input')
  input.type = 'file'
  Object.defineProperty(input, 'files', { value: file ? [file] : [] })
  Object.defineProperty(input, 'value', { value: file ? 'chosen-file' : '', writable: true })
  return { target: input } as unknown as ChangeEvent<HTMLInputElement>
}

describe('useSourceFile', () => {
  it('selects a supported file and records its metadata', () => {
    const { result } = renderHook(() => useSourceFile())
    const file = new File([new Uint8Array([1, 2, 3])], 'art.png', { type: 'image/png' })

    let outcome = ''
    act(() => {
      outcome = result.current.selectFromInput(changeEvent(file))
    })

    expect(outcome).toBe('selected')
    expect(result.current.sourceFile).toBe(file)
    expect(result.current.sourceMetadata).toMatchObject({ name: 'art.png', sizeBytes: 3, mimeType: 'image/png' })
  })

  it('rejects an unsupported file, clears the input, and drops the previous source and edit', () => {
    const { result } = renderHook(() => useSourceFile())
    const good = new File([new Uint8Array([1])], 'art.png', { type: 'image/png' })
    act(() => {
      result.current.selectFromInput(changeEvent(good))
      result.current.setSourceEdit({ crop: { x: 0, y: 0, width: 10, height: 10 }, trim: null })
    })

    const event = changeEvent(new File([new Uint8Array([1])], 'notes.txt', { type: 'text/plain' }))
    let outcome = ''
    act(() => {
      outcome = result.current.selectFromInput(event)
    })

    expect(outcome).toBe('unsupported')
    expect(event.target.value).toBe('')
    expect(result.current.sourceFile).toBeNull()
    expect(result.current.sourceMetadata).toBeNull()
    expect(result.current.sourceEdit).toBeNull()
  })

  it('clears the source when the picker is emptied', () => {
    const { result } = renderHook(() => useSourceFile())
    act(() => {
      result.current.selectFromInput(changeEvent(new File([new Uint8Array([1])], 'art.png', { type: 'image/png' })))
    })

    let outcome = ''
    act(() => {
      outcome = result.current.selectFromInput(changeEvent(null))
    })

    expect(outcome).toBe('cleared')
    expect(result.current.sourceFile).toBeNull()
    expect(result.current.sourceMetadata).toBeNull()
  })
})
