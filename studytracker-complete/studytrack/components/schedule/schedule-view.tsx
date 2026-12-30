'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { addDays, eachDayOfInterval, endOfWeek, format, isSameDay, isToday, parseISO, startOfWeek } from 'date-fns'
import { BookMarked, CalendarRange, ChevronLeft, ChevronRight, Clock, Loader2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { FormField } from '@/components/form-field'
import { ConfirmDialog } from '@/components/app/confirm-dialog'
import { EmptyState, PageHeader } from '@/components/app/shared'
import { SelectField } from '@/components/app/select-field'
import { useClasses, useSubjectMap, useSubjects } from '@/hooks/use-study-data'
import { formatTime, isoDay, toDateKey } from '@/lib/dates'
import { deleteRow, insertRow, updateRow } from '@/lib/offline-queue'
import { classSchema, type ClassValues } from '@/lib/validations'
import { cn } from '@/lib/utils'
import type { ClassSession } from '@/lib/types'

/** "08:00" becomes "08:00:00", the same shape the database returns. */
function withSeconds(time: string) {
  return time.length === 5 ? `${time}:00` : time
}

export function ScheduleView() {
  const { data: classes, isLoading } = useClasses()
  const { data: subjectList, isLoading: loadingSubjects } = useSubjects()
  const subjects = useSubjectMap()
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ClassSession | null>(null)
  const [deleting, setDeleting] = useState<ClassSession | null>(null)

  const weekDays = useMemo(
    () => eachDayOfInterval({ start: weekStart, end: endOfWeek(weekStart, { weekStartsOn: 1 }) }),
    [weekStart],
  )

  function openNew(date?: Date) {
    setEditing(null)
    if (date) setSelectedDate(date)
    setDialogOpen(true)
  }

  function goToday() {
    setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))
    setSelectedDate(new Date())
  }

  async function confirmDelete() {
    if (!deleting) return
    const result = await deleteRow('classes', deleting.id)
    if (result === 'failed') {
      toast.error('Could not delete the class.')
      return
    }
    toast.success(result === 'queued' ? 'Class removed on this device. It will sync when you are back online.' : 'Class removed')
  }

  const byDate = (date: Date) =>
    (classes ?? []).filter((c) => c.class_date === toDateKey(date)).sort((a, b) => a.start_time.localeCompare(b.start_time))

  const noSubjects = !loadingSubjects && !subjectList?.length

  return (
    <>
      <PageHeader
        title="Schedule"
        description="Your classes, week by week."
        actions={
          !noSubjects && (
            <Button size="lg" onClick={() => openNew()}>
              <Plus aria-hidden="true" /> Add class
            </Button>
          )
        }
      />

      {noSubjects ? (
        <EmptyState
          icon={BookMarked}
          title="Add a subject first"
          description="Add a subject first, then plan your classes."
          action={
            <Link href="/subjects" className={buttonVariants()}>
              Go to Subjects
            </Link>
          }
        />
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-7">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold" aria-live="polite">
              {format(weekStart, 'MMM d')} – {format(endOfWeek(weekStart, { weekStartsOn: 1 }), 'MMM d, yyyy')}
            </h2>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={goToday}>
                Today
              </Button>
              <Button variant="ghost" size="icon" aria-label="Previous week" onClick={() => setWeekStart((w) => addDays(w, -7))}>
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Next week" onClick={() => setWeekStart((w) => addDays(w, 7))}>
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>

          {!classes?.length && (
            <EmptyState
              icon={CalendarRange}
              title="No classes yet"
              description="Add each class with its date and time."
              action={
                <Button onClick={() => openNew()}>
                  <Plus aria-hidden="true" /> Add your first class
                </Button>
              }
              className="mb-6"
            />
          )}

          <div role="tablist" aria-label="Day of week" className="mb-4 flex gap-1.5 overflow-x-auto pb-1 md:hidden">
            {weekDays.map((date) => (
              <button
                key={date.toISOString()}
                type="button"
                role="tab"
                aria-selected={isSameDay(date, selectedDate)}
                onClick={() => setSelectedDate(date)}
                className={cn(
                  'shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                  isSameDay(date, selectedDate) ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
                )}
              >
                {format(date, 'EEE d')}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
            {weekDays.map((date) => {
              const items = byDate(date)
              return (
                <section
                  key={date.toISOString()}
                  aria-label={format(date, 'EEEE, MMMM d')}
                  className={cn('flex-col gap-2 rounded-2xl border bg-card p-3', isSameDay(date, selectedDate) ? 'flex' : 'hidden md:flex')}
                >
                  <div className="flex items-center justify-between">
                    <h2 className={cn('text-sm font-semibold', isToday(date) && 'text-primary')}>
                      <span className="md:hidden">{format(date, 'EEEE')}</span>
                      <span className="hidden md:inline">{format(date, 'EEE d')}</span>
                      {isToday(date) && <span className="ml-1.5 text-xs font-normal text-muted-foreground">today</span>}
                    </h2>
                    <Button variant="ghost" size="icon-sm" aria-label={`Add class on ${format(date, 'EEEE, MMMM d')}`} onClick={() => openNew(date)}>
                      <Plus aria-hidden="true" />
                    </Button>
                  </div>
                  {items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">No classes</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {items.map((c) => {
                        const s = subjects.get(c.subject_id)
                        return (
                          <li
                            key={c.id}
                            className="rounded-xl border p-2.5 text-sm"
                            style={{ borderLeftWidth: 4, borderLeftColor: s?.color, backgroundColor: s ? `${s.color}12` : undefined }}
                          >
                            <p className="font-medium break-words">{s?.name ?? 'Class'}</p>
                            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="size-3 shrink-0" aria-hidden="true" />
                              {formatTime(c.start_time)} – {formatTime(c.end_time)}
                            </p>
                            {c.room && (
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="size-3 shrink-0" aria-hidden="true" />
                                {c.room}
                              </p>
                            )}
                            <div className="mt-1.5 flex gap-1">
                              <Button variant="ghost" size="icon-xs" aria-label={`Edit ${s?.name ?? 'class'}`} onClick={() => { setEditing(c); setDialogOpen(true) }}>
                                <Pencil aria-hidden="true" />
                              </Button>
                              <Button variant="ghost" size="icon-xs" aria-label={`Delete ${s?.name ?? 'class'}`} onClick={() => setDeleting(c)}>
                                <Trash2 aria-hidden="true" />
                              </Button>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </section>
              )
            })}
          </div>
        </>
      )}

      <ClassDialog open={dialogOpen} onOpenChange={setDialogOpen} session={editing} defaultDate={selectedDate} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Remove this class?"
        description="It will be removed from your schedule."
        confirmLabel="Remove"
        onConfirm={confirmDelete}
      />
    </>
  )
}

function ClassDialog({
  open,
  onOpenChange,
  session,
  defaultDate,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  session: ClassSession | null
  defaultDate: Date
}) {
  const { data: subjects } = useSubjects()
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ClassValues>({ resolver: zodResolver(classSchema) })

  useEffect(() => {
    if (!open) return
    reset(
      session
        ? {
            subject_id: session.subject_id,
            class_date: session.class_date,
            start_time: session.start_time.slice(0, 5),
            end_time: session.end_time.slice(0, 5),
            room: session.room ?? '',
          }
        : { subject_id: '', class_date: format(defaultDate, 'yyyy-MM-dd'), start_time: '08:00', end_time: '09:00', room: '' },
    )
  }, [open, session, defaultDate, reset])

  async function onSubmit(values: ClassValues) {
    const payload = {
      subject_id: values.subject_id,
      class_date: values.class_date,
      day_of_week: isoDay(parseISO(values.class_date)),
      start_time: withSeconds(values.start_time),
      end_time: withSeconds(values.end_time),
      room: values.room?.trim() || null,
    }
    // Works offline too: the class is saved on this device and sent when the internet is back.
    const result = session ? await updateRow('classes', session.id, payload) : await insertRow('classes', payload)
    if (result === 'failed') {
      toast.error('Could not save the class. Please try again.')
      return
    }
    toast.success(
      result === 'queued'
        ? 'Class saved on this device. It will sync when you are back online.'
        : session
          ? 'Class updated'
          : 'Class added',
    )
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(42rem,calc(100dvh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{session ? 'Edit class' : 'Add a class'}</DialogTitle>
          <DialogDescription>Shows on your calendar on this date only.</DialogDescription>
        </DialogHeader>
        <form
          id="class-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain"
        >
          <FormField id="class_subject" label="Subject" error={errors.subject_id?.message}>
            <Controller
              control={control}
              name="subject_id"
              render={({ field }) => (
                <SelectField
                  id="class_subject"
                  value={field.value}
                  onChange={field.onChange}
                  invalid={!!errors.subject_id}
                  placeholder="Choose a subject"
                  options={(subjects ?? []).map((s) => ({ value: s.id, label: s.name, color: s.color }))}
                />
              )}
            />
          </FormField>
          <FormField id="class_date" label="Date" error={errors.class_date?.message}>
            <Input id="class_date" type="date" className="h-10" aria-invalid={!!errors.class_date} {...register('class_date')} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField id="start_time" label="Starts" error={errors.start_time?.message}>
              <Input id="start_time" type="time" className="h-10" aria-invalid={!!errors.start_time} {...register('start_time')} />
            </FormField>
            <FormField id="end_time" label="Ends" error={errors.end_time?.message}>
              <Input id="end_time" type="time" className="h-10" aria-invalid={!!errors.end_time} {...register('end_time')} />
            </FormField>
          </div>
          <FormField id="room" label="Room (optional)">
            <Input id="room" placeholder="e.g. Room 204" className="h-10" {...register('room')} />
          </FormField>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="class-form" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            {session ? 'Save changes' : 'Add class'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
