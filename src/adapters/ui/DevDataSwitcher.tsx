const OPTIONS = [
  { value: 'live', label: 'Live', title: 'Your saved data' },
  { value: 'demo', label: 'Demo', title: 'Demo data' },
  { value: 'worst', label: 'Worst', title: 'Worst case' },
  { value: 'empty', label: 'Empty', title: 'No exercises' },
  { value: 'one', label: 'One', title: 'One exercise and entry' },
  { value: '1000', label: '1k', title: '1,000 exercises' },
] as const

export function DevDataSwitcher() {
  const selected = new URLSearchParams(window.location.search).get('data') ?? 'live'

  const choose = (value: (typeof OPTIONS)[number]['value']) => {
    if (value === selected) return
    const url = new URL(window.location.href)
    if (value === 'live') url.searchParams.delete('data')
    else url.searchParams.set('data', value)
    // Scenario databases use different ids, so always start from Home after switching.
    url.hash = '#/'
    window.location.assign(url)
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center border-t border-separator bg-bg px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+8px)]">
      <div role="group" aria-label="Demo data / Worst case" className="flex max-w-full items-center rounded-full border border-separator bg-surface-raised p-1 shadow-lg shadow-shadow/20">
        {OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            title={option.title}
            aria-label={option.title}
            aria-pressed={selected === option.value}
            onClick={() => choose(option.value)}
            className={`min-h-11 rounded-full px-2 text-footnote whitespace-nowrap ${selected === option.value ? 'bg-surface text-label shadow-sm' : 'text-label-secondary'}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
