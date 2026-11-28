import { useState } from 'react'
import { useIntl } from 'react-intl'
import { useConvertContext } from '../../../contexts/convertContext'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import './LogBox.css'

/** Live progress log with Copy logs. */
export function LogBox() {
  const intl = useIntl()
  const { progress } = useConvertContext().state
  // Mounted even while the log is empty (renders nothing) so the copied state lives as long as the panel.
  const [copiedSection, setCopiedSection] = useState<'progress' | null>(null)
  const progressText = progress.map((entry) => `[${entry.time}] [${entry.stage}] ${entry.message}`).join('\n')

  async function copyText(section: 'progress', text: string): Promise<void> {
    if (!text) {
      return
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.setAttribute('readonly', '')
        textarea.style.position = 'absolute'
        textarea.style.left = '-9999px'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      setCopiedSection(section)
      window.setTimeout(() => {
        setCopiedSection((prev) => (prev === section ? null : prev))
      }, 1600)
    } catch {
      setCopiedSection(null)
    }
  }

  if (progress.length === 0) {
    return null
  }

  return (
    <Card className="log-box">
      <div className="log-head">
        <h3 className="card-title">{intl.formatMessage({ id: 'convert.liveProgress' })}</h3>
        <Button size="small" onClick={() => void copyText('progress', progressText)}>
          {intl.formatMessage({ id: copiedSection === 'progress' ? 'convert.copied' : 'convert.copyLogs' })}
        </Button>
      </div>
      <pre>{progressText}</pre>
    </Card>
  )
}
