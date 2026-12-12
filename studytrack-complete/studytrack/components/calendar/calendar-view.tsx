'use client'

import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { BookOpenCheck, CalendarDays, ChevronLeft, ChevronRight, Clock, GraduationCap, ListChecks, Loader2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/app/confirm-dialog'
import { FormField } from '@/components/form-field'
import { SelectField } from '@/components/app/select-field'
import { PageHeader, SubjectDot } from '@/components/app/shared'
import { useCurrentUser } from '@/components/app/user-provider'
import { useCalendarEvents, useClasses, useExams, useReviewSessions, useSubjectMap, useSubjects, useTasks } from '@/hooks/use-study-data'
import { DAYS, formatDue, formatTime, isoDay, toDateKey } from '@/lib/dates'
import { deleteRow, insertRow, updateRow } from '@/lib/offline-queue'
import { calendarEventSchema, type CalendarEventValues } from '@/lib/validations'
import { cn } from '@/lib/utils'
import type { CalendarEvent } from '@/lib/types'

type DayItem = { id: string; kind: 'task' | 'class' | 'exam' | 'review' | 'event'; color?: string }

const NO_SUBJECT = 'none'

function withSeconds(time: string) {
  return time.length === 5 ? `${time}:00` : time
}

export function CalendarView() {
  const { data: tasks, isLoading } = useTasks()
  const { data: classes } = useClasses()
  const { data: exams } = useExams()
  const { data: reviewSessions } = useReviewSessions()
  const { data: events } = useCalendarEvents()
  const subjects = useSubjectMap()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState(() => new Date())
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [eventOpen, setEventOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [deletingEvent, setDeletingEvent] = useState<CalendarEvent | null>(null)

  // Students decide when their weekly classes appear on the calendar (for example,
  // at the start of a semester) and remove them when it ends. The choice is
  // remembered per account on this device; no date is assumed for them.
  const { userId } = useCurrentUser()
  const classesKey = `focuscadence-classes-on-calendar:${userId}`
  const [classesOnCalendar, setClassesOnCalendar] = useState(false)
  useEffect(() => {
    try {
      setClassesOnCalendar(localStorage.getItem(classesKey) === '1')
    } catch {
      /* storage blocked: default to hidden */
    }
  }, [classesKey])

  function toggleClassesOnCalendar() {
    const next = !classesOnCalendar
    setClassesOnCalendar(next)
    try {
      localStorage.setItem(classesKey, next ? '1' : '0')
    } catch {
      /* storage blocked: the choice lasts for this visit only */
    }
  }

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(month, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) }),
    [month],
  )

  const tasksByDay = useMemo(() => {
    const map = new Map<string, NonNullable<typeof tasks>>()
    for (const t of tasks ?? []) {
      const key = toDateKey(parseISO(t.due_at))
      map.set(key, [...(map.get(key) ?? []), t])
    }
    return map
  }, [tasks])

  const examsByDay = useMemo(() => {
    const map = new Map<string, NonNullable<typeof exams>>()
    for (const e of exams ?? []) map.set(e.exam_date, [...(map.get(e.exam_date) ?? []), e])
    return map
  }, [exams])

  const reviewsByDay = useMemo(() => {
    const map = new Map<string, NonNullable<typeof reviewSessions>>()
    for (const session of reviewSessions ?? []) {
      map.set(session.session_date, [...(map.get(session.session_date) ?? []), session])
    }
    return map
  }, [reviewSessions])

  const eventsByDay = useMemo(() => {
    const map = new Map<string, NonNullable<typeof events>>()
    for (const event of events ?? []) map.set(event.event_date, [...(map.get(event.event_date) ?? []), event])
    return map
  }, [events])

  const classesFor = (date: Date) => {
    if (!classesOnCalendar) return []
    return (classes ?? []).filter((c) => c.day_of_week === isoDay(date)).sort((a, b) => a.start_time.localeCompare(b.start_time))
  }

  function itemsFor(date: Date): DayItem[] {
    const key = toDateKey(date)
    return [
      ...(examsByDay.get(key) ?? []).map((e) => ({ id: `e${e.id}`, kind: 'exam' as const, color: subjects.get(e.subject_id)?.color })),
      ...(tasksByDay.get(key) ?? []).map((t) => ({ id: `t${t.id}`, kind: 'task' as const, color: t.subject_id ? subjects.get(t.subject_id)?.color : undefined })),
      ...classesFor(date).map((c) => ({ id: `c${c.id}`, kind: 'class' as const, color: subjects.get(c.subject_id)?.color })),
      ...(reviewsByDay.get(key) ?? []).map((session) => ({ id: `r${session.id}`, kind: 'review' as const, color: subjects.get(session.subject_id)?.color })),
      ...(eventsByDay.get(key) ?? []).map((event) => ({ id: `v${event.id}`, kind: 'event' as const, color: event.subject_id ? subjects.get(event.subject_id)?.color : undefined })),
    ]
  }

  const selectedKey = toDateKey(selected)
  const selectedTasks = tasksByDay.get(selectedKey) ?? []
  const selectedExams = examsByDay.get(selectedKey) ?? []
  const selectedClasses = classesFor(selected)
  const selectedReviews = reviewsByDay.get(selectedKey) ?? []
  const selectedEvents = eventsByDay.get(selectedKey) ?? []
  const nothing = !selectedTasks.length && !selectedExams.length && !selectedClasses.length && !selectedReviews.length && !selectedEvents.length

  function showDay(date: Date) {
    setSelected(date)
    setScheduleOpen(true)
  }

  function openNewEvent(date = selected) {
    setSelected(date)
    setEditingEvent(null)
    setScheduleOpen(false)
    setEventOpen(true)
  }

  function openEditEvent(event: CalendarEvent) {
    setEditingEvent(event)
    setScheduleOpen(false)
    setEventOpen(true)
  }

  async function confirmDeleteEvent() {
    if (!deletingEvent) return
    const result = await deleteRow('calendar_events', deletingEvent.id)
    if (result === 'failed') {
      toast.error('Could not delete the event.')
      return
    }
    toast.success(result === 'queued' ? 'Event removed on this device. It will sync when you are back online.' : 'Event removed')
  }

  return (
    <>
      <PageHeader
        title="Calendar"
        description="Deadlines, exams, classes, and events in one calendar."
        actions={
          <>
            <Button variant="outline" size="lg" onClick={toggleClassesOnCalendar}>
              {classesOnCalendar ? 'Remove classes from calendar' : 'Add classes to calendar'}
            </Button>
            <Button size="lg" onClick={() => openNewEvent()}><Plus aria-hidden="true" /> Add event</Button>
          </>
        }
      />

      <Card className="rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>
            <h2 aria-live="polite">{format(month, 'MMMM yyyy')}</h2>
          </CardTitle>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={() => { setMonth(startOfMonth(new Date())); setSelected(new Date()) }}>
              Today
            </Button>
            <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}>
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-96 rounded-xl" />
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
                {DAYS.map((d) => <div key={d.value} className="py-2">{d.short}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {days.map((date) => {
                  const items = itemsFor(date)
                  const inMonth = isSameMonth(date, month)
                  const isSelected = isSameDay(date, selected)
                  const hasExam = items.some((i) => i.kind === 'exam')
                  return (
                    <button
                      key={date.toISOString()}
                      type="button"
                      onClick={() => showDay(date)}
                      aria-label={`${format(date, 'EEEE, MMMM d')}, ${items.length} item${items.length === 1 ? '' : 's'}; open schedule`}
                      aria-pressed={isSelected}
                      className={cn(
                        'flex min-h-14 flex-col items-center gap-1 rounded-xl border border-transparent p-1.5 text-sm transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-20',
                        !inMonth && 'text-muted-foreground/50',
                        isToday(date) && 'font-bold text-primary',
                        isSelected && 'border-primary bg-primary/5',
                      )}
                    >
                      <span className={cn('flex size-6 items-center justify-center rounded-full', isToday(date) && 'bg-primary text-primary-foreground')}>
                        {format(date, 'd')}
                      </span>
                      <span className="flex flex-wrap justify-center gap-0.5" aria-hidden="true">
                        {items.slice(0, 4).map((i) => (
                          <span key={i.id} className={cn('block size-1.5 rounded-full', i.kind === 'exam' && 'ring-2 ring-urgent/60')} style={{ backgroundColor: i.color ?? 'var(--muted-foreground)' }} />
                        ))}
                      </span>
                      {hasExam && <span className="hidden text-[10px] font-semibold text-urgent md:block">Exam</span>}
                    </button>
                  )
                })}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">Dots use subject colors; exams have a red ring. Tap a day to see its schedule.</p>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{format(selected, 'EEEE, MMMM d, yyyy')}</DialogTitle>
            <DialogDescription>Everything scheduled or added for this day.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end">
            <Button size="sm" onClick={() => openNewEvent(selected)}><Plus aria-hidden="true" /> Add event</Button>
          </div>
          <div className="flex flex-col gap-5">
            {nothing && <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">Nothing scheduled. Enjoy the free time!</p>}

            {selectedExams.length > 0 && (
              <section aria-label="Exams">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><GraduationCap className="size-4 text-urgent" aria-hidden="true" /> Exams</h3>
                <ul className="flex flex-col gap-2">
                  {selectedExams.map((e) => {
                    const subject = subjects.get(e.subject_id)
                    return <li key={e.id} className="flex items-center gap-2 rounded-xl border p-3 text-sm font-medium"><SubjectDot color={subject?.color} />{e.title || `${subject?.name ?? 'Subject'} exam`}</li>
                  })}
                </ul>
              </section>
            )}

            {selectedTasks.length > 0 && (
              <section aria-label="Deadlines">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><ListChecks className="size-4 text-primary" aria-hidden="true" /> Deadlines</h3>
                <ul className="flex flex-col gap-2">
                  {selectedTasks.map((task) => {
                    const subject = task.subject_id ? subjects.get(task.subject_id) : undefined
                    return (
                      <li key={task.id} className="flex items-start gap-2 rounded-xl border p-3 text-sm">
                        <SubjectDot color={subject?.color} className="mt-1.5" />
                        <div className="min-w-0">
                          <p className={cn('font-medium', task.is_completed && 'text-muted-foreground line-through')}>{task.title}</p>
                          <p className="text-xs text-muted-foreground">{subject ? `${subject.name} · ` : ''}{task.is_completed ? 'Completed' : formatDue(task.due_at)}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            {selectedClasses.length > 0 && (
              <section aria-label="Classes">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Clock className="size-4 text-later" aria-hidden="true" /> Classes</h3>
                <ul className="flex flex-col gap-2">
                  {selectedClasses.map((classItem) => {
                    const subject = subjects.get(classItem.subject_id)
                    return (
                      <li key={classItem.id} className="rounded-xl border p-3 text-sm" style={{ borderLeftWidth: 4, borderLeftColor: subject?.color }}>
                        <p className="font-medium">{subject?.name ?? 'Class'}</p>
                        <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                          <span>{formatTime(classItem.start_time)} – {formatTime(classItem.end_time)}</span>
                          {classItem.room && <span className="flex items-center gap-1"><MapPin className="size-3" aria-hidden="true" />{classItem.room}</span>}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            {selectedReviews.length > 0 && (
              <section aria-label="Study sessions">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><BookOpenCheck className="size-4 text-primary" aria-hidden="true" /> Study sessions</h3>
                <ul className="flex flex-col gap-2">
                  {selectedReviews.map((session) => {
                    const subject = subjects.get(session.subject_id)
                    return (
                      <li key={session.id} className="flex items-center gap-2 rounded-xl border p-3 text-sm">
                        <SubjectDot color={subject?.color} />
                        <span className="font-medium">{subject?.name ?? 'Study session'}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{session.is_done ? 'Completed' : 'Planned'}</span>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            {selectedEvents.length > 0 && (
              <section aria-label="Personal events">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><CalendarDays className="size-4 text-primary" aria-hidden="true" /> Personal events</h3>
                <ul className="flex flex-col gap-2">
                  {selectedEvents.map((event) => {
                    const subject = event.subject_id ? subjects.get(event.subject_id) : undefined
                    return (
                      <li key={event.id} className="flex items-start gap-2 rounded-xl border p-3 text-sm">
                        <SubjectDot color={subject?.color} className="mt-1.5" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{event.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {subject ? `${subject.name} · ` : ''}
                            {event.start_time && event.end_time ? `${formatTime(event.start_time)} – ${formatTime(event.end_time)}` : 'All day'}
                          </p>
                          {event.description && <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{event.description}</p>}
                        </div>
                        <div className="flex shrink-0">
                          <Button variant="ghost" size="icon-xs" aria-label={`Edit ${event.title}`} onClick={() => openEditEvent(event)}>
                            <Pencil aria-hidden="true" />
                          </Button>
                          <Button variant="ghost" size="icon-xs" aria-label={`Delete ${event.title}`} onClick={() => setDeletingEvent(event)}>
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <CalendarEventDialog
        open={eventOpen}
        onOpenChange={setEventOpen}
        event={editingEvent}
        defaultDate={selected}
      />
      <ConfirmDialog
        open={!!deletingEvent}
        onOpenChange={(open) => !open && setDeletingEvent(null)}
        title="Delete this event?"
        description={`"${deletingEvent?.title ?? ''}" will be removed from your calendar.`}
        onConfirm={confirmDeleteEvent}
      />
    </>
  )
}

function CalendarEventDialog({
  open,
  onOpenChange,
  event,
  defaultDate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  event: CalendarEvent | null
  defaultDate: Date
}) {
  const { data: subjects } = useSubjects()
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CalendarEventValues>({ resolver: zodResolver(calendarEventSchema) })

  useEffect(() => {
    if (!open) return
    reset(
      event
        ? {
            title: event.title,
            subject_id: event.subject_id ?? NO_SUBJECT,
            event_date: event.event_date,
            start_time: event.start_time?.slice(0, 5) ?? '',
            end_time: event.end_time?.slice(0, 5) ?? '',
            description: event.description ?? '',
          }
        : {
            title: '',
            subject_id: NO_SUBJECT,
            event_date: format(defaultDate, 'yyyy-MM-dd'),
            start_time: '',
            end_time: '',
            description: '',
          },
    )
  }, [defaultDate, event, open, reset])

  async function onSubmit(values: CalendarEventValues) {
    const payload = {
      title: values.title.trim(),
      subject_id: values.subject_id && values.subject_id !== NO_SUBJECT ? values.subject_id : null,
      event_date: values.event_date,
      start_time: values.start_time ? withSeconds(values.start_time) : null,
      end_time: values.end_time ? withSeconds(values.end_time) : null,
      description: values.description?.trim() || null,
    }
    const result = event
      ? await updateRow('calendar_events', event.id, payload)
      : await insertRow('calendar_events', payload)
    if (result === 'failed') {
      toast.error('Could not save the event. Please try again.')
      return
    }
    toast.success(
      result === 'queued'
        ? 'Event saved on this device. It will sync when you are back online.'
        : event
          ? 'Event updated'
          : 'Event added',
    )
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(42rem,calc(100dvh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{event ? 'Edit event' : 'Add a calendar event'}</DialogTitle>
          <DialogDescription>Add a personal event to your calendar. It can be all day or have a start and end time.</DialogDescription>
        </DialogHeader>
        <form
          id="calendar-event-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain"
        >
          <FormField id="event-title" label="Event name" error={errors.title?.message}>
            <Input id="event-title" className="h-10" placeholder="e.g. Science fair" {...register('title')} />
          </FormField>
          <FormField id="event-date" label="Date" error={errors.event_date?.message}>
            <Input id="event-date" type="date" className="h-10" {...register('event_date')} />
          </FormField>
          <FormField id="event-subject" label="Subject (optional)">
            <Controller
              control={control}
              name="subject_id"
              render={({ field }) => (
                <SelectField
                  id="event-subject"
                  value={field.value ?? NO_SUBJECT}
                  onChange={field.onChange}
                  placeholder="No subject"
                  options={[
                    { value: NO_SUBJECT, label: 'No subject' },
                    ...(subjects ?? []).map((subject) => ({ value: subject.id, label: subject.name, color: subject.color })),
                  ]}
                />
              )}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField id="event-start" label="Starts (optional)" error={errors.start_time?.message}>
              <Input id="event-start" type="time" className="h-10" aria-invalid={!!errors.start_time} {...register('start_time')} />
            </FormField>
            <FormField id="event-end" label="Ends (optional)" error={errors.end_time?.message}>
              <Input id="event-end" type="time" className="h-10" aria-invalid={!!errors.end_time} {...register('end_time')} />
            </FormField>
          </div>
          <FormField id="event-description" label="Notes (optional)" error={errors.description?.message}>
            <Textarea id="event-description" rows={3} placeholder="Details for this event" {...register('description')} />
          </FormField>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="calendar-event-form" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            {event ? 'Save changes' : 'Add event'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
