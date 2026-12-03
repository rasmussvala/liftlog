import { describe, expect, it, vi } from 'vitest'
import { checkForPwaUpdate, createPwaUpdateStore, type RegisterPwaWorker } from './pwaUpdate'

describe('checkForPwaUpdate', () => {
  it('reports an already waiting worker as available without checking again', async () => {
    const update = vi.fn(async () => {})
    const registration = {
      waiting: {},
      installing: null,
      update,
    } as unknown as ServiceWorkerRegistration

    await expect(checkForPwaUpdate(registration)).resolves.toBe('available')
    expect(update).not.toHaveBeenCalled()
  })

  it('reports current only after the update check succeeds with no waiting worker', async () => {
    const registration = {
      waiting: null,
      installing: null,
      update: vi.fn(async () => {}),
    } as unknown as ServiceWorkerRegistration

    await expect(checkForPwaUpdate(registration)).resolves.toBe('current')
  })

  it('reports unavailable when the update check fails', async () => {
    const registration = {
      waiting: null,
      installing: null,
      update: vi.fn(async () => {
        throw new Error('offline')
      }),
    } as unknown as ServiceWorkerRegistration

    await expect(checkForPwaUpdate(registration)).resolves.toBe('unavailable')
  })

  it('reports available when the check installs a waiting worker', async () => {
    let waiting: ServiceWorker | null = null
    const registration = {
      get waiting() { return waiting },
      installing: null,
      update: vi.fn(async () => {
        waiting = {} as ServiceWorker
      }),
    } as unknown as ServiceWorkerRegistration

    await expect(checkForPwaUpdate(registration)).resolves.toBe('available')
  })
})

describe('PWA update session state', () => {
  it('keeps an update available in Settings after Later hides the banner for this session', () => {
    let options: Parameters<RegisterPwaWorker>[0] | undefined
    const register: RegisterPwaWorker = (nextOptions) => {
      options = nextOptions
      return async () => {}
    }
    const update = createPwaUpdateStore(register)

    update.start()
    options?.onNeedRefresh?.()
    expect(update.getSnapshot()).toEqual({ availability: 'available', dismissed: false })

    update.dismiss()
    expect(update.getSnapshot()).toEqual({ availability: 'available', dismissed: true })

    options?.onRegisterError?.(new Error('transient'))
    options?.onNeedRefresh?.()
    expect(update.getSnapshot()).toEqual({ availability: 'available', dismissed: true })
  })

  it('shows a still-waiting update in a new app session', () => {
    let options: Parameters<RegisterPwaWorker>[0] | undefined
    const register: RegisterPwaWorker = (nextOptions) => {
      options = nextOptions
      return async () => {}
    }
    const update = createPwaUpdateStore(register)

    update.start()
    options?.onNeedRefresh?.()

    expect(update.getSnapshot()).toEqual({ availability: 'available', dismissed: false })
  })

  it('asks the service worker to activate and reloads when the user chooses Reload', async () => {
    const updateServiceWorker = vi.fn(async () => {})
    const register: RegisterPwaWorker = () => updateServiceWorker
    const update = createPwaUpdateStore(register)
    update.start()

    await update.reload()

    expect(updateServiceWorker).toHaveBeenCalledWith(true)
  })
})
