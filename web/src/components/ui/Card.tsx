import type { HTMLAttributes } from 'react'

/**
 * - `plain`: white, with a hairline border. The default, for boxes inside a panel.
 * - `muted`: grey, without a border, for the settings groups on the convert tab.
 */
export type CardTone = 'plain' | 'muted'

type CardProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section' | 'article'
  tone?: CardTone
}

/**
 * A rounded box inside a panel (card.css). Spacing and layout stay with the feature's own class;
 * give its heading `className="card-title"`.
 */
export function Card({ as: Tag = 'div', tone = 'plain', className, ...props }: CardProps) {
  return <Tag className={['card', `card-${tone}`, className].filter(Boolean).join(' ')} {...props} />
}
