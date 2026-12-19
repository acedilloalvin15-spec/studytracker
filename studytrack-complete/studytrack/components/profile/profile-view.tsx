'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { mutate } from 'swr'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/form-field'
import { ConfirmDialog } from '@/components/app/confirm-dialog'
import { PageHeader } from '@/components/app/shared'
import { useCurrentUser } from '@/components/app/user-provider'
import { AvatarEditor } from '@/components/settings/avatar-editor'
import { createClient } from '@/lib/supabase/client'
import { saveProfilePatch } from '@/lib/profile'
import { clearOfflineData } from '@/lib/offline'
import { profileSchema, type ProfileValues } from '@/lib/validations'

export function ProfileView() {
  return (
    <>
      <PageHeader title="Profile" description="Your picture, details, and account." />
      <div className="grid w-full max-w-5xl grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <ProfileCard />
        </div>
        <div className="lg:col-span-2">
          <DangerCard />
        </div>
      </div>
    </>
  )
}

function ProfileCard() {
  const { userId, profile, mutateProfile } = useCurrentUser()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: profile.full_name ?? '', school: profile.school ?? '', year_level: profile.year_level ?? '' },
  })

  async function onSubmit(values: ProfileValues) {
    const payload = {
      full_name: values.full_name,
      school: values.school?.trim() || null,
      year_level: values.year_level?.trim() || null,
    }
    // Creates the profile row if it does not exist yet, and shows the real error when it fails.
    const result = await saveProfilePatch(userId, payload)
    if (!result.ok) {
      toast.error(`Could not save your profile. ${result.error}`)
      return
    }
    await mutateProfile({ ...profile, id: userId, ...payload }, { revalidate: false })
    reset(values)
    toast.success('Profile saved')
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>This is how Focus Cadence greets you.</CardDescription>
      </CardHeader>
      <CardContent>
        <AvatarEditor />
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FormField id="full_name" label="Full name" error={errors.full_name?.message}>
            <Input id="full_name" autoComplete="name" className="h-10" aria-invalid={!!errors.full_name} {...register('full_name')} />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="school" label="School (optional)">
              <Input id="school" placeholder="e.g. Davao City National HS" className="h-10" {...register('school')} />
            </FormField>
            <FormField id="year_level" label="Year level (optional)">
              <Input id="year_level" placeholder="e.g. Grade 11 or 2nd year" className="h-10" {...register('year_level')} />
            </FormField>
          </div>
          <Button type="submit" className="h-10 self-start" disabled={isSubmitting || !isDirty}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            Save profile
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function DangerCard() {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  async function deleteAccount() {
    const res = await fetch('/api/account/delete', { method: 'POST' })
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      toast.error(body?.error ?? 'Could not delete your account.')
      throw new Error('delete failed')
    }
    await createClient().auth.signOut()
    await clearOfflineData()
    // Drop everything the account had in memory before leaving the app.
    await mutate(() => true, undefined, { revalidate: false })
    toast.success('Your account was deleted.')
    router.replace('/')
    router.refresh()
  }

  return (
    <Card className="rounded-2xl border-destructive/30">
      <CardHeader>
        <CardTitle className="text-destructive">Delete account</CardTitle>
        <CardDescription>Permanently removes your account, subjects, tasks, schedule, and review plans. This cannot be undone.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="destructive" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </CardContent>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete your account?"
        description="Everything you saved in Focus Cadence will be permanently deleted."
        confirmLabel="Yes, delete everything"
        onConfirm={() => deleteAccount().catch(() => undefined)}
      />
    </Card>
  )
}
