import Link from 'next/link'
import { cn } from '@/lib/utils'

/**
 * Focus Cadence logo: pencil mark + wordmark.
 * Light and dark versions are both rendered; CSS shows the right one for the active theme.
 */
export function Logo({ href = '/', className, compact = false }: { href?: string; className?: string; compact?: boolean }) {
  return (
    <Link href={href} aria-label="Focus Cadence" className={cn('flex items-center', compact ? 'gap-2' : 'gap-2 sm:gap-2.5', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.png" alt="" width={700} height={380} className={`${compact ? 'h-6' : 'h-7 sm:h-8'} w-auto shrink-0 dark:hidden`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark-dark.png" alt="" width={700} height={380} className={`hidden ${compact ? 'h-6' : 'h-7 sm:h-8'} w-auto shrink-0 dark:block`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-wordmark.png" alt="Focus Cadence" width={900} height={62} className={`${compact ? 'h-[10px]' : 'h-[11px] sm:h-3.5'} w-auto shrink-0 dark:hidden`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-wordmark-dark.png" alt="" aria-hidden="true" width={900} height={62} className={`hidden ${compact ? 'h-[10px]' : 'h-[11px] sm:h-3.5'} w-auto shrink-0 dark:block`} />
    </Link>
  )
}
