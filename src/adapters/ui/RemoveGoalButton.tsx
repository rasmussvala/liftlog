import { press } from './press'

// Remove goal, on the Goals tab and in goal settings. It asks first with the browser's own confirm(), which on iPhone
// is a real iOS alert, and calls onRemove only once the user agrees.
export function RemoveGoalButton({ onRemove }: { onRemove: () => void }) {
  const click = () => {
    if (window.confirm('Remove this goal? You can set a new goal later.')) onRemove()
  }
  return (
    <button onClick={click} className={`mt-8 min-h-14 w-full rounded-card bg-surface text-body text-destructive ${press}`}>
      Remove goal
    </button>
  )
}
