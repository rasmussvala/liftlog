import { goalPercent, type GoalView } from '../../domain/goal'
import { formatEstimate } from './format'

// The Goals tab's progress meter: current Estimated 1RM as a share of the goal weight.
// Rounded down, so it shows 100% only once the goal is reached. The fill is chart data, in the chart line's tint, on
// a separator track. The fill slides on the compositor (translate, not
// width), so a changed goal eases to its new share from wherever it is.
export function GoalProgress({ view }: { view: GoalView }) {
  const { share, reached, kgToGo } = view
  const percent = goalPercent(share)
  const toGo = `${formatEstimate(kgToGo)} kg to go`
  return (
    <div className="mb-5">
      <div
        role="progressbar"
        aria-label="Progress toward your goal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={reached ? 'Goal reached' : `${percent}%, ${toGo}`}
        className="h-2 overflow-hidden rounded-full bg-separator"
      >
        <div
          style={{ transform: `translateX(${(share - 1) * 100}%)` }}
          className="h-full rounded-full bg-tint motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-drawer"
        />
      </div>
      <div aria-hidden className="mt-2 flex items-baseline justify-between gap-4">
        <p>
          <span className="text-headline">{reached ? 'Goal reached' : `${percent}%`}</span>
          {!reached && <span className="text-subhead text-label-secondary"> of the way</span>}
        </p>
        {!reached && <p className="text-subhead text-label-secondary">{toGo}</p>}
      </div>
    </div>
  )
}
