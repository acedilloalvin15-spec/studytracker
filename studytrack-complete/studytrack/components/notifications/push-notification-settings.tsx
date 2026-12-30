'use client'

import { useEffect, useState } from 'react'
import { BellRing, BellOff } from 'lucide-react'
import { toast } from 'sonner'
import { useCurrentUser } from '@/components/app/user-provider'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'

function decodeApplicationKey(value: string) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0))
}

export function PushNotificationSettings() {
  const { userId } = useCurrentUser()
  const [supported, setSupported] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('unsupported')
  const [subscribed, setSubscribed] = useState(false)
  const [subscriptionChecked, setSubscriptionChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const publicKey = process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY

  useEffect(() => {
    const canPush =
      typeof window !== 'undefined' &&
      'Notification' in window &&
      'serviceWorker' in navigator &&
      'PushManager' in window
    setSupported(canPush)
    if (!canPush) {
      setSubscriptionChecked(true)
      return
    }
    setPermission(Notification.permission)
    void navigator.serviceWorker
      .getRegistration()
      .then(async (registration) => {
        const current = await registration?.pushManager.getSubscription()
        setSubscribed(!!current)
      })
      .catch((error) => {
        console.error('Could not check background notification subscription:', error)
      })
      .finally(() => setSubscriptionChecked(true))
  }, [])

  async function enable() {
    if (!publicKey) {
      toast.error('Background notifications are not configured yet.')
      return
    }
    setBusy(true)
    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      if (result !== 'granted') {
        toast.error(result === 'denied' ? 'Allow notifications in your browser settings to enable push alerts.' : 'Notification permission was not granted.')
        return
      }

      const registration = await navigator.serviceWorker.register('/sw.js')
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeApplicationKey(publicKey),
        }))
      const { error } = await createClient().from('notification_subscriptions').upsert(
        {
          user_id: userId,
          endpoint: subscription.endpoint,
          subscription: subscription.toJSON(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'endpoint' },
      )
      if (error) throw error
      setSubscribed(true)
      toast.success('Background notifications are enabled on this device.')
    } catch (error) {
      console.error('Could not enable background notifications:', error)
      toast.error('Could not enable notifications. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    setBusy(true)
    try {
      const registration = await navigator.serviceWorker.getRegistration()
      const subscription = await registration?.pushManager.getSubscription()
      if (!subscription) {
        setSubscribed(false)
        return
      }
      const { error } = await createClient()
        .from('notification_subscriptions')
        .delete()
        .eq('user_id', userId)
        .eq('endpoint', subscription.endpoint)
      if (error) throw error
      await subscription.unsubscribe()
      setSubscribed(false)
      toast.success('Background notifications are disabled on this device.')
    } catch (error) {
      console.error('Could not disable background notifications:', error)
      toast.error('Could not disable notifications. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (!subscriptionChecked || subscribed) return null

  return (
    <Card className="rounded-2xl">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            {subscribed ? <BellRing className="size-4" aria-hidden="true" /> : <BellOff className="size-4" aria-hidden="true" />}
          </span>
          <div>
            <p className="font-semibold">Background notifications</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {subscribed
                ? 'This device can receive reminders while the app is closed.'
                : !publicKey
                  ? 'Background push is not configured for this site yet.'
                  : !supported
                    ? 'Push notifications are not supported by this browser.'
                    : permission === 'denied'
                      ? 'Notifications are blocked in your browser settings.'
                      : 'Allow this device to receive reminders when you are away.'}
            </p>
          </div>
        </div>
        {supported && (subscribed ? (
          <Button type="button" variant="outline" size="sm" onClick={() => void disable()} disabled={busy}>
            Turn off
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={() => void enable()}
            disabled={busy || permission === 'denied' || !publicKey}
            title={!publicKey ? 'The site administrator must configure web push first.' : undefined}
          >
            <BellRing aria-hidden="true" />
            {busy ? 'Enabling…' : 'Enable notifications'}
          </Button>
        ))}
      </CardContent>
    </Card>
  )
}
