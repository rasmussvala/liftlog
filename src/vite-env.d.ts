/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_VERSION__: string
declare const __APP_COMMIT__: string
declare const __PWA_ENABLED__: boolean
// 'liftlog', or 'liftlog-preview' in a PR preview, so a preview never touches the real logbook.
declare const __DATA_NAMESPACE__: string
