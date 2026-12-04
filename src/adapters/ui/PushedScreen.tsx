import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { goHome } from './router'

// A screen on top of Home: "‹ Lifts" back button, a large title, then the content.
// Covers Home and scrolls on its own, so Home keeps its scroll position underneath.
export function PushedScreen({
  title,
  slideIn,
  children,
  footer,
}: {
  title: string
  slideIn: boolean
  children: ReactNode
  footer?: ReactNode
}) {
  const reviewData = import.meta.env.DEV && new URLSearchParams(window.location.search).has('data')
  return (
    <div
      style={{ top: 'var(--pwa-update-banner-height, env(safe-area-inset-top))' }}
      className={`fixed right-0 bottom-0 left-0 z-20 overscroll-contain bg-bg pt-0 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] ${footer ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'} ${slideIn ? 'motion-safe:animate-screen-in motion-reduce:animate-fade-in' : ''}`}
    >
      {footer && <PushedScreenHeader title={title} />}
      <main className={footer ? 'min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6' : 'pt-2 pb-12'}>
        {!footer && <PushedScreenHeader title={title} />}
        {children}
      </main>
      {footer && (
        <footer className={`z-10 flex shrink-0 justify-end border-t border-separator bg-bg px-5 py-3 ${reviewData ? 'mb-[72px]' : ''}`}>
          {footer}
        </footer>
      )}
    </div>
  )
}

function PushedScreenHeader({ title }: { title: string }) {
  return (
    <header className="shrink-0 bg-bg pt-2">
      <button
        onClick={goHome}
        className="flex min-h-11 items-center pr-4 pl-2 text-body text-tint transition-opacity duration-150 ease-out active:opacity-50 active:duration-0"
      >
        <ChevronLeft size={28} strokeWidth={1.75} aria-hidden />
        Lifts
      </button>
      {/* A non-breaking space keeps the title's height while it loads. */}
      <h1 className="mt-1 break-words px-5 text-large-title">{title || ' '}</h1>
    </header>
  )
}
