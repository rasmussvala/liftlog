import { Check, Download, RotateCcw, Share } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { exportBackup, importBackup } from '../../../application/backup'
import type { LogbookStore } from '../../../application/logbookStore'
import { backupFileName, parseBackup, serializeBackup, type BackupProblem } from '../../../domain/backup'
import { MAX_REPS, MIN_REPS, WEIGHT_LIMIT_KG } from '../../../domain/entry'
import { MAX_EXERCISE_NAME } from '../../../domain/exercise'
import { DEFAULT_WEIGHT_STEP_KG, WEIGHT_STEPS_KG, type WeightStepKg } from '../../../domain/weightStep'
import { shareOrDownload } from '../backupFile'
import { agoLabel, countLabel, dateLabel, localToday } from '../format'
import { lastBackupAt, rememberBackup } from '../lastBackup'
import { PushedScreen } from '../PushedScreen'
import type { PwaUpdateAvailability } from '../../pwa/pwaUpdate'
import { UpdateSettingsPrototypeControls, UpdateSettingsPrototypeRow } from '../prototype/UpdateSettingsPrototype'

// Grouped lists, like the phone's own Settings: a Backup card, then About.
export function SettingsScreen({
  store,
  slideIn,
  weightStepKg,
  onWeightStepChange,
  updateAvailability,
  onReloadUpdate,
}: {
  store: LogbookStore
  slideIn: boolean
  weightStepKg: WeightStepKg
  onWeightStepChange: (step: WeightStepKg) => void
  updateAvailability: PwaUpdateAvailability
  onReloadUpdate: () => void
}) {
  const isUpdatePrototype = import.meta.env.DEV && new URLSearchParams(window.location.search).get('prototype') === 'settings-update'
  const [prototypeStatus, setPrototypeStatus] = useState<'current' | 'available'>(() =>
    new URLSearchParams(window.location.search).get('updateStatus') === 'available' ? 'available' : 'current',
  )

  function changePrototypeStatus(status: 'current' | 'available') {
    const url = new URL(window.location.href)
    url.searchParams.set('prototype', 'settings-update')
    url.searchParams.delete('settingsVariant')
    url.searchParams.set('updateStatus', status)
    window.history.replaceState(window.history.state, '', url)
    setPrototypeStatus(status)
  }

  return (
    <PushedScreen title="Settings" slideIn={slideIn}>
      <WeightStepSection step={weightStepKg} onChange={onWeightStepChange} />
      <BackupSection store={store} />
      <Group title="About">
        {isUpdatePrototype
          ? <UpdateSettingsPrototypeRow status={prototypeStatus} onChange={changePrototypeStatus} />
          : <UpdateRow availability={updateAvailability} onReload={onReloadUpdate} />}
        <div className="ml-5 border-t border-separator" />
        <ValueRow name="Version" value={__APP_VERSION__} />
        <div className="ml-5 border-t border-separator" />
        <ValueRow name="Build" value={__APP_COMMIT__} />
      </Group>
      {isUpdatePrototype && <UpdateSettingsPrototypeControls status={prototypeStatus} onChange={changePrototypeStatus} />}
    </PushedScreen>
  )
}

function UpdateRow({ availability, onReload }: { availability: PwaUpdateAvailability; onReload: () => void }) {
  if (availability === 'available') {
    return (
      <button onClick={onReload} className="flex min-h-14 w-full items-center justify-between gap-3 px-5 text-left text-body text-tint active:bg-surface-raised">
        <span>Update available</span>
        <span>Reload</span>
      </button>
    )
  }

  const label = availability === 'current'
    ? "You're up to date"
    : availability === 'unavailable'
      ? "Couldn't check for updates"
      : 'Checking for updates…'
  const detail = availability === 'current' ? 'Checked when LiftLog opened.' : undefined

  return (
    <div className="flex min-h-14 items-center justify-between gap-3 px-5 text-body">
      <span>{label}</span>
      {detail && <span className="text-right text-subhead text-label-secondary">{detail}</span>}
    </div>
  )
}

function WeightStepSection({ step, onChange }: { step: WeightStepKg; onChange: (step: WeightStepKg) => void }) {
  return (
    <Group
      title="Weight step"
      action={step === DEFAULT_WEIGHT_STEP_KG ? (
        <span aria-hidden className="size-11" />
      ) : (
        <button
          onClick={() => onChange(DEFAULT_WEIGHT_STEP_KG)}
          aria-label="Reset weight step to 2.5 kg"
          title="Reset to 2.5 kg"
          className="motion-safe:animate-reset-appear motion-reduce:animate-fade-in flex size-11 items-center justify-center rounded-full text-tint active:bg-surface-raised"
        >
          <RotateCcw size={24} strokeWidth={1.75} aria-hidden />
        </button>
      )}
    >
      <div role="radiogroup" aria-label="Weight step">
        {WEIGHT_STEPS_KG.map((option, index) => (
          <div key={option}>
            <label className="flex min-h-14 w-full items-center justify-between px-5 text-body active:bg-surface-raised">
              <input
                type="radio"
                name="weight-step"
                value={option}
                checked={step === option}
                onChange={() => onChange(option)}
                className="peer sr-only"
              />
              <span>{option} kg</span>
              <span aria-hidden className="peer-checked:border-tint peer-checked:bg-tint peer-checked:text-on-tint peer-focus-visible:ring-2 peer-focus-visible:ring-tint flex size-6 items-center justify-center rounded-full border border-label-secondary text-transparent">
                <Check size={16} strokeWidth={2.25} />
              </span>
            </label>
            {index < WEIGHT_STEPS_KG.length - 1 && <div className="ml-5 border-t border-separator" />}
          </div>
        ))}
      </div>
    </Group>
  )
}

function BackupSection({ store }: { store: LogbookStore }) {
  const [last, setLast] = useState(lastBackupAt)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [imported, setImported] = useState<string>()
  const fileInput = useRef<HTMLInputElement>(null)

  // Shares the Backup, or downloads it where the browser can't share files. Only a share that went
  // through, or a download that started, counts as a backup: a cancelled share leaves the date alone.
  async function onExport() {
    setExporting(true)
    try {
      const now = new Date()
      const backup = await exportBackup(store, now)
      const outcome = await shareOrDownload(serializeBackup(backup), backupFileName(localToday(now)))
      if (outcome === 'cancelled') return
      rememberBackup(now)
      setLast(now)
    } finally {
      setExporting(false)
    }
  }

  // Checks the whole picked file first. A problem shows one message and changes nothing; a valid
  // Backup asks to replace everything, and OK does it in one step. Screens update through live queries.
  async function onFilePicked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Cleared, so picking the same file again still fires a change.
    event.target.value = ''
    if (!file) return
    setImporting(true)
    try {
      const parsed = parseBackup(await file.text())
      if (parsed.problem) return window.alert(PROBLEMS[parsed.problem])
      const exercises = countLabel(parsed.exerciseCount, 'exercise')
      const entries = countLabel(parsed.entryCount, 'entry', 'entries')
      const ok = window.confirm(
        `Backup from ${dateLabel(parsed.exportedAt)}: ${exercises}, ${entries}. ` +
          `This replaces all your current exercises and entries and can't be undone.`,
      )
      if (!ok) return
      await importBackup(store, parsed.backup)
      setImported(`Imported ${exercises} and ${entries}`)
    } catch {
      window.alert("Couldn't import this Backup. Your exercises and entries haven't changed.")
    } finally {
      setImporting(false)
    }
  }

  return (
    <Group
      title="Backup"
      footer={imported ?? 'Your lifts live only on this phone. Export a Backup to keep a copy somewhere safe.'}
    >
      <button onClick={onExport} disabled={exporting} className={ROW}>
        <Share size={24} strokeWidth={1.75} className="text-tint" aria-hidden />
        <span className="flex-1 text-tint">Export backup</span>
        <span className="text-subhead text-label-secondary">
          {last ? agoLabel(localToday(last), localToday()) : 'Never'}
        </span>
      </button>
      <div className="ml-5 border-t border-separator" />
      <button onClick={() => fileInput.current?.click()} disabled={importing} className={ROW}>
        <Download size={24} strokeWidth={1.75} className="text-tint" aria-hidden />
        <span className="flex-1 text-tint">Import backup</span>
      </button>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        onChange={onFilePicked}
        className="hidden"
        tabIndex={-1}
        aria-hidden
      />
    </Group>
  )
}

const ROW =
  'flex min-h-14 w-full items-center gap-3 px-5 text-left text-body transition-colors duration-150 ease-out active:bg-surface-raised active:duration-0'

// What the user is told when a picked file can't be imported. Nothing has changed in any of them.
const PROBLEMS: Record<BackupProblem, string> = {
  'not-a-backup': "This file isn't a liftlog Backup.",
  'newer-version': 'This Backup was made by a newer version of liftlog. Update the app, then import it again.',
  'blank-name': "This Backup can't be imported: an exercise has no name.",
  'name-too-long': `This Backup can't be imported: an exercise name is longer than ${MAX_EXERCISE_NAME} characters.`,
  'duplicate-name': "This Backup can't be imported: two exercises have the same name.",
  'bad-weight': `This Backup can't be imported: an entry's weight isn't over 0 and under ${WEIGHT_LIMIT_KG} kg, with at most 2 decimals.`,
  'bad-reps': `This Backup can't be imported: an entry's reps aren't a whole number from ${MIN_REPS} to ${MAX_REPS}.`,
  'bad-day': "This Backup can't be imported: an entry's day isn't a valid date.",
  'duplicate-day': "This Backup can't be imported: an exercise has two entries on the same day.",
}

// A titled card of rows, with optional small print under it.
function Group({ title, footer, action, children }: { title: string; footer?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-6 px-5" aria-label={title}>
      <div className={`flex items-center justify-between ${action ? 'min-h-11' : ''}`}>
        <h2 className="px-1 text-headline">{title}</h2>
        {action}
      </div>
      <div className="mt-2 overflow-hidden rounded-card bg-surface">{children}</div>
      {footer && <p className="mt-2 px-1 text-footnote text-label-secondary">{footer}</p>}
    </section>
  )
}

function ValueRow({ name, value }: { name: string; value: string }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 px-5 text-body">
      {name}
      <span className="text-label-secondary">{value}</span>
    </div>
  )
}
