import { Drawer } from '@base-ui/react/drawer'
import { ArrowDown, ArrowDownUp, ArrowUp, Check, GripVertical } from 'lucide-react'

export type HomeSortOrder = 'manual' | 'workout-asc' | 'workout-desc'

const sortOptions = [
  { value: 'manual', label: 'Manual', icon: GripVertical },
  { value: 'workout-asc', label: 'Date ascending', icon: ArrowUp },
  { value: 'workout-desc', label: 'Date descending', icon: ArrowDown },
] satisfies { value: HomeSortOrder; label: string; icon: typeof GripVertical }[]

export function HomeSortControl({ value, onChange }: { value: HomeSortOrder; onChange: (value: HomeSortOrder) => void }) {
  return (
    <Drawer.Root swipeDirection="down">
      <Drawer.Trigger aria-label="Sort exercises" className="grid size-11 place-items-center rounded-full text-tint transition-opacity duration-150 ease-out active:opacity-50 active:duration-0">
        <ArrowDownUp size={24} strokeWidth={1.75} aria-hidden />
      </Drawer.Trigger>

      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-20 bg-shadow/35 transition-opacity duration-200 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
        <Drawer.Viewport className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center">
          <Drawer.Popup className="pointer-events-auto mx-auto max-h-[90dvh] w-full max-w-[800px] overflow-y-auto rounded-t-card bg-surface px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+6rem)] shadow-2xl shadow-shadow/40 [transform:translateY(var(--drawer-swipe-movement-y,0px))] motion-safe:transition-transform motion-safe:ease-drawer motion-safe:duration-[400ms] motion-reduce:transition-opacity motion-reduce:duration-200 data-[swiping]:duration-0 data-[starting-style]:motion-safe:translate-y-full data-[ending-style]:motion-safe:translate-y-full motion-reduce:data-[starting-style]:opacity-0 motion-reduce:data-[ending-style]:opacity-0">
            <div aria-hidden className="mx-auto mb-4 h-1 w-10 rounded-full bg-separator" />
            <Drawer.Content>
              <div className="mb-4">
                <Drawer.Title className="text-title">Sort lifts</Drawer.Title>
              </div>
              <div role="radiogroup" aria-label="Sort order" className="overflow-hidden rounded-card bg-surface">
                {sortOptions.map((option, index) => {
                  const Icon = option.icon
                  return (
                    <div key={option.value}>
                      <label className="flex min-h-14 items-center justify-between gap-3 px-4 text-left active:bg-surface-raised">
                        <input
                          type="radio"
                          name="home-sort-order"
                          value={option.value}
                          checked={value === option.value}
                          onChange={() => onChange(option.value)}
                          className="peer sr-only"
                        />
                        <span className="grid size-6 shrink-0 place-items-center text-label-secondary">
                          <Icon size={24} strokeWidth={1.75} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1 text-body">{option.label}</span>
                        <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-full border border-label-secondary text-transparent peer-checked:border-tint peer-checked:bg-tint peer-checked:text-on-tint peer-focus-visible:ring-2 peer-focus-visible:ring-tint">
                          <Check size={12} strokeWidth={2.25} />
                        </span>
                      </label>
                      {index < sortOptions.length - 1 && <div className="border-t border-separator" />}
                    </div>
                  )
                })}
              </div>
              <Drawer.Close className="mt-5 min-h-12 w-full rounded-control bg-tint text-headline text-on-tint active:opacity-75">Done</Drawer.Close>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
