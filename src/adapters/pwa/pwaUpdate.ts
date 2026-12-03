import { registerSW } from 'virtual:pwa-register'
import type { RegisterSWOptions } from 'vite-plugin-pwa/types'

export type PwaUpdateAvailability = 'checking' | 'available' | 'current' | 'unavailable'

export type PwaUpdateSnapshot = {
  availability: PwaUpdateAvailability
  dismissed: boolean
}

export type RegisterPwaWorker = (options?: RegisterSWOptions) => (reloadPage?: boolean) => Promise<void>
export type ReturnTypeOfPwaUpdateStore = ReturnType<typeof createPwaUpdateStore>

type ServiceWorkerRegistrationLike = Pick<ServiceWorkerRegistration, 'waiting' | 'installing' | 'update'>

const INITIAL_SNAPSHOT: PwaUpdateSnapshot = { availability: 'checking', dismissed: false }

// Checks at app startup. A failed or offline check must never be shown as current.
export async function checkForPwaUpdate(
  registration: ServiceWorkerRegistrationLike,
): Promise<PwaUpdateAvailability> {
  if (registration.waiting) return 'available'

  try {
    await registration.update()
  } catch {
    return 'unavailable'
  }

  if (registration.waiting) return 'available'

  const installing = registration.installing
  if (installing) {
    const finalState = await waitForInstallation(installing)
    if (registration.waiting) return 'available'
    if (finalState === 'redundant') return 'unavailable'
  }

  return 'current'
}

function waitForInstallation(worker: ServiceWorker): Promise<ServiceWorkerState> {
  if (worker.state !== 'installing') return Promise.resolve(worker.state)

  return new Promise((resolve) => {
    function onStateChange() {
      if (worker.state === 'installing') return
      worker.removeEventListener('statechange', onStateChange)
      resolve(worker.state)
    }

    worker.addEventListener('statechange', onStateChange)
    onStateChange()
  })
}

export function createPwaUpdateStore(registerWorker: RegisterPwaWorker = registerSW) {
  let snapshot = INITIAL_SNAPSHOT
  let updateServiceWorker: ((reloadPage?: boolean) => Promise<void>) | undefined
  const subscribers = new Set<() => void>()

  function publish(availability: PwaUpdateAvailability) {
    if (snapshot.availability === availability) return
    snapshot = {
      availability,
      dismissed: snapshot.dismissed,
    }
    subscribers.forEach((listener) => listener())
  }

  function subscribe(listener: () => void) {
    subscribers.add(listener)
    return () => subscribers.delete(listener)
  }

  return {
    getSnapshot: () => snapshot,
    subscribe,
    start() {
      if (updateServiceWorker) return
      updateServiceWorker = registerWorker({
        immediate: true,
        onNeedRefresh() {
          publish('available')
        },
        onRegisteredSW(_serviceWorkerUrl, registration) {
          if (!registration) {
            publish('unavailable')
            return
          }
          void checkForPwaUpdate(registration).then(publish)
        },
        onRegisterError() {
          publish('unavailable')
        },
      })
    },
    dismiss() {
      if (snapshot.availability !== 'available' || snapshot.dismissed) return
      snapshot = { ...snapshot, dismissed: true }
      subscribers.forEach((listener) => listener())
    },
    async reload() {
      if (!updateServiceWorker) return
      try {
        await updateServiceWorker(true)
      } catch {
        publish('unavailable')
      }
    },
  }
}
