import Link from 'next/link'
import { cn } from '@/lib/utils'

/**
 * Focus Cadence logo: pencil mark + wordmark.
 * Light and dark versions are both rendered; CSS shows the right one for the active theme.
 */
export function Logo({
  href = '/',
  className,
  compact = false,
  mobileCompact = false,
}: {
  href?: string
  className?: string
  compact?: boolean
  mobileCompact?: boolean
}) {
  const markSize = mobileCompact ? 'h-5 sm:h-8' : compact ? 'h-7 lg:h-8' : 'h-7 sm:h-8'
  const wordmarkSize = mobileCompact ? 'h-[8px] sm:h-3.5' : compact ? 'h-[10px] lg:h-3' : 'h-[11px] sm:h-3.5'

  return (
    <Link href={href} aria-label="Focus Cadence" className={cn('flex items-center', mobileCompact ? 'gap-1.5 sm:gap-2.5' : compact ? 'gap-2' : 'gap-2 sm:gap-2.5', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.png" alt="" width={700} height={380} className={`${markSize} w-auto shrink-0 dark:hidden`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark-dark.png" alt="" width={700} height={380} className={`hidden ${markSize} w-auto shrink-0 dark:block`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-wordmark.png" alt="Focus Cadence" width={900} height={62} className={`${wordmarkSize} w-auto shrink-0 dark:hidden`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-wordmark-dark.png" alt="" aria-hidden="true" width={900} height={62} className={`hidden ${wordmarkSize} w-auto shrink-0 dark:block`} />
    </Link>
  )
}
