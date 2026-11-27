import { useRef, useState } from 'react'
import {
  buildLibraryEntry,
  createLibraryId,
  saveLibraryEntry,
  type ConversionLayout,
} from '../../lib/artworkLibrary'
import type { ConversionArtifact } from '../../lib/types'

export type LibrarySaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved'; id: string; evictedCount: number }
  | { status: 'failed'; detail: string }

/** Saving the latest results to the Library (IndexedDB), and the id the profile preview opens. */
export function useLibrarySave() {
  const [librarySave, setLibrarySave] = useState<LibrarySaveState>({ status: 'idle' })
  const lastLibraryIdRef = useRef<string | null>(null)

  /** Keeps every finished conversion in the Library, including ones finished early. */
  function save(
    layout: ConversionLayout,
    artifacts: ConversionArtifact[],
    sourceName: string,
    complete: boolean,
  ): void {
    const id = createLibraryId()
    lastLibraryIdRef.current = id
    setLibrarySave({ status: 'saving' })
    void saveLibraryEntry(buildLibraryEntry(id, layout, artifacts, sourceName, complete))
      .then(({ evictedCount }) => {
        if (lastLibraryIdRef.current === id) setLibrarySave({ status: 'saved', id, evictedCount })
      })
      .catch((saveError: unknown) => {
        if (lastLibraryIdRef.current !== id) return
        lastLibraryIdRef.current = null
        const detail = saveError instanceof Error ? saveError.message : String(saveError)
        setLibrarySave({ status: 'failed', detail })
      })
  }

  return {
    librarySave,
    save,
    /** The id of the latest results' Library entry; null if none was saved or the save failed. */
    savedId: (): string | null => lastLibraryIdRef.current,
    reset: (): void => {
      setLibrarySave({ status: 'idle' })
      lastLibraryIdRef.current = null
    },
  }
}
