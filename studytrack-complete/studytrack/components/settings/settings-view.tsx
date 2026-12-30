'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { FormField } from '@/components/form-field'
import { PageHeader } from '@/components/app/shared'
import { SelectField } from '@/components/app/select-field'
import { ThemeToggle } from '@/components/theme-toggle'
import { useCurrentUser } from '@/components/app/user-provider'
import { createClient } from '@/lib/supabase/client'
import { friendlyAuthError } from '@/lib/auth'
import { saveProfilePatch } from '@/lib/profile'
import { passwordSchema } from '@/lib/validations'
import type { ReminderSettings } from '@/lib/types'
import type { z } from 'zod'

const REMINDERS: { key: keyof ReminderSettings; label: string; hint: string }[] = [
  { key: 'three_days', label: '3 days before', hint: 'Show deadlines in the bell up to 3 days ahead.' },
  { key: 'one_day', label: '1 day before', hint: 'Show deadlines due within 24 hours.' },
  { key: 'due_day', label: 'On the due day', hint: 'Always show tasks due today.' },
  { key: 'email', label: 'Email reminders', hint: 'Saves your choice for email reminders.' },
]

export function SettingsView() {
  return (
    <>
      <PageHeader title="Settings" description="Security, reminders, and appearance." />
      <div className="grid w-full max-w-5xl grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-2">
        <PasswordCard />
        <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
          <ReminderCard />
          <AppearanceCard />
        </div>
      </div>
    </>
  )
}

function ReminderCard() {
  const { userId, profile, mutateProfile } = useCurrentUser()
  const [saving, setSaving] = useState<string | null>(null)

  async function toggle(key: keyof ReminderSettings, value: boolean) {
    const next = { ...profile.reminder_settings, [key]: value }
    setSaving(key)
    await mutateProfile({ ...profile, reminder_settings: next }, { revalidate: false })
    const result = await saveProfilePatch(userId, { reminder_settings: next })
    setSaving(null)
    if (!result.ok) {
      await mutateProfile({ ...profile }, { revalidate: false })
      toast.error(`Could not save that change. ${result.error}`)
      return
    }
    toast.success('Reminder preference saved')
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Reminders</CardTitle>
        <CardDescription>Choose when deadlines appear in your notification bell.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {REMINDERS.map(({ key, label, hint }) => (
            <li key={key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p id={`rem-${key}`} className="text-sm font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{hint}</p>
              </div>
              <Switch
                aria-labelledby={`rem-${key}`}
                checked={!!profile.reminder_settings[key]}
                disabled={saving === key}
                onCheckedChange={(v) => toggle(key, v)}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function AppearanceCard() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>Pick light, dark, or follow your device.</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1 sm:max-w-56">
          <SelectField
            ariaLabel="Theme"
            className="data-[size=default]:h-10"
            value={mounted ? theme ?? 'system' : undefined}
            onChange={setTheme}
            options={[
              { value: 'system', label: 'Match my device' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </div>
        <ThemeToggle />
      </CardContent>
    </Card>
  )
}

function PasswordCard() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema) })

  async function onSubmit({ password }: z.infer<typeof passwordSchema>) {
    const { error } = await createClient().auth.updateUser({ password })
    if (error) {
      toast.error(friendlyAuthError(error))
      return
    }
    reset()
    toast.success('Password changed')
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Security</CardTitle>
        <CardDescription>Change your password. Use at least 8 characters. If you signed in with Google, you can set a password here too.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FormField id="new_password" label="New password" error={errors.password?.message}>
            <Input id="new_password" type="password" autoComplete="new-password" className="h-10" aria-invalid={!!errors.password} {...register('password')} />
          </FormField>
          <FormField id="confirm_new_password" label="Confirm new password" error={errors.confirmPassword?.message}>
            <Input id="confirm_new_password" type="password" autoComplete="new-password" className="h-10" aria-invalid={!!errors.confirmPassword} {...register('confirmPassword')} />
          </FormField>
          <Button type="submit" className="h-11 w-full sm:h-10 sm:w-auto sm:self-start" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            Update password
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
