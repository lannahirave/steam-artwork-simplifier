import type { MessageId } from '../i18n/messages'

/**
 * The tour runs only when someone asks for it (the first-visit note, or Help), so it starts on its first step.
 *
 * It follows the job: choose a layout, add a clip, fit it in Edit source, then the tabs that come
 * after a conversion. It stays on the Convert tab and points at real controls (`data-onboarding-target`).
 *
 * - `source` waits until a clip is loaded (a file or Use sample clip), then moves on by itself.
 * - `edit` waits for Edit source to open, and its primary button opens it.
 * - `editor` steps run inside the Edit source dialog. Closing the dialog moves on to the tabs.
 */
export type StepId =
  | 'preset'
  | 'source'
  | 'edit'
  | 'editor-crop'
  | 'editor-trim'
  | 'editor-actions'
  | 'library'
  | 'patch'
  | 'steam'
  | 'guides'

export interface TourStep {
  id: StepId
  target: string
  title: MessageId
  body: MessageId
  /** Shown inside the Edit source dialog. */
  inEditor?: boolean
}

export const STEPS: TourStep[] = [
  { id: 'preset', target: 'preset', title: 'onboarding.preset.title', body: 'onboarding.preset.body' },
  { id: 'source', target: 'source', title: 'onboarding.source.title', body: 'onboarding.source.body' },
  { id: 'edit', target: 'source-preview', title: 'onboarding.sourceReady.title', body: 'onboarding.sourceReady.body' },
  {
    id: 'editor-crop',
    target: 'editor-crop',
    title: 'onboarding.editorCrop.title',
    body: 'onboarding.editorCrop.body',
    inEditor: true,
  },
  {
    id: 'editor-trim',
    target: 'editor-trim',
    title: 'onboarding.editorTrim.title',
    body: 'onboarding.editorTrim.body',
    inEditor: true,
  },
  {
    id: 'editor-actions',
    target: 'editor-actions',
    title: 'onboarding.editorActions.title',
    body: 'onboarding.editorActions.body',
    inEditor: true,
  },
  { id: 'library', target: 'nav-library', title: 'onboarding.preview.title', body: 'onboarding.preview.body' },
  { id: 'patch', target: 'nav-patch', title: 'onboarding.patch.title', body: 'onboarding.patch.body' },
  { id: 'steam', target: 'nav-steam', title: 'onboarding.upload.title', body: 'onboarding.upload.body' },
  { id: 'guides', target: 'nav-guides', title: 'onboarding.guides.title', body: 'onboarding.guides.body' },
]

export const FIRST_TAB_STEP: StepId = 'library'
