import { useLayoutEffect, useRef } from 'react'

export function PwaUpdateBanner({ onReload, onLater }: { onReload: () => void; onLater: () => void }) {
  const banner = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const element = banner.current
    if (!element) return

    const root = document.documentElement
    const updateHeight = () => root.style.setProperty('--pwa-update-banner-height', `${element.offsetHeight}px`)
    updateHeight()
    const observer = new ResizeObserver(updateHeight)
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--pwa-update-banner-height')
    }
  }, [])

  return (
    <aside ref={banner} role="status" aria-live="polite" aria-label="App update" className="fixed inset-x-0 top-0 z-40 border-b border-separator bg-surface px-5 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex min-h-14 max-w-xl items-center gap-3">
        <p className="flex-1 text-body">Update available</p>
        <button onClick={onLater} className="min-h-11 px-2 text-body text-label-secondary active:opacity-70">
          Later
        </button>
        <button onClick={onReload} className="min-h-11 rounded-control bg-tint px-4 text-body text-on-tint active:opacity-80">
          Reload
        </button>
      </div>
    </aside>
  )
}
