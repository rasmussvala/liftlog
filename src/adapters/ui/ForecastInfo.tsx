import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { press } from './press'

// Each source sits beside the claim it backs, as a row in a grouped list like Settings.
// docs/research/strength-gain-rates.md has the reasoning behind each.
const SOURCES = [
  { claim: 'Pace by training level', source: 'Latella 2024', href: 'https://doi.org/10.1007/s40279-023-01962-6' },
  { claim: 'How gains slow', source: 'Steele 2023', href: 'https://doi.org/10.1080/02701367.2022.2070592' },
  { claim: 'How lifters vary', source: 'Ahtiainen 2016', href: 'https://europepmc.org/article/MED/26767377' },
]

// A button that opens "How the forecast works". Goal settings use it as a link; the goal chart's info button can
// use it too. The look is the caller's: pass the button's classes and content.
export function ForecastInfoButton({
  className,
  label,
  children,
}: {
  className: string
  // An accessible name, for a button with only an icon.
  label?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" aria-label={label} onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && <ForecastInfoSheet onClose={() => setOpen(false)} />}
    </>
  )
}

// A bottom sheet over everything, cover pages included: the Forecast's reasoning and its sources.
// Tapping outside it, Escape or Got it closes it.
function ForecastInfoSheet({ onClose }: { onClose: () => void }) {
  const sheet = useRef<HTMLElement>(null)
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    sheet.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      opener?.focus()
    }
  }, [onClose])

  return createPortal(
    <div className="forecast-scrim" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <section
        ref={sheet}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="forecast-info-title"
        className="forecast-sheet outline-none"
      >
        <h2 id="forecast-info-title" className="pt-3 text-title">
          How the forecast works
        </h2>
        <div className="mt-3 flex flex-col gap-3 text-subhead">
          <p>It uses the typical gain for your training level, or your trend over the last 12 weeks.</p>
          <p>Gains slow over time, so the plan curves and flattens.</p>
          <p>The shaded range is half to one and a half times your planned gain: about how much lifters vary.</p>
          <p>
            Your estimated 1RM comes from your entries with the Epley formula:{' '}
            <span className="whitespace-nowrap">weight × (1 + reps ÷ 30)</span>.
          </p>
        </div>
        <h3 className="mt-6 px-1 text-headline">Sources</h3>
        <ul className="mt-2 overflow-hidden rounded-card bg-surface">
          {SOURCES.map(({ claim, source, href }, index) => (
            <li key={source}>
              {index > 0 && <div className="ml-5 border-t border-separator" />}
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-12 items-center justify-between gap-3 px-5 active:bg-surface-raised"
              >
                <span className="text-body">{claim}</span>
                <span className="flex shrink-0 items-center gap-1 text-subhead text-label-secondary">
                  {source}
                  <ArrowUpRight size={24} strokeWidth={1.75} aria-hidden />
                </span>
              </a>
            </li>
          ))}
        </ul>
        <button onClick={onClose} className={`mt-6 min-h-12 w-full rounded-full bg-tint text-headline text-on-tint ${press}`}>
          Got it
        </button>
      </section>
    </div>,
    document.body,
  )
}
