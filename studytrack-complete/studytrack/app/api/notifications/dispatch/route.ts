import { timingSafeEqual } from 'node:crypto'
import { addDays, addHours, differenceInCalendarDays, parseISO, subHours, subMinutes } from 'date-fns'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'
import { createClient } from '@supabase/supabase-js'
import { sendNotification, setVapidDetails, type PushSubscription } from 'web-push'
import { toDateKey } from '@/lib/dates'

export const runtime = 'nodejs'
export const maxDuration = 60

type NotificationKind = 'task' | 'exam' | 'event' | 'class' | 'review'
type ProfileRow = {
  id: string
  timezone: string | null
  reminder_settings: { three_days?: boolean; one_day?: boolean; due_day?: boolean } | null
}
type SubjectRow = { id: string; name: string }
type TaskRow = { id: string; user_id: string; subject_id: string | null; title: string; due_at: string; is_completed: boolean }
type ExamRow = { id: string; user_id: string; subject_id: string; title: string | null; exam_date: string }
type EventRow = { id: string; user_id: string; subject_id: string | null; title: string; event_date: string; start_time: string | null }
type ClassRow = { id: string; user_id: string; subject_id: string; class_date: string; start_time: string; room: string | null }
type ReviewRow = { id: string; user_id: string; subject_id: string; session_date: string; is_done: boolean }
type SubscriptionRow = {
  id: string
  user_id: string
  endpoint: string
  timezone: string
  subscription: PushSubscription
}
type Candidate = {
  user_id: string
  notification_key: string
  kind: NotificationKind
  title: string
  detail: string
  href: string
  scheduled_for: string
}

function unauthorized() {
  return Response.json({ error: 'Unauthorized' }, { status: 401 })
}

function validCronRequest(request: Request) {
  const secret = process.env.CRON_SECRET
  const header = request.headers.get('authorization') ?? ''
  const expected = `Bearer ${secret ?? ''}`
  const actualBytes = Buffer.from(header)
  const expectedBytes = Buffer.from(expected)
  return !!secret && actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes)
}

function localizedDate(date: Date, timezone: string) {
  return formatInTimeZone(date, timezone, 'yyyy-MM-dd')
}

function localDateTime(date: string, time: string, timezone: string) {
  return fromZonedTime(`${date}T${time}`, timezone)
}

function dayDistance(date: string, now: Date, timezone: string) {
  return differenceInCalendarDays(parseISO(date), parseISO(localizedDate(now, timezone)))
}

function whenDay(date: string, now: Date, timezone: string) {
  const days = dayDistance(date, now, timezone)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  return formatInTimeZone(localDateTime(date, '12:00:00', timezone), timezone, 'EEE, MMM d')
}

function whenDateTime(date: string, time: string, now: Date, timezone: string) {
  return `${whenDay(date, now, timezone)} · ${formatInTimeZone(localDateTime(date, time, timezone), timezone, 'h:mm a')}`
}

function taskDueDetail(dueAt: string, now: Date, timezone: string) {
  const due = new Date(dueAt)
  const dueDate = localizedDate(due, timezone)
  const days = dayDistance(dueDate, now, timezone)
  const time = formatInTimeZone(due, timezone, 'h:mm a')
  if (due < now) {
    if (days < 0) return `Overdue by ${Math.abs(days)} day${days === -1 ? '' : 's'}`
    return `Overdue · today ${time}`
  }
  if (days === 0) return `Today, ${time}`
  if (days === 1) return `Tomorrow, ${time}`
  return formatInTimeZone(due, timezone, "EEE, MMM d 'at' h:mm a")
}

function buildCandidates(
  now: Date,
  profiles: ProfileRow[],
  subjects: Map<string, string>,
  tasks: TaskRow[],
  exams: ExamRow[],
  events: EventRow[],
  classes: ClassRow[],
  reviews: ReviewRow[],
  timezones: Map<string, string>,
): Candidate[] {
  const candidates = new Map<string, Candidate>()
  const add = (candidate: Candidate) => {
    if (new Date(candidate.scheduled_for) > now) return
    candidates.set(`${candidate.user_id}:${candidate.notification_key}`, candidate)
  }
  const profileMap = new Map(profiles.map((profile) => [profile.id, profile]))
  const timezoneFor = (userId: string) => timezones.get(userId) || 'UTC'

  for (const task of tasks) {
    if (task.is_completed) continue
    const profile = profileMap.get(task.user_id)
    if (!profile) continue
    const timezone = timezoneFor(task.user_id)
    const settings = profile.reminder_settings ?? {}
    const leadHours = settings.three_days ? 72 : settings.one_day ? 24 : settings.due_day ? 0 : null
    if (leadHours === null) continue
    const due = new Date(task.due_at)
    const scheduled = leadHours ? subHours(due, leadHours) : due
    const subjectName = task.subject_id ? subjects.get(task.subject_id) : undefined
    add({
      user_id: task.user_id,
      notification_key: `task:${task.id}`,
      kind: 'task',
      title: task.title,
      detail: `${subjectName ? `${subjectName} · ` : ''}${taskDueDetail(task.due_at, now, timezone)}`,
      href: '/tasks',
      scheduled_for: scheduled.toISOString(),
    })
  }

  for (const exam of exams) {
    const timezone = timezoneFor(exam.user_id)
    const alertAt = subHours(localDateTime(exam.exam_date, '09:00:00', timezone), 72)
    const subjectName = subjects.get(exam.subject_id)
    add({
      user_id: exam.user_id,
      notification_key: `exam:${exam.id}`,
      kind: 'exam',
      title: exam.title || `${subjectName ?? 'Subject'} exam`,
      detail: `${subjectName ? `${subjectName} · ` : ''}${whenDay(exam.exam_date, now, timezone)}`,
      href: '/review',
      scheduled_for: alertAt.toISOString(),
    })
  }

  for (const event of events) {
    const timezone = timezoneFor(event.user_id)
    const localStart = localDateTime(event.event_date, event.start_time || '09:00:00', timezone)
    const notifyAt = event.start_time ? subMinutes(localStart, 30) : localStart
    const subjectName = event.subject_id ? subjects.get(event.subject_id) : undefined
    add({
      user_id: event.user_id,
      notification_key: `event:${event.id}`,
      kind: 'event',
      title: event.title,
      detail: `${subjectName ? `${subjectName} · ` : ''}${event.start_time ? whenDateTime(event.event_date, event.start_time, now, timezone) : whenDay(event.event_date, now, timezone)}`,
      href: '/calendar',
      scheduled_for: notifyAt.toISOString(),
    })
  }

  for (const review of reviews) {
    const timezone = timezoneFor(review.user_id)
    if (review.is_done) continue
    const scheduled = localDateTime(review.session_date, '09:00:00', timezone)
    const subjectName = subjects.get(review.subject_id)
    add({
      user_id: review.user_id,
      notification_key: `review:${review.id}`,
      kind: 'review',
      title: `Review ${subjectName ?? 'subject'}`,
      detail: `Study session · ${whenDay(review.session_date, now, timezone)}`,
      href: '/review',
      scheduled_for: scheduled.toISOString(),
    })
  }

  for (const session of classes) {
    const timezone = timezoneFor(session.user_id)
    const subjectName = subjects.get(session.subject_id) ?? 'Class'
    // Only the class's own date counts. Tomorrow is included for reminders that fall just before midnight.
    const days = dayDistance(session.class_date, now, timezone)
    if (days < 0 || days > 1) continue
    const startsAt = localDateTime(session.class_date, session.start_time, timezone)
    add({
      user_id: session.user_id,
      notification_key: `class:${session.id}:${session.class_date}`,
      kind: 'class',
      title: subjectName,
      detail: `${whenDateTime(session.class_date, session.start_time, now, timezone)}${session.room ? ` · ${session.room}` : ''}`,
      href: '/schedule',
      scheduled_for: subMinutes(startsAt, 15).toISOString(),
    })
  }

  return [...candidates.values()]
}

export async function GET(request: Request) {
  if (!validCronRequest(request)) return unauthorized()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const vapidPublicKey = process.env.WEB_PUSH_PUBLIC_KEY
  const vapidPrivateKey = process.env.WEB_PUSH_PRIVATE_KEY
  const vapidSubject = process.env.WEB_PUSH_SUBJECT
  if (!supabaseUrl || !serviceKey || !vapidPublicKey || !vapidPrivateKey || !vapidSubject) {
    return Response.json({ error: 'Notification dispatch is not configured.' }, { status: 503 })
  }

  setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const now = new Date()
  const startDate = toDateKey(now)
  const endDate = toDateKey(addDays(now, 4))
  const [profilesResult, subjectsResult, tasksResult, examsResult, eventsResult, classesResult, reviewsResult, subscriptionsResult] =
    await Promise.all([
      admin.from('profiles').select('id, timezone, reminder_settings'),
      admin.from('subjects').select('id, name'),
      admin.from('tasks').select('id, user_id, subject_id, title, due_at, is_completed').eq('is_completed', false).lte('due_at', addHours(now, 72).toISOString()).limit(5000),
      admin.from('exams').select('id, user_id, subject_id, title, exam_date').gte('exam_date', startDate).lte('exam_date', endDate).limit(5000),
      admin.from('calendar_events').select('id, user_id, subject_id, title, event_date, start_time').gte('event_date', startDate).lte('event_date', endDate).limit(5000),
      admin.from('classes').select('id, user_id, subject_id, class_date, start_time, room').gte('class_date', toDateKey(addDays(now, -1))).lte('class_date', toDateKey(addDays(now, 2))).limit(5000),
      admin.from('review_sessions').select('id, user_id, subject_id, session_date, is_done').eq('is_done', false).gte('session_date', startDate).lte('session_date', endDate).limit(5000),
      admin.from('notification_subscriptions').select('id, user_id, endpoint, timezone, subscription').limit(5000),
    ])
  const errors = [profilesResult, subjectsResult, tasksResult, examsResult, eventsResult, classesResult, reviewsResult, subscriptionsResult]
    .filter((result) => result.error)
  if (errors.length) {
    console.error('Could not load notification dispatch data:', errors.map((result) => result.error?.message))
    return Response.json({ error: 'Could not load notification data.' }, { status: 500 })
  }

  const profiles = (profilesResult.data ?? []) as ProfileRow[]
  const subjects = new Map(((subjectsResult.data ?? []) as SubjectRow[]).map((subject) => [subject.id, subject.name]))
  const subscriptions = (subscriptionsResult.data ?? []) as SubscriptionRow[]
  const timezones = new Map<string, string>()
  for (const profile of profiles) {
    if (profile.timezone) timezones.set(profile.id, profile.timezone)
  }
  for (const subscription of subscriptions) {
    if (subscription.timezone && !timezones.has(subscription.user_id)) timezones.set(subscription.user_id, subscription.timezone)
  }
  const candidates = buildCandidates(
    now,
    profiles,
    subjects,
    (tasksResult.data ?? []) as TaskRow[],
    (examsResult.data ?? []) as ExamRow[],
    (eventsResult.data ?? []) as EventRow[],
    (classesResult.data ?? []) as ClassRow[],
    (reviewsResult.data ?? []) as ReviewRow[],
    timezones,
  )

  if (candidates.length) {
    const { error } = await admin.from('notification_events').upsert(candidates, {
      onConflict: 'user_id,notification_key',
      ignoreDuplicates: true,
    })
    if (error) {
      console.error('Could not record notifications:', error.message)
      return Response.json({ error: 'Could not record notifications.' }, { status: 500 })
    }
  }

  const { data: pending, error: pendingError } = await admin
    .from('notification_events')
    .select('id, user_id, notification_key, title, detail, href')
    .is('push_sent_at', null)
    .lte('scheduled_for', now.toISOString())
    .limit(500)
  if (pendingError) {
    console.error('Could not load pending notifications:', pendingError.message)
    return Response.json({ error: 'Could not load pending notifications.' }, { status: 500 })
  }

  const pendingKeys = (pending ?? []).map((notification) => notification.notification_key)
  const { data: readRows, error: readsError } = pendingKeys.length
    ? await admin.from('notification_reads').select('user_id, notification_key').in('notification_key', pendingKeys)
    : { data: [], error: null }
  if (readsError) {
    console.error('Could not check notification read state:', readsError.message)
    return Response.json({ error: 'Could not check notification read state.' }, { status: 500 })
  }
  const readSet = new Set((readRows ?? []).map((row) => `${row.user_id}:${row.notification_key}`))

  const subscriptionsByUser = new Map<string, SubscriptionRow[]>()
  for (const subscription of subscriptions) {
    subscriptionsByUser.set(subscription.user_id, [...(subscriptionsByUser.get(subscription.user_id) ?? []), subscription])
  }
  let pushCount = 0
  let failedCount = 0
  const validClassKeys = new Set(
    candidates.filter((c) => c.kind === 'class').map((c) => `${c.user_id}:${c.notification_key}`),
  )
  for (const notification of pending ?? []) {
    // Never send a saved class alert that no longer matches a class on its date.
    const staleClass =
      notification.notification_key.startsWith('class:') &&
      !validClassKeys.has(`${notification.user_id}:${notification.notification_key}`)
    if (staleClass || readSet.has(`${notification.user_id}:${notification.notification_key}`)) {
      const { error } = await admin
        .from('notification_events')
        .update({ push_sent_at: new Date().toISOString() })
        .eq('id', notification.id)
      if (error) console.error('Could not suppress a read push notification:', error.message)
      continue
    }
    const userSubscriptions = subscriptionsByUser.get(notification.user_id) ?? []
    let deliveryFailed = false
    for (const subscription of userSubscriptions) {
      try {
        await sendNotification(
          subscription.subscription,
          JSON.stringify({
            title: notification.title,
            body: notification.detail,
            notificationKey: notification.notification_key,
            url: notification.href,
          }),
          { TTL: 3600 },
        )
        pushCount++
      } catch (error) {
        const statusCode = typeof error === 'object' && error && 'statusCode' in error ? Number(error.statusCode) : 0
        if (statusCode === 404 || statusCode === 410) {
          const { error: deleteError } = await admin.from('notification_subscriptions').delete().eq('id', subscription.id)
          if (deleteError) console.error('Could not remove expired push subscription:', deleteError.message)
        } else {
          deliveryFailed = true
          console.error('Could not deliver a push notification:', error)
        }
      }
    }
    if (deliveryFailed) {
      failedCount++
      continue
    }
    const { error } = await admin
      .from('notification_events')
      .update({ push_sent_at: new Date().toISOString() })
      .eq('id', notification.id)
    if (error) {
      failedCount++
      console.error('Could not mark push notification as sent:', error.message)
    }
  }

  return Response.json({ recorded: candidates.length, pushCount, failedCount })
}
