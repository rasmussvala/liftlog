import { Plus } from 'lucide-react'
import type { CSSProperties } from 'react'

// The round + on a filled tint button: Add exercise on Home, Log entry in the exercise screen's bottom bar.
export function RoundPlus({
  label,
  onClick,
  className = '',
  style,
}: {
  label: string
  onClick: () => void
  // Where it sits: positioning only, the look is fixed.
  className?: string
  style?: CSSProperties
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      style={style}
      className={`grid size-14 place-items-center rounded-full bg-tint text-on-tint shadow-lg transition-transform duration-150 ease-out motion-safe:active:scale-[0.94] ${className}`}
    >
      <Plus size={28} strokeWidth={2.25} aria-hidden />
    </button>
  )
}

// The round + fixed bottom-right, over the screen's content (Add exercise on Home). Lists under it need bottom room (`pb-32` or `mb-20`).
export function FloatingPlus({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <RoundPlus
      label={label}
      onClick={onClick}
      style={{ right: 'max(calc(env(safe-area-inset-right) + 1.25rem), calc((100vw - 800px) / 2 + 1.25rem))' }}
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+20px)] z-10"
    />
  )
}
