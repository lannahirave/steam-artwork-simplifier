import type { TabKey } from './agents/appAgents'
import type { MessageId } from './i18n/messages'

export interface TabDetail {
  label: MessageId
  summary: MessageId
  points: MessageId[]
}

export const TAB_DETAILS: Record<TabKey, TabDetail> = {
  // The Home tab has its own heading and copy, so it shows no overview band.
  home: {
    label: 'app.nav.home',
    summary: 'app.tabs.home.summary',
    points: [],
  },
  convert: {
    label: 'app.nav.convert',
    summary: 'app.tabs.convert.summary',
    points: [
      'app.tabs.convert.point1',
      'app.tabs.convert.point2',
      'app.tabs.convert.point3',
    ],
  },
  library: {
    label: 'app.nav.library',
    summary: 'app.tabs.library.summary',
    points: [
      'app.tabs.library.point1',
      'app.tabs.library.point2',
      'app.tabs.library.point3',
    ],
  },
  patch: {
    label: 'app.nav.patch',
    summary: 'app.tabs.patch.summary',
    points: [
      'app.tabs.patch.point1',
      'app.tabs.patch.point2',
      'app.tabs.patch.point3',
    ],
  },
  steam: {
    label: 'app.nav.steam',
    summary: 'app.tabs.steam.summary',
    points: [
      'app.tabs.steam.point1',
      'app.tabs.steam.point2',
      'app.tabs.steam.point3',
    ],
  },
  guides: {
    label: 'app.nav.guides',
    summary: 'app.tabs.guides.summary',
    points: [
      'app.tabs.guides.point1',
      'app.tabs.guides.point2',
      'app.tabs.guides.point3',
    ],
  },
}
