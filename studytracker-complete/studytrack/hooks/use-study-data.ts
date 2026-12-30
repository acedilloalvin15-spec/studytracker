'use client'

import { useMemo } from 'react'
import useSWR from 'swr'
import { createClient } from '@/lib/supabase/client'
import { fetchTableRows } from '@/lib/offline-data'
import type {
  CalendarEvent,
  ClassSession,
  Exam,
  Profile,
  ReviewSession,
  Reviewer,
  Subject,
  Task,
} from '@/lib/types'

const DEFAULT_REMINDERS = { three_days: true, one_day: true, due_day: true, email: false }

function fetchTable<T>(table: string, order: string, ascending = true): Promise<T[]> {
  return fetchTableRows<T>(table, order, ascending)
}

export function useSubjects() {
  return useSWR<Subject[]>('subjects', () => fetchTable<Subject>('subjects', 'name'))
}

export function useTasks() {
  return useSWR<Task[]>('tasks', () => fetchTable<Task>('tasks', 'due_at'))
}

export function useClasses() {
  return useSWR<ClassSession[]>('classes', () => fetchTable<ClassSession>('classes', 'start_time'))
}

export function useExams() {
  return useSWR<Exam[]>('exams', () => fetchTable<Exam>('exams', 'exam_date'))
}

export function useReviewSessions() {
  return useSWR<ReviewSession[]>('review_sessions', () =>
    fetchTable<ReviewSession>('review_sessions', 'session_date'),
  )
}

export function useCalendarEvents() {
  return useSWR<CalendarEvent[]>('calendar_events', () => fetchTable<CalendarEvent>('calendar_events', 'event_date'))
}

export function useProfile(userId: string, fallbackData?: Profile) {
  return useSWR<Profile>(
    ['profile', userId],
    async () => {
      const supabase = createClient()
      // maybeSingle (not single): an account can exist before its profile row does,
      // and that must not put the profile into an error state.
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, school, year_level, avatar_url, timezone, reminder_settings')
        .eq('id', userId)
        .maybeSingle()
      if (error) throw error
      if (!data) return fallbackData as Profile
      return {
        ...(fallbackData ?? { school: null, year_level: null, avatar_url: null, timezone: null }),
        ...data,
        reminder_settings: data.reminder_settings ?? fallbackData?.reminder_settings ?? DEFAULT_REMINDERS,
      } as Profile
    },
    { fallbackData },
  )
}

export function useSubjectMap() {
  const { data } = useSubjects()
  // Memoized so callers get a stable Map between renders. A fresh Map on every
  // render would re-run every useMemo that lists it as a dependency.
  return useMemo(() => new Map((data ?? []).map((s) => [s.id, s])), [data])
}

export function useReviewers() {
  return useSWR<Reviewer[]>('reviewers', () => fetchTable<Reviewer>('reviewers', 'created_at', false))
}

/** One reviewer, taken from the saved list so it also works offline and right after it is made. */
export function useReviewer(id: string) {
  const list = useReviewers()
  const reviewer = list.data?.find((r) => r.id === id) ?? null
  return { data: reviewer, isLoading: list.isLoading, revalidate: list.mutate }
}
