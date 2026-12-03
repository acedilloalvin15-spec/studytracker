import Link from 'next/link'
import { cn } from '@/lib/utils'

/**
 * Study Tracker logo: pencil mark + wordmark.
 * Light and dark versions are both rendered; CSS shows the right one for the active theme.
 */
export function Logo({ href = '/', className }: { href?: string; className?: string }) {
  return (
    <Link href={href} aria-label="Study Tracker" className={cn('flex items-center gap-2 sm:gap-2.5', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.png" alt="" width={700} height={380} className="h-7 w-auto sm:h-8 dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark-dark.png" alt="" width={700} height={380} className="hidden h-7 w-auto sm:h-8 dark:block" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-wordmark.png" alt="Study Tracker" width={900} height={62} className="h-[11px] w-auto sm:h-3.5 dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-wordmark-dark.png" alt="" aria-hidden="true" width={900} height={62} className="hidden h-[11px] w-auto sm:h-3.5 dark:block" />
    </Link>
  )
}
