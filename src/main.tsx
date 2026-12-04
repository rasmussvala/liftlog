import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { createDexieLogbookStore } from './adapters/dexie/dexieLogbookStore'
import { putHomeUnderScreen } from './adapters/ui/router'
import { createPwaUpdateStore } from './adapters/pwa/pwaUpdate'
import type { DevDataScenario } from './adapters/ui/devData'

// Composition root: create the store and hand it to the UI.
const pwaUpdateStore = createPwaUpdateStore()
if (import.meta.env.PROD && __PWA_ENABLED__) pwaUpdateStore.start()
putHomeUnderScreen()

// Ask the browser to keep the logbook, so the phone is less likely to clear it (ADR 0002).
// The answer doesn't change anything here, and older browsers don't have it.
navigator.storage?.persist?.().catch(() => {})

function render(store: ReturnType<typeof createDexieLogbookStore>) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App store={store} pwaUpdateStore={pwaUpdateStore} />
    </StrictMode>,
  )
}

function isDevDataScenario(value: string | null): value is DevDataScenario {
  return value === 'demo' || value === 'worst' || value === 'empty' || value === 'one' || value === '1000'
}

async function start() {
  const scenario = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('data') : null
  if (isDevDataScenario(scenario)) {
    const store = createDexieLogbookStore(`liftlog-review-${scenario}`)
    const { makeDevData } = await import('./adapters/ui/devData')
    await store.replaceAll(makeDevData(scenario))
    render(store)
    return
  }
  render(createDexieLogbookStore(__DATA_NAMESPACE__))
}

void start()
