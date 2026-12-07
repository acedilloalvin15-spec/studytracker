'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { CloudUpload, WifiOff } from 'lucide-react'
import { toast } from 'sonner'
import { pendingCountSnapshot, subscribeQueue } from '@/lib/offline-queue'

function subscribeOnline(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

export function OfflineBanner() {
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)
  const pending = useSyncExternalStore(subscribeQueue, pendingCountSnapshot, () => 0)

  useEffect(() => {
    let wasOnline = navigator.onLine

    function onConnectionChange() {
      const nowOnline = navigator.onLine
      if (nowOnline === wasOnline) return

      wasOnline = nowOnline
      if (nowOnline) {
        toast.success("You're back online.", { id: 'connectivity-status', duration: 3000 })
      } else {
        toast("You're offline", {
          id: 'connectivity-status',
          description:
            'You can still add and change deadlines, subjects, classes, exams, and calendar events. They are saved on your phone and sent when you are back online.',
          icon: <WifiOff className="size-4 text-urgent" aria-hidden="true" />,
          duration: 3000,
        })
      }
    }

    window.addEventListener('online', onConnectionChange)
    window.addEventListener('offline', onConnectionChange)
    return () => {
      window.removeEventListener('online', onConnectionChange)
      window.removeEventListener('offline', onConnectionChange)
    }
  }, [])

  if (!online || pending === 0) return null

  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] z-50 mx-auto flex max-w-md items-start gap-2 rounded-2xl border bg-card px-4 py-3 text-sm shadow-lg md:bottom-4"
    >
      <CloudUpload className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="text-pretty">
        Saving {pending} change{pending === 1 ? '' : 's'} you made offline…
      </p>
    </div>
  )
}
