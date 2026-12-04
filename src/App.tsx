import { useState, useSyncExternalStore } from 'react'
import type { LogbookStore } from './application/logbookStore'
import type { ReturnTypeOfPwaUpdateStore } from './adapters/pwa/pwaUpdate'
import { ExerciseScreen } from './adapters/ui/screens/ExerciseScreen'
import { HomeScreen } from './adapters/ui/screens/HomeScreen'
import { SettingsScreen } from './adapters/ui/screens/SettingsScreen'
import { PwaUpdateBanner } from './adapters/ui/PwaUpdateBanner'
import { useRoute } from './adapters/ui/router'
import { rememberedWeightStep, rememberWeightStep } from './adapters/ui/weightStepPreference'
import type { WeightStepKg } from './domain/weightStep'
import { DevDataSwitcher } from './adapters/ui/DevDataSwitcher'

function App({ store, pwaUpdateStore }: { store: LogbookStore; pwaUpdateStore: ReturnTypeOfPwaUpdateStore }) {
  const route = useRoute()
  const update = useSyncExternalStore(pwaUpdateStore.subscribe, pwaUpdateStore.getSnapshot, pwaUpdateStore.getSnapshot)
  const [weightStepKg, setWeightStepKg] = useState(rememberedWeightStep)

  function changeWeightStep(step: WeightStepKg) {
    setWeightStepKg(step)
    rememberWeightStep(step)
  }

  // Slide a screen in only when it opens from Home, not when the app starts on it (a reload).
  const [previous, setPrevious] = useState(route.name)
  const [slideIn, setSlideIn] = useState(false)
  if (route.name !== previous) {
    setPrevious(route.name)
    setSlideIn(previous === 'home')
  }

  return (
    <>
      {update.availability === 'available' && !update.dismissed && (
        <PwaUpdateBanner onReload={() => void pwaUpdateStore.reload()} onLater={pwaUpdateStore.dismiss} />
      )}
      {/* Home stays mounted under other screens, so it keeps its scroll position. */}
      <div
        inert={route.name !== 'home'}
        style={update.availability === 'available' && !update.dismissed
          ? { paddingTop: 'calc(var(--pwa-update-banner-height) - env(safe-area-inset-top))' }
          : undefined}
      >
        <HomeScreen store={store} />
      </div>
      {route.name === 'exercise' && (
        <ExerciseScreen key={route.id} store={store} id={route.id} slideIn={slideIn} weightStepKg={weightStepKg} />
      )}
      {route.name === 'settings' && (
        <SettingsScreen
          store={store}
          slideIn={slideIn}
          weightStepKg={weightStepKg}
          onWeightStepChange={changeWeightStep}
          updateAvailability={update.availability}
          onReloadUpdate={() => void pwaUpdateStore.reload()}
        />
      )}
      {import.meta.env.DEV && <DevDataSwitcher />}
    </>
  )
}

export default App
