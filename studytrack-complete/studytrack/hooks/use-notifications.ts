'use client'

import { useEffect, useMemo } from 'react'
import useSWR from 'swr'
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'
import { createClient } from '@/lib/supabase/client'
import { useCurrentUser } from '@/components/app/user-provider'
import { useCalendarEvents, useClasses, useExams, useReviewSessions, useSubjectMap, useTasks } from '@/hooks/use-study-data'
import { formatDue } from '@/lib/dates'
import type { CalendarEvent, ClassSession, Exam, ReviewSession, Task } from '@/lib/types'

export type NotificationKind = 'task' | 'exam' | 'event' | 'class' | 'review'
export type NotificationItem = {
  id: string
  kind: NotificationKind
  title: string
  detail: string
  href: string
  timestamp: number
  isRead: boolean
}

type ReadRow = { notification_key: string }
type DismissedRow = { notification_key: string }
type NotificationEventRow = {
  notification_key: string
  kind: NotificationKind
  title: string
  detail: string
  href: string
  scheduled_for: string
}

function dateDetail(date: Date, timezone: string) {
  const days = differenceInCalendarDays(
    parseISO(formatInTimeZone(date, timezone, 'yyyy-MM-dd')),
    parseISO(formatInTimeZone(new Date(), timezone, 'yyyy-MM-dd')),
  )
  const time = formatInTimeZone(date, timezone, 'h:mm a')
  if (days === 0) return `Today · ${time}`
  if (days === 1) return `Tomorrow · ${time}`
  return `${formatInTimeZone(date, timezone, 'EEE, MMM d')} at ${time}`
}

function buildNotifications({
  tasks,
  exams,
  events,
  classes,
  reviews,
  subjects,
  readKeys,
  reminderSettings,
  timezone,
}: {
  tasks: Task[]
  exams: Exam[]
  events: CalendarEvent[]
  classes: ClassSession[]
  reviews: ReviewSession[]
  subjects: Map<string, { name: string }>
  readKeys: Set<string>
  reminderSettings: { three_days: boolean; one_day: boolean; due_day: boolean }
  timezone: string
}): NotificationItem[] {
  const now = new Date()
  const todayKey = formatInTimeZone(now, timezone, 'yyyy-MM-dd')
  const start = parseISO(todayKey)
  const end = addDays(start, 30)
  const horizonHours = reminderSettings.three_days ? 72 : reminderSettings.one_day ? 24 : reminderSettings.due_day ? 0 : -1
  const items: NotificationItem[] = []

  const add = (item: Omit<NotificationItem, 'isRead'>) => {
    items.push({ ...item, isRead: readKeys.has(item.id) })
  }

  for (const task of tasks) {
    if (task.is_completed) continue
    const due = parseISO(task.due_at)
    const hours = (due.getTime() - now.getTime()) / 36e5
    const sameDay = formatInTimeZone(due, timezone, 'yyyy-MM-dd') === todayKey
    if (hours >= 0 && (horizonHours < 0 || (hours > horizonHours && !(reminderSettings.due_day && sameDay)))) continue
    const subjectName = task.subject_id ? subjects.get(task.subject_id)?.name : undefined
    add({
      id: `task:${task.id}`,
      kind: 'task',
      title: task.title,
      detail: `${subjectName ? `${subjectName} · ` : ''}${formatDue(task.due_at)}`,
      href: '/tasks',
      timestamp: due.getTime(),
    })
  }

  for (const exam of exams) {
    const date = parseISO(exam.exam_date)
    const days = differenceInCalendarDays(date, start)
    if (days < 0 || days > 3) continue
    const subjectName = subjects.get(exam.subject_id)?.name
    add({
      id: `exam:${exam.id}`,
      kind: 'exam',
      title: exam.title || `${subjectName ?? 'Subject'} exam`,
      detail: `${subjectName ? `${subjectName} · ` : ''}${days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}`,
      href: '/review',
      timestamp: date.getTime(),
    })
  }

  for (const event of events) {
    const date = parseISO(event.event_date)
    if (date < start || date > end) continue
    const startsAt = event.start_time ? fromZonedTime(`${event.event_date}T${event.start_time}`, timezone) : date
    const subjectName = event.subject_id ? subjects.get(event.subject_id)?.name : undefined
    add({
      id: `event:${event.id}`,
      kind: 'event',
      title: event.title,
      detail: `${subjectName ? `${subjectName} · ` : ''}${event.start_time ? dateDetail(startsAt, timezone) : format(date, 'EEE, MMM d')}`,
      href: '/calendar',
      timestamp: startsAt.getTime(),
    })
  }

  for (const review of reviews) {
    const date = parseISO(review.session_date)
    const days = differenceInCalendarDays(date, start)
    if (review.is_done || days < 0 || days > 7) continue
    add({
      id: `review:${review.id}`,
      kind: 'review',
      title: `Review ${subjects.get(review.subject_id)?.name ?? 'subject'}`,
      detail: days === 0 ? 'Study session · Today' : days === 1 ? 'Study session · Tomorrow' : `Study session · In ${days} days`,
      href: '/review',
      timestamp: date.getTime(),
    })
  }

  // A class happens once, on its own date, so it never repeats on the same weekday.
  const lastClassKey = format(addDays(start, 6), 'yyyy-MM-dd')
  for (const session of classes) {
    if (session.class_date < todayKey || session.class_date > lastClassKey) continue
    const startsAt = fromZonedTime(`${session.class_date}T${session.start_time}`, timezone)
    if (startsAt < now) continue
    const subject = subjects.get(session.subject_id)?.name ?? 'Class'
    add({
      id: `class:${session.id}:${session.class_date}`,
      kind: 'class',
      title: subject,
      detail: `${dateDetail(startsAt, timezone)}${session.room ? ` · ${session.room}` : ''}`,
      href: '/schedule',
      timestamp: startsAt.getTime(),
    })
  }

  return items.sort((a, b) => a.timestamp - b.timestamp)
}

export function useNotifications() {
  const { userId, profile, mutateProfile } = useCurrentUser()
  const timezone = profile.timezone ?? 'UTC'
  useEffect(() => {
    const localTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    if (profile.timezone === localTimezone || !navigator.onLine) return
    void createClient()
      .from('profiles')
      .update({ timezone: localTimezone })
      .eq('id', userId)
      .then(({ error }) => {
        if (error) {
          console.error('Could not save notification time zone:', error.message)
          return
        }
        void mutateProfile({ ...profile, timezone: localTimezone }, { revalidate: false })
      })
  }, [profile, userId, mutateProfile])
  const { data: tasks = [], isLoading: tasksLoading } = useTasks()
  const { data: exams = [], isLoading: examsLoading } = useExams()
  const { data: events = [], isLoading: eventsLoading } = useCalendarEvents()
  const { data: classes = [], isLoading: classesLoading } = useClasses()
  const { data: reviews = [], isLoading: reviewsLoading } = useReviewSessions()
  const subjects = useSubjectMap()
  const {
    data: reads,
    error: readError,
    isLoading: readsLoading,
    mutate: mutateReads,
  } = useSWR<ReadRow[]>(
    ['notification-reads', userId],
    async () => {
      const { data, error } = await createClient()
        .from('notification_reads')
        .select('notification_key')
        .eq('user_id', userId)
      if (error) throw error
      return data ?? []
    },
  )
  const {
    data: dismissed,
    error: dismissError,
    isLoading: dismissedLoading,
    mutate: mutateDismissed,
  } = useSWR<DismissedRow[]>(
    ['notification-dismissals', userId],
    async () => {
      const { data, error } = await createClient()
        .from('notification_dismissals')
        .select('notification_key')
        .eq('user_id', userId)
      if (error) throw error
      return data ?? []
    },
  )
  const {
    data: recordedEvents,
    error: eventsError,
    isLoading: recordedEventsLoading,
  } = useSWR<NotificationEventRow[]>(
    ['notification-events', userId],
    async () => {
      const { data, error } = await createClient()
        .from('notification_events')
        .select('notification_key, kind, title, detail, href, scheduled_for')
        .eq('user_id', userId)
        .gte('scheduled_for', addDays(new Date(), -90).toISOString())
        .order('scheduled_for', { ascending: true })
        .limit(500)
      if (error) throw error
      return (data ?? []) as NotificationEventRow[]
    },
  )

  const readKeys = useMemo(() => new Set((reads ?? []).map((row) => row.notification_key)), [reads])
  const dismissedKeys = useMemo(() => new Set((dismissed ?? []).map((row) => row.notification_key)), [dismissed])
  const notifications = useMemo(() => {
    const currentItems = buildNotifications({
      tasks,
      exams,
      events,
      classes,
      reviews,
      subjects,
      readKeys,
      reminderSettings: profile.reminder_settings,
      timezone,
    })
    const byId = new Map(currentItems.map((item) => [item.id, item]))
    // Saved class alerts only count while that class still exists on that date and the day is not over.
    const todayKey = formatInTimeZone(new Date(), timezone, 'yyyy-MM-dd')
    const liveClassKeys = new Set(
      classes.filter((c) => c.class_date >= todayKey).map((c) => `class:${c.id}:${c.class_date}`),
    )
    for (const event of recordedEvents ?? []) {
      if (event.kind === 'class' && !liveClassKeys.has(event.notification_key)) continue
      // Prefer the live item: saved text such as "Today" goes out of date.
      const live = byId.get(event.notification_key)
      if (live) continue
      byId.set(event.notification_key, {
        id: event.notification_key,
        kind: event.kind,
        title: event.title,
        detail: event.detail,
        href: event.href,
        timestamp: new Date(event.scheduled_for).getTime(),
        isRead: readKeys.has(event.notification_key),
      })
    }
    return [...byId.values()]
      .filter((item) => !dismissedKeys.has(item.id))
      .sort((a, b) => a.timestamp - b.timestamp)
  }, [tasks, exams, events, classes, reviews, subjects, readKeys, dismissedKeys, profile.reminder_settings, profile.timezone, recordedEvents, timezone])

  async function markAsRead(id: string) {
    const previous = reads ?? []
    const next = [...previous.filter((row) => row.notification_key !== id), { notification_key: id }]
    await mutateReads(next, { revalidate: false })
    const { error } = await createClient().from('notification_reads').upsert(
      { user_id: userId, notification_key: id, read_at: new Date().toISOString() },
      { onConflict: 'user_id,notification_key' },
    )
    if (error) {
      await mutateReads(previous, { revalidate: false })
      throw error
    }
  }

  async function markAllAsRead() {
    const unread = notifications.filter((item) => !item.isRead)
    if (unread.length === 0) return
    const previous = reads ?? []
    const newReads = unread.map((item) => ({ notification_key: item.id }))
    const readIds = new Set(newReads.map((row) => row.notification_key))
    await mutateReads(
      [...previous.filter((row) => !readIds.has(row.notification_key)), ...newReads],
      { revalidate: false },
    )
    const now = new Date().toISOString()
    const { error } = await createClient()
      .from('notification_reads')
      .upsert(unread.map((item) => ({ user_id: userId, notification_key: item.id, read_at: now })), {
        onConflict: 'user_id,notification_key',
      })
    if (error) {
      await mutateReads(previous, { revalidate: false })
      throw error
    }
  }

  async function clearAll() {
    if (notifications.length === 0) return
    const previous = dismissed ?? []
    const rows = notifications.map((item) => ({ notification_key: item.id }))
    const dismissedIds = new Set(rows.map((row) => row.notification_key))
    await mutateDismissed(
      [...previous.filter((row) => !dismissedIds.has(row.notification_key)), ...rows],
      { revalidate: false },
    )
    const { error } = await createClient()
      .from('notification_dismissals')
      .upsert(
        notifications.map((item) => ({ user_id: userId, notification_key: item.id, dismissed_at: new Date().toISOString() })),
        { onConflict: 'user_id,notification_key' },
      )
    if (error) {
      await mutateDismissed(previous, { revalidate: false })
      throw error
    }
  }

  return {
    notifications,
    unreadCount: notifications.filter((item) => !item.isRead).length,
    isLoading: tasksLoading || examsLoading || eventsLoading || classesLoading || reviewsLoading || readsLoading || dismissedLoading || recordedEventsLoading,
    readError,
    historyError: eventsError,
    dismissError,
    markAsRead,
    markAllAsRead,
    clearAll,
  }
}
