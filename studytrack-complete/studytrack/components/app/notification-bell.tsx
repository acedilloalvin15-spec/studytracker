'use client'

import { usePathname, useRouter } from 'next/navigation'
import { Bell, BookOpenCheck, CalendarDays, GraduationCap, ListChecks } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useNotifications, type NotificationItem } from '@/hooks/use-notifications'

function NotificationIcon({ kind }: { kind: NotificationItem['kind'] }) {
  const className = 'mt-0.5 size-4 shrink-0 text-primary'
  if (kind === 'exam') return <GraduationCap className={className} aria-hidden="true" />
  if (kind === 'event' || kind === 'class') return <CalendarDays className={className} aria-hidden="true" />
  if (kind === 'review') return <BookOpenCheck className={className} aria-hidden="true" />
  return <ListChecks className={className} aria-hidden="true" />
}

export function NotificationBell() {
  const router = useRouter()
  const pathname = usePathname()
  const { notifications, unreadCount, markAsRead } = useNotifications()
  const badgeCount = pathname === '/notifications' ? 0 : unreadCount

  async function openNotification(item: NotificationItem) {
    if (!item.isRead) {
      try {
        await markAsRead(item.id)
      } catch {
        toast.error('Could not mark this notification as read.')
      }
    }
    router.push(item.href)
  }

  if (pathname === '/notifications') return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative md:size-11"
            aria-label={`Notifications, ${badgeCount} unread`}
          />
        }
      >
        <Bell className="size-4.5 md:size-6" aria-hidden="true" />
        {badgeCount > 0 && (
          <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-urgent px-1 text-[10px] leading-4 font-semibold text-white">
            {badgeCount > 9 ? '9+' : badgeCount}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Upcoming &amp; overdue</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {badgeCount === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            You&apos;re all caught up. Nothing unread.
          </p>
        ) : (
          notifications.filter((item) => !item.isRead).slice(0, 5).map((item) => (
            <DropdownMenuItem
              key={item.id}
              onClick={() => void openNotification(item)}
              className="items-start gap-3 py-2"
            >
              <NotificationIcon kind={item.kind} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{item.title}</span>
                <span className="text-xs text-muted-foreground">{item.detail}</span>
              </span>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push('/notifications')} className="justify-center font-medium text-primary">
          View all notifications
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
