'use client'

import { useMemo } from 'react'
import useSWR from 'swr'
import { addDays, differenceInCalendarDays, format, parseISO, startOfDay } from 'date-fns'
import { createClient } from '@/lib/supabase/client'
import { useCurrentUser } from '@/components/app/user-provider'
import { useCalendarEvents, useClasses, useExams, useReviewSessions, useSubjectMap, useTasks } from '@/hooks/use-study-data'
import { formatDue, isoDay, toDateKey } from '@/lib/dates'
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

function dateDetail(date: Date) {
  const days = differenceInCalendarDays(date, startOfDay(new Date()))
  if (days === 0) return `Today · ${format(date, 'h:mm a')}`
  if (days === 1) return `Tomorrow · ${format(date, 'h:mm a')}`
  return format(date, "EEE, MMM d 'at' h:mm a")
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
}: {
  tasks: Task[]
  exams: Exam[]
  events: CalendarEvent[]
  classes: ClassSession[]
  reviews: ReviewSession[]
  subjects: Map<string, { name: string }>
  readKeys: Set<string>
  reminderSettings: { three_days: boolean; one_day: boolean; due_day: boolean }
}): NotificationItem[] {
  const now = new Date()
  const start = startOfDay(now)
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
    const sameDay = due.toDateString() === now.toDateString()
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
    const startsAt = event.start_time ? parseISO(`${event.event_date}T${event.start_time}`) : date
    const subjectName = event.subject_id ? subjects.get(event.subject_id)?.name : undefined
    add({
      id: `event:${event.id}`,
      kind: 'event',
      title: event.title,
      detail: `${subjectName ? `${subjectName} · ` : ''}${event.start_time ? dateDetail(startsAt) : format(date, 'EEE, MMM d')}`,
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

  for (let offset = 0; offset < 7; offset++) {
    const date = addDays(start, offset)
    const dateKey = toDateKey(date)
    for (const session of classes.filter((item) => item.day_of_week === isoDay(date))) {
      const startsAt = parseISO(`${dateKey}T${session.start_time}`)
      if (startsAt < now) continue
      const subject = subjects.get(session.subject_id)?.name ?? 'Class'
      add({
        id: `class:${session.id}:${dateKey}`,
        kind: 'class',
        title: subject,
        detail: `${dateDetail(startsAt)}${session.room ? ` · ${session.room}` : ''}`,
        href: '/schedule',
        timestamp: startsAt.getTime(),
      })
    }
  }

  return items.sort((a, b) => a.timestamp - b.timestamp)
}

export function useNotifications() {
  const { userId, profile } = useCurrentUser()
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

  const readKeys = useMemo(() => new Set((reads ?? []).map((row) => row.notification_key)), [reads])
  const notifications = useMemo(
    () =>
      buildNotifications({
        tasks,
        exams,
        events,
        classes,
        reviews,
        subjects,
        readKeys,
        reminderSettings: profile.reminder_settings,
      }),
    [tasks, exams, events, classes, reviews, subjects, readKeys, profile.reminder_settings],
  )

  async function markAsRead(id: string) {
    const { error } = await createClient().from('notification_reads').upsert(
      { user_id: userId, notification_key: id, read_at: new Date().toISOString() },
      { onConflict: 'user_id,notification_key' },
    )
    if (error) throw error
    await mutateReads((current) => [...(current ?? []).filter((row) => row.notification_key !== id), { notification_key: id }], {
      revalidate: false,
    })
  }

  async function markAllAsRead() {
    const unread = notifications.filter((item) => !item.isRead)
    if (unread.length === 0) return
    const now = new Date().toISOString()
    const { error } = await createClient()
      .from('notification_reads')
      .upsert(unread.map((item) => ({ user_id: userId, notification_key: item.id, read_at: now })), {
        onConflict: 'user_id,notification_key',
      })
    if (error) throw error
    const allReads = unread.map((item) => ({ notification_key: item.id }))
    await mutateReads((current) => [
      ...(current ?? []).filter((row) => !allReads.some((read) => read.notification_key === row.notification_key)),
      ...allReads,
    ], { revalidate: false })
  }

  return {
    notifications,
    unreadCount: notifications.filter((item) => !item.isRead).length,
    isLoading: tasksLoading || examsLoading || eventsLoading || classesLoading || reviewsLoading || readsLoading,
    readError,
    markAsRead,
    markAllAsRead,
  }
}
