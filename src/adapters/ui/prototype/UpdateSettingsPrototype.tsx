import { ArrowDownToLine, Check } from 'lucide-react'

type UpdateStatus = 'current' | 'available'

export function UpdateSettingsPrototypeRow({ status, onChange }: { status: UpdateStatus; onChange: (status: UpdateStatus) => void }) {
  if (status === 'available') {
    return (
      <div className="flex min-h-14 items-center gap-3 px-5 py-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-raised text-label-secondary">
          <ArrowDownToLine size={20} strokeWidth={1.9} aria-hidden />
        </span>
        <p className="min-w-0 flex-1 text-body">Update available</p>
        <button
          onClick={() => onChange('current')}
          className="min-h-11 shrink-0 rounded-control px-3 text-headline text-tint transition-opacity active:opacity-60"
        >
          Reload
        </button>
      </div>
    )
  }

  return (
    <div className="flex min-h-14 items-center gap-3 px-5 py-2">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-raised text-label-secondary">
        <Check size={20} strokeWidth={2.25} aria-hidden />
      </span>
      <p className="min-w-0 flex-1 text-body">You’re up to date</p>
    </div>
  )
}

export function UpdateSettingsPrototypeControls({ status, onChange }: { status: UpdateStatus; onChange: (status: UpdateStatus) => void }) {
  return (
    <section className="mt-6 px-5" aria-label="Prototype controls">
      <div className="mx-auto max-w-sm rounded-card border border-separator bg-surface p-3">
        <p className="px-2 pb-2 text-subhead text-label-secondary">Settings update prototype</p>
        <div role="group" aria-label="Update status" className="grid grid-cols-2 gap-1 rounded-control bg-surface-raised p-1">
          <button
            aria-pressed={status === 'current'}
            onClick={() => onChange('current')}
            className={`min-h-11 rounded-control px-2 text-subhead transition-colors ${status === 'current' ? 'bg-tint text-on-tint' : 'text-label-secondary active:bg-surface'}`}
          >
            Up to date
          </button>
          <button
            aria-pressed={status === 'available'}
            onClick={() => onChange('available')}
            className={`min-h-11 rounded-control px-2 text-subhead transition-colors ${status === 'available' ? 'bg-tint text-on-tint' : 'text-label-secondary active:bg-surface'}`}
          >
            Update available
          </button>
        </div>
      </div>
    </section>
  )
}
