import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// The desktop top bar already shows these page names, so they are not repeated below it.
const SHOWN_IN_TOP_BAR = new Set(['Settings', 'Subjects', 'Schedule', 'Calendar', 'Notifications'])

/** Page title, description and action buttons, at the top of the page on every screen size. */
export function HeaderContent({
  title,
  description,
  actions,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  const repeated = typeof title === 'string' && SHOWN_IN_TOP_BAR.has(title)

  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className={cn('text-2xl font-semibold tracking-tight text-balance md:text-3xl', repeated && 'md:hidden')}>{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground md:text-base">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
