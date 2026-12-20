import { useLiveQuery } from 'dexie-react-hooks'
import { Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import { deleteExercise, moveExercise } from '../../../application/exercises'
import { homeOverview, type HomeItem } from '../../../application/homeOverview'
import type { LogbookStore } from '../../../application/logbookStore'
import type { Day } from '../../../domain/entry'
import { FloatingPlus } from '../FloatingPlus'
import { dayLabel, formatChange, formatEstimate, formatWeight, localToday } from '../format'
import { GoalRing } from '../GoalRing'
import { rememberedHomeSortOrder, rememberHomeSortOrder, type HomeSortOrder } from '../homeSortPreference'
import { Kg } from '../Kg'
import { openScreen } from '../router'
import { SwipeRow } from '../SwipeRow'
import { useReorder } from '../useReorder'
import { ExercisePage } from './ExercisePage'
import { HomeSortControl } from './HomeSortControl'

// The user's exercises, each with its latest entry, current estimated 1RM and change.
export function HomeScreen({ store }: { store: LogbookStore }) {
  const items = useLiveQuery(() => homeOverview(store), [store])
  const today = localToday()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<HomeItem>()
  const [retiring, setRetiring] = useState<HomeItem>()
  const [collapsingId, setCollapsingId] = useState<number>()
  const [sortOrder, setSortOrder] = useState<HomeSortOrder>(() => rememberedHomeSortOrder() ?? 'manual')
  const pickSortOrder = (next: HomeSortOrder) => {
    rememberHomeSortOrder(next)
    setSortOrder(next)
  }
  // The exercise just added: its row scrolls into view and lights up briefly.
  const [flash, setFlash] = useState<number>()
  const reorder = useReorder(
    items?.map((item) => item.exercise.id) ?? [],
    (id, toIndex) => {
      void moveExercise(store, id, toIndex).catch((error: unknown) => {
        console.error('Reordering exercises failed', error)
      })
    },
  )

  const visibleItems = items?.length
    ? [...items, ...(retiring && !items.some((item) => item.exercise.id === retiring.exercise.id) ? [retiring] : [])]
    : retiring
      ? [retiring]
      : items
  const customOrderedItems = visibleItems?.slice().sort((left, right) => {
    const leftIndex = reorder.order.indexOf(left.exercise.id)
    const rightIndex = reorder.order.indexOf(right.exercise.id)
    return (leftIndex < 0 ? Number.MAX_SAFE_INTEGER : leftIndex) - (rightIndex < 0 ? Number.MAX_SAFE_INTEGER : rightIndex)
  })
  const orderedItems = customOrderedItems?.slice().sort((left, right) => {
    if (sortOrder === 'manual') return 0
    // Exercises without a workout stay at the end in either direction.
    if (!left.current) return right.current ? 1 : 0
    if (!right.current) return -1
    const compared = left.current.latest.day.localeCompare(right.current.latest.day)
    return sortOrder === 'workout-asc' ? compared : -compared
  })

  // Rings sit in their own column, so every Estimated 1RM lines up. Without any Goal there's no column.
  const showRingColumn = items?.some((item) => item.goalProgress) ?? false
  // The exercises Home first opened with. Their rings stagger as they draw in; a ring that appears later (a Goal set
  // while Home is open) draws at once.
  const [firstIds, setFirstIds] = useState<ReadonlySet<number>>()
  if (items && !firstIds) setFirstIds(new Set(items.map((item) => item.exercise.id)))

  const deletePrompt = (item: HomeItem) => {
    const { name } = item.exercise
    const count = item.entryCount
    const detail = count === 0 ? '' : ` and its ${count} ${count === 1 ? 'entry' : 'entries'}`
    return window.confirm(`Delete ${name}${detail}? This can't be undone.`)
  }

  const deleteConfirmed = async (item: HomeItem) => {
    setRetiring(item)
    setCollapsingId(item.exercise.id)
    try {
      await deleteExercise(store, item.exercise.id)
    } catch (error) {
      console.error('Deleting the exercise failed', error)
      setRetiring(undefined)
      setCollapsingId(undefined)
    }
  }

  const deleteFromRow = (item: HomeItem) => {
    if (!deletePrompt(item)) return false
    void deleteConfirmed(item)
    return true
  }

  useEffect(() => {
    if (flash === undefined) return
    const timeout = setTimeout(() => setFlash(undefined), 1200)
    return () => clearTimeout(timeout)
  }, [flash])

  return (
    <main className="mx-auto w-full max-w-[800px] pt-12 pb-32">
      <div className="flex items-center justify-between pr-3 pl-5">
        <h1 className="text-large-title">Lifts</h1>
        <div className="flex items-center gap-1">
          <HomeSortControl value={sortOrder} onChange={pickSortOrder} />
          <button
            aria-label="Settings"
            onClick={() => openScreen({ name: 'settings' })}
            className="grid size-11 place-items-center rounded-full text-tint transition-opacity duration-150 ease-out active:opacity-50 active:duration-0"
          >
            <Settings size={26} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </div>
      <p className="mt-1 px-5 text-subhead text-label-secondary">Estimated 1RM</p>

      {orderedItems?.length === 0 ? (
        <div className="mt-24 px-10 text-center">
          <p className="text-title">No exercises</p>
          <p className="mt-2 text-subhead text-label-secondary">Tap + to add one.</p>
        </div>
      ) : (
        <ul className="mt-4">
          {orderedItems?.map((item, index) => (
            <ExerciseRow
              key={item.exercise.id}
              item={item}
              today={today}
              showRingColumn={showRingColumn}
              ringDelay={firstIds?.has(item.exercise.id) ? index * 50 : 0}
              lit={item.exercise.id === flash}
              collapsing={item.exercise.id === collapsingId}
              reorder={reorder}
              reorderEnabled={sortOrder === 'manual'}
              onTap={() => openScreen({ name: 'exercise', id: item.exercise.id })}
              onEdit={() => setEditing(item)}
              onDelete={() => deleteFromRow(item)}
              onCollapsed={() => {
                setRetiring(undefined)
                setCollapsingId(undefined)
              }}
            />
          ))}
        </ul>
      )}

      <FloatingPlus label="Add exercise" onClick={() => setAdding(true)} />

      {(adding || editing) && (
        <ExercisePage
          store={store}
          exercise={editing?.exercise}
          names={(items ?? [])
            .filter((item) => item.exercise.id !== editing?.exercise.id)
            .map((item) => item.exercise.name)}
          confirmDelete={editing ? () => deletePrompt(editing) : undefined}
          onDeleted={(id) => {
            const deleted = items?.find((item) => item.exercise.id === id) ?? editing
            if (deleted) {
              setRetiring(deleted)
              setCollapsingId(id)
            }
          }}
          onClosed={(addedId) => {
            setAdding(false)
            setEditing(undefined)
            setFlash(addedId)
          }}
        />
      )}
    </main>
  )
}

function ExerciseRow({
  item,
  today,
  showRingColumn,
  ringDelay,
  lit,
  collapsing,
  reorderEnabled,
  onTap,
  onEdit,
  onDelete,
  onCollapsed,
  reorder,
}: {
  item: HomeItem
  today: Day
  showRingColumn: boolean
  // How late the row's goal ring starts drawing in, ms.
  ringDelay: number
  lit: boolean
  collapsing: boolean
  reorderEnabled: boolean
  onTap: () => void
  onEdit: () => void
  onDelete: () => boolean
  onCollapsed: () => void
  reorder: ReturnType<typeof useReorder>
}) {
  const { exercise, current, goalProgress } = item
  const change = current?.change === undefined ? undefined : formatChange(current.change)

  return (
    <SwipeRow
      label={exercise.name}
      onTap={onTap}
      onEdit={onEdit}
      onDelete={onDelete}
      onCollapsed={onCollapsed}
      collapsing={collapsing}
      flash={lit}
      reorderId={exercise.id}
      isReordering={reorder.draggingId === exercise.id}
      registerReorderRow={reorder.registerRow}
      onReorderPointerDown={reorderEnabled ? reorder.pointerDown : () => {}}
      onReorderPointerMove={reorderEnabled ? reorder.pointerMove : () => false}
      onReorderPointerUp={reorderEnabled ? reorder.pointerUp : () => false}
      onReorderCancel={reorder.cancelPointer}
      onReorderContextMenu={reorderEnabled ? reorder.onContextMenu : () => {}}
    >
      <div className="flex w-full items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="truncate text-headline">{exercise.name}</div>
          <div className="truncate text-footnote text-label-secondary tabular-nums">
            {current ? (
              <>
                {formatWeight(current.latest.weightKg)} kg × {current.latest.reps},{' '}
                <span className={current.latest.day === today ? 'text-tint' : undefined}>
                  {dayLabel(current.latest.day, today)}
                </span>
              </>
            ) : (
              'No entries'
            )}
          </div>
        </div>
        {current && (
          <div className="text-right tabular-nums">
            <div className="text-title">
              {formatEstimate(current.estimated1RM)}
              <Kg />
            </div>
            {change && (
              <div className={`text-footnote ${change.rising ? 'text-tint' : 'text-label-secondary'}`}>{change.text}</div>
            )}
          </div>
        )}
        {current &&
          showRingColumn &&
          (goalProgress ? <GoalRing progress={goalProgress} delay={ringDelay} /> : <div className="size-11 shrink-0" />)}
      </div>
    </SwipeRow>
  )
}
