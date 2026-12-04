import { Plus } from 'lucide-react'

// The round + action floats over Home or sits in the exercise screen's reserved footer.
export function FloatingPlus({ label, onClick, docked = false }: { label: string; onClick: () => void; docked?: boolean }) {
  const reviewData = import.meta.env.DEV && new URLSearchParams(window.location.search).has('data')
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={`${docked ? '' : `fixed right-5 ${reviewData ? 'bottom-[calc(env(safe-area-inset-bottom)+72px)]' : 'bottom-[calc(env(safe-area-inset-bottom)+20px)]'} z-10`} grid size-14 place-items-center rounded-full bg-tint text-on-tint shadow-lg transition-transform duration-150 ease-out motion-safe:active:scale-[0.97]`}
    >
      <Plus size={28} strokeWidth={2.25} aria-hidden />
    </button>
  )
}
