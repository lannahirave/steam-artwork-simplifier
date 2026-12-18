import { useState } from 'react'
import { useIntl } from 'react-intl'
import { IntroActions, IntroSteps, ShuffleButton, type IntroPanelProps } from './IntroParts'
import { cutLayout, SPLIT_LAYOUTS } from './splits'
import { sketches, useVideoGallery } from './useVideoGallery'
import './IntroPanel.css'

/** `?video=<id>` keeps the gallery to one video type, for working on that type. */
function pinnedType(): string | null {
  return new URLSearchParams(window.location.search).get('video')
}

type Direction = -1 | 1

/** Snow and the Santa hat show in December, January and February (getMonth is 0-based). */
const WINTER_MONTHS = [11, 0, 1]
const isWinter = () => WINTER_MONTHS.includes(new Date().getMonth())

/** Wraps the first character (grapheme) so the hat sits on it in any layout or direction. */
function HatTitle({ text }: { text: string }) {
  const first = new Intl.Segmenter().segment(text)[Symbol.iterator]().next().value?.segment ?? ''
  return <><span className="intro-hat">{first}</span>{text.slice(first.length)}</>
}

function ArrowButton({ direction, disabled, onStep }: { direction: Direction; disabled: boolean; onStep: (direction: Direction) => void }) {
  const intl = useIntl()
  return (
    <button
      type="button"
      className="intro-gallery-arrow"
      aria-label={intl.formatMessage({ id: direction < 0 ? 'intro.gallery.previous' : 'intro.gallery.next' })}
      disabled={disabled}
      onClick={() => onStep(direction)}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
        <path
          d={direction < 0 ? 'M10 3.5L5.5 8l4.5 4.5' : 'M6 3.5L10.5 8 6 12.5'}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

export function IntroPanel({ onStart, onTour }: IntroPanelProps) {
  const intl = useIntl()
  const [winter] = useState(isWinter)
  const [sketch, setSketch] = useState(() => sketches.find(id => id === pinnedType()) ?? sketches[0])
  const [index, selectLayout] = useState(1)
  const layout = SPLIT_LAYOUTS[index]
  const { preview, playing, toggle, loading, failed, retry, src } = useVideoGallery(sketch)
  const cuts = cutLayout(layout, 640, 360)
  const caption = intl.formatMessage({ id: 'intro.gallery.caption' })
  const title = intl.formatMessage({ id: 'intro.title' })
  const step = (direction: Direction) => selectLayout(index + direction)
  const label = intl.formatMessage({ id: playing ? 'convert.editor.pause' : 'convert.editor.play' })

  return (
    <div className="intro-host" data-onboarding-target="intro">
      {winter && <div className="intro-snow" aria-hidden="true" />}
      <section className="intro">
        <div className="intro-copy">
          <h1 className="intro-eyebrow">{intl.formatMessage({ id: 'intro.eyebrow' })}</h1>
          <p className="intro-title">{winter ? <HatTitle text={title} /> : title}</p>
          <p className="intro-lead">{intl.formatMessage({ id: 'intro.lead' })}</p>
          <IntroActions onStart={onStart} onTour={onTour} />
        </div>

        <section className="intro-gallery" aria-label={caption} data-video={sketch}>
          <div className="intro-preview" ref={preview} data-layout={layout.id} aria-busy={loading} dir="ltr">
            {cuts.map(({ source, target }) => (
              <div key={`${source.x}:${source.y}`} style={{
                left: `${target.x / 640 * 100}%`, top: `${target.y / 360 * 100}%`,
                width: `${target.width / 640 * 100}%`, height: `${target.height / 360 * 100}%`,
              }}>
                <img alt="" src={src} style={{
                  width: `${100 / source.width}%`, height: `${100 / source.height}%`,
                  transform: `translate(${-source.x * 100}%, ${-source.y * 100}%)`,
                }} />
              </div>
            ))}
            {loading && <span role="status">{intl.formatMessage({ id: 'convert.sample.loading' })}</span>}
            {failed && <button type="button" onClick={retry}>{intl.formatMessage({ id: 'library.steamCanvas.retry' })}</button>}
          </div>
          <div className="intro-toolbar">
            <button type="button" aria-label={label} onClick={toggle}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d={playing ? 'M3 2h3v12H3zm7 0h3v12h-3z' : 'M4 2l10 6-10 6z'} />
              </svg>
            </button>
            <ShuffleButton onShuffle={() => setSketch(sketches[(sketches.indexOf(sketch) + 1) % sketches.length])} />
            <ArrowButton direction={-1} disabled={!index} onStep={step} />
            <ArrowButton direction={1} disabled={index === SPLIT_LAYOUTS.length - 1} onStep={step} />
          </div>
          <div className="intro-layouts">
            {SPLIT_LAYOUTS.map((item, position) => {
              const name = [intl.formatMessage({ id: item.name }), item.detail && intl.formatMessage({ id: item.detail })].filter(Boolean).join(' / ')
              return (
                <button key={item.id} type="button" title={name} aria-label={name} aria-pressed={position === index} onClick={() => selectLayout(position)}>
                  <span aria-hidden="true" dir="ltr" style={{ gridTemplateColumns: item.columns.map(width => `${width}fr`).join(' ') }}>
                    {Array.from({ length: item.rows * item.columns.length }, (_, part) => <i key={part} />)}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="intro-current" aria-live="polite">
            <span>{intl.formatMessage({ id: layout.name })} {layout.detail && intl.formatMessage({ id: layout.detail })}</span>
            <strong>{intl.formatMessage({ id: 'intro.split.count' }, { count: layout.rows * layout.columns.length })}</strong>
          </div>
        </section>
        <IntroSteps />
      </section>
    </div>
  )
}
