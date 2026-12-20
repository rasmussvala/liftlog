import { ChartNoAxesColumn, Dumbbell, Target } from 'lucide-react'
import type { ReactNode } from 'react'
import { RoundPlus } from './FloatingPlus'

export type ExerciseTab = (typeof TABS)[number]['id']
const TABS = [
  { id: 'progress', label: 'Progress', icon: ChartNoAxesColumn },
  { id: 'targets', label: 'Targets', icon: Target },
  { id: 'goals', label: 'Goals', icon: Dumbbell },
] as const

const tabId = (tab: ExerciseTab) => `exercise-tab-${tab}`
const PANEL_ID = 'exercise-tab-panel'

// The exercise screen's tabs: the selected tab's content, then a bottom bar fixed over it. The bar holds the tabs in a
// translucent pill and Log entry as its own round + beside them, so there's one row of bottom controls.
// The bar's styles live in index.css (.exercise-tabbar), since the pill's blur and fade need plain CSS.
export function ExerciseTabs({
  selected,
  onSelect,
  onLog,
  children,
}: {
  selected: ExerciseTab
  onSelect: (tab: ExerciseTab) => void
  onLog: () => void
  // The selected tab's content.
  children: ReactNode
}) {
  return (
    <>
      {/* Room at the end so the last item scrolls clear of the bar. */}
      <div id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(selected)} className="pb-28">
        {children}
      </div>
      <div className="exercise-tabbar">
        <div role="tablist" aria-label="Exercise sections" className="exercise-tabs">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              id={tabId(id)}
              role="tab"
              aria-selected={selected === id}
              aria-controls={selected === id ? PANEL_ID : undefined}
              onClick={() => onSelect(id)}
              className={`exercise-tab ${selected === id ? 'selected' : ''}`}
            >
              <Icon size={24} strokeWidth={1.75} aria-hidden />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <RoundPlus label="Log entry" onClick={onLog} className="shrink-0" />
      </div>
    </>
  )
}
