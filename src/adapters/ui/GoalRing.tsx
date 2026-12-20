import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { goalPercent, type GoalProgress } from '../../domain/goal'

// 44px, as size-11: the ring fills its slot on a Home row.
const SIZE = 44
const STROKE = 4
const RADIUS = (SIZE - STROKE) / 2
// The check appears as the fill's 500ms draw nears its end.
const CHECK_AFTER_MS = 400

// Home's goal ring: the same progress as the Goals tab's meter, as a ring around its percentage, without the % sign:
// the ring already says it's a share. A reached Goal closes the ring around a check. The fill is chart data, in tint,
// on a separator track. It draws in from empty when it first appears, `delay` ms late so a list of rings staggers,
// then eases from wherever it is to any new share.
export function GoalRing({ progress, delay = 0 }: { progress: GoalProgress; delay?: number }) {
  const { share, reached } = progress
  const percent = goalPercent(share)
  const [drawn, setDrawn] = useState(false)
  // The stagger is for the first draw only: a later change moves at once.
  const [staggered, setStaggered] = useState(true)
  const wait = (ms: number) => (staggered ? `${delay + ms}ms` : undefined)

  useEffect(() => {
    // Two frames, so the empty ring is painted before the fill transitions in.
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setDrawn(true))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [])

  return (
    <div className="relative size-11 shrink-0">
      <span className="sr-only">{reached ? 'Goal reached' : `${percent}% of goal`}</span>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-11 -rotate-90" aria-hidden>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-separator" />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100 100"
          style={{ strokeDashoffset: 100 - (drawn ? share * 100 : 0), transitionDelay: wait(0) }}
          onTransitionEnd={() => setStaggered(false)}
          // Fades in as it draws: an empty dash with round caps would otherwise paint a dot at the top.
          className={`stroke-tint motion-safe:transition-[stroke-dashoffset,opacity] motion-safe:duration-500 motion-safe:ease-drawer ${drawn ? '' : 'opacity-0'}`}
        />
      </svg>
      {reached ? (
        <Check
          size={20}
          strokeWidth={2.25}
          aria-hidden
          style={{ transitionDelay: wait(CHECK_AFTER_MS) }}
          className={`absolute inset-0 m-auto text-tint motion-safe:transition-[opacity,scale] motion-safe:duration-200 motion-safe:ease-out ${drawn ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}
        />
      ) : (
        <span aria-hidden className="absolute inset-0 grid place-items-center text-headline tabular-nums">
          {percent}
        </span>
      )}
    </div>
  )
}
