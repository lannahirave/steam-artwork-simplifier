import { useState, type ChangeEvent } from 'react'
import type { SourceEdit } from '../../lib/sourceEdit'
import type { SourceMediaMetadata } from '../../lib/sourceAdvisories'
import { isSupportedConversionSource } from '../../lib/validation'

/** What picking a file did: nothing chosen, a rejected file, or a new source. */
export type SourceFileOutcome = 'cleared' | 'unsupported' | 'selected'

function readVideoDuration(file: File): Promise<number | null> {
  if (!file.type.trim().toLowerCase().startsWith('video/') && !file.name.trim().toLowerCase().endsWith('.mp4')) {
    return Promise.resolve(null)
  }

  return new Promise((resolve) => {
    const video = document.createElement('video')
    const url = URL.createObjectURL(file)
    const cleanup = (): void => {
      URL.revokeObjectURL(url)
      video.removeAttribute('src')
      video.load()
    }
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : null
      cleanup()
      resolve(duration)
    }
    video.onerror = () => {
      cleanup()
      resolve(null)
    }
    video.src = url
  })
}

/** The chosen source file, its crop/trim edit, and the metadata the advisories read. */
export function useSourceFile() {
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [sourceEdit, setSourceEdit] = useState<SourceEdit | null>(null)
  const [sourceMetadata, setSourceMetadata] = useState<SourceMediaMetadata | null>(null)

  /** Takes the file from a file input; the edit always resets because it belongs to the old source. */
  function selectFromInput(event: ChangeEvent<HTMLInputElement>): SourceFileOutcome {
    const file = event.target.files?.[0] ?? null
    setSourceEdit(null)
    if (!file) {
      setSourceFile(null)
      setSourceMetadata(null)
      return 'cleared'
    }

    if (!isSupportedConversionSource(file)) {
      setSourceFile(null)
      setSourceMetadata(null)
      event.target.value = ''
      return 'unsupported'
    }

    setSourceFile(file)
    setSourceMetadata({
      durationSec: null,
      sizeBytes: file.size,
      mimeType: file.type,
      name: file.name,
    })
    void readVideoDuration(file).then((durationSec) => {
      setSourceMetadata((current) => {
        if (!current || current.name !== file.name || current.sizeBytes !== file.size) {
          return current
        }
        return {
          ...current,
          durationSec,
        }
      })
    })
    return 'selected'
  }

  return {
    sourceFile,
    sourceEdit,
    setSourceEdit,
    sourceMetadata,
    selectFromInput,
  }
}
