'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { BookOpenCheck, CalendarDays, Check, CheckCheck, GraduationCap, ListChecks, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState, ListSkeleton, PageHeader } from '@/components/app/shared'
import { useNotifications, type NotificationItem } from '@/hooks/use-notifications'
import { PushNotificationSettings } from '@/components/notifications/push-notification-settings'
import { cn } from '@/lib/utils'

type Filter = 'all' | 'unread' | 'read'

function NotificationIcon({ kind }: { kind: NotificationItem['kind'] }) {
  const className = 'size-5 text-primary'
  if (kind === 'exam') return <GraduationCap className={className} aria-hidden="true" />
  if (kind === 'event' || kind === 'class') return <CalendarDays className={className} aria-hidden="true" />
  if (kind === 'review') return <BookOpenCheck className={className} aria-hidden="true" />
  return <ListChecks className={className} aria-hidden="true" />
}

export function NotificationsView() {
  const [filter, setFilter] = useState<Filter>('all')
  const autoMarked = useRef(false)
  const {
    notifications,
    unreadCount,
    isLoading,
    readError,
    historyError,
    dismissError,
    markAsRead,
    markAllAsRead,
    clearAll,
  } = useNotifications()

  const readCount = notifications.length - unreadCount
  useEffect(() => {
    if (isLoading || readError || autoMarked.current) return
    autoMarked.current = true
    if (unreadCount > 0) {
      void markAllAsRead().catch(() => {
        toast.error('Could not mark notifications as read. Please try again.')
      })
    }
  }, [isLoading, readError, unreadCount, markAllAsRead])

  const visible = notifications.filter((item) => filter === 'all' || (filter === 'unread' ? !item.isRead : item.isRead))
  const filters: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: notifications.length },
    { value: 'unread', label: 'Unread', count: unreadCount },
    { value: 'read', label: 'Read', count: readCount },
  ]

  async function markOne(id: string) {
    try {
      await markAsRead(id)
    } catch {
      toast.error('Could not mark this notification as read. Please try again.')
    }
  }

  async function markAll() {
    try {
      await markAllAsRead()
      toast.success('All notifications marked as read.')
    } catch {
      toast.error('Could not mark notifications as read. Please try again.')
    }
  }

  async function clearNotifications() {
    if (!window.confirm('Clear all notifications from this page? Your tasks, events, and schedule will not be deleted.')) return
    try {
      await clearAll()
      setFilter('all')
      toast.success('Notifications cleared.')
    } catch {
      toast.error('Could not clear notifications. Please try again.')
    }
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Keep up with upcoming events, classes, exams, study sessions, and deadlines."
      />

      <section className="space-y-4">
        <PushNotificationSettings />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">Manage your notification history</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => void markAll()} disabled={unreadCount === 0 || isLoading || !!readError}>
              <CheckCheck aria-hidden="true" />
              Mark all as read
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => void clearNotifications()}
              disabled={notifications.length === 0 || isLoading || !!dismissError}
            >
              <Trash2 aria-hidden="true" />
              Clear notifications
            </Button>
          </div>
        </div>

        {readError && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="py-4 text-sm text-destructive">
              Read status could not be loaded. Mark-as-read actions may not work until connectivity returns.
            </CardContent>
          </Card>
        )}

        {historyError && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="py-4 text-sm text-destructive">
              Saved notification history is unavailable. Current reminders are still shown; ask the site administrator to apply `supabase/notifications.sql`.
            </CardContent>
          </Card>
        )}

        {dismissError && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="py-4 text-sm text-destructive">
              Notification clearing is unavailable. Ask the site administrator to apply the latest `supabase/notifications.sql` migration.
            </CardContent>
          </Card>
        )}

        <div className="flex flex-wrap gap-2" aria-label="Filter notifications">
          {filters.map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={filter === item.value ? 'default' : 'outline'}
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span className="ml-1 rounded-full bg-background/20 px-1.5 text-xs">{item.count}</span>
            </Button>
          ))}
        </div>

        {isLoading ? (
          <ListSkeleton rows={5} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={filter === 'read' ? Check : CalendarDays}
            title={filter === 'unread' ? 'You’re all caught up' : filter === 'read' ? 'No read notifications yet' : 'No notifications yet'}
            description={
              filter === 'unread'
                ? 'New reminders for your deadlines, classes, exams, study sessions, and events will appear here.'
                : filter === 'read'
                  ? 'Notifications you mark as read will be kept here.'
                  : 'Add a deadline, class, exam, study session, or calendar event to see it here.'
            }
          />
        ) : (
          <div className="space-y-3">
            {visible.map((item) => (
              <Card key={item.id} className={cn('rounded-2xl transition-colors', item.isRead && 'bg-muted/40')}>
                <CardContent className="flex items-start gap-3 p-4 sm:items-center sm:p-5">
                  <span className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mt-0">
                    <NotificationIcon kind={item.kind} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={item.href}
                      onClick={() => {
                        if (!item.isRead) void markOne(item.id)
                      }}
                      className={cn('font-semibold hover:underline', item.isRead && 'text-muted-foreground')}
                    >
                      {item.title}
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground">{item.detail}</p>
                  </div>
                  {item.isRead ? (
                    <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                      <Check className="size-4" aria-hidden="true" />
                      Read
                    </span>
                  ) : (
                    <Button type="button" size="sm" variant="ghost" onClick={() => void markOne(item.id)}>
                      <Check aria-hidden="true" />
                      <span className="hidden sm:inline">Mark as read</span>
                      <span className="sr-only sm:hidden">Mark {item.title} as read</span>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
