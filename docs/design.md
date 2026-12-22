# Design

liftlog looks like a calm iOS app: a dark navy background, lighter rounded cards, one periwinkle accent for anything you can tap, and big bold titles. It follows the phone's light/dark setting. There is no in-app picker.

The tokens live in [`src/index.css`](../src/index.css). Tailwind's default colours, text sizes and radii are switched off, so a class like `bg-zinc-800` or `text-sm` produces nothing. Use the names below.

## Colours

| Token | Light | Dark | Use for |
|---|---|---|---|
| `bg` | `#f7f6fb` | `#15161c` | Page background |
| `surface` | `#ffffff` | `#1c2028` | Cards and grouped lists |
| `surface-raised` | `#eef0f6` | `#232832` | Rows and fields inside a card |
| `label` | `#15161c` | `#f5f6f8` | Main text |
| `label-secondary` | `#5f6573` | `#9aa0ad` | Descriptions, dates, units |
| `shadow` | `#15161c` | `#000000` | Shadows on raised content |
| `separator` | `#e2e5ef` | `#2d3240` | Dividers and borders |
| `tint` | `#4f5fd6` | `#91a4ff` | Buttons, links, selected state, chart data |
| `on-tint` | `#ffffff` | `#15161c` | Text on a `tint` background |
| `destructive` | `#d93a49` | `#ff7a85` | Delete and other destructive actions |
| `knob` | `#ffffff` | `#ffffff` | A switch's knob, white in both schemes as on iOS |

Use them with any Tailwind colour utility: `bg-surface`, `text-label-secondary`, `border-separator`, `bg-tint/15`.

- **One accent.** `tint` means "you can tap this". Don't use it for decoration. The one exception is chart data: a chart's lines, dots and shaded Range, the keys in its legend, the goal progress meter's fill, which shows the same progress as the Goals chart, and Home's goal rings, which show that same progress on each exercise's row.
- **Destructive is only for destroying data.** Not for warnings or emphasis.

## Text

iOS text styles. Each one sets size, line height, weight and letter spacing together, so don't add `font-bold` or `tracking-*` on top.

| Class | Size | Weight | Use for |
|---|---|---|---|
| `text-large-title` | 34px | Bold | Screen title, once per screen |
| `text-title` | 22px | Bold | Card and section titles |
| `text-headline` | 17px | Semibold | List row titles, emphasised values |
| `text-body` | 17px | Regular | Default text, input values |
| `text-subhead` | 15px | Regular | Descriptions under a title |
| `text-footnote` | 13px | Regular | Dates, units, small print |
| `text-caption` | 11px | Regular | Tab bar labels |

Sizes are in `rem`, so the user's text size setting still scales them. The font is the system font (San Francisco on iPhone).

## Shape and spacing

| Class | Value | Use for |
|---|---|---|
| `rounded-card` | 24px | Cards |
| `rounded-control` | 16px | Rows, fields and buttons inside a card |
| `rounded-full` | pill | Pills, round buttons |

Spacing uses Tailwind's default 4px scale (`p-5` = 20px). Pages use `px-5` and cards use `p-5`.

## Motion

| Class | Value | Use for |
|---|---|---|
| `animate-screen-in` | Slide in from the right, 340ms, `ease-drawer` | A screen opening on top of Home |
| `animate-fade-in` | Fade in, 200ms, ease-out | The reduced-motion stand-in for `animate-screen-in` |
| `animate-reset-appear` | Fade and scale in, 180ms, ease-out | A small contextual action appearing after a choice changes |
| `ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Drawers and screens sliding in |

Pair them: `motion-safe:animate-screen-in motion-reduce:animate-fade-in`.

A full-screen page over a screen (`CoverPage`, such as the entry page) slides up from the bottom in 400ms and back down in 260ms, on `ease-drawer`, and fades (200ms) under reduced motion. It uses transitions rather than keyframes, so closing it mid-slide reverses from where it is.

A bottom sheet ("How the forecast works") rises 28px into place over 280ms on `ease-drawer` while its scrim fades in over 160ms. Under reduced motion only the scrim fades.

Home's goal rings draw in from empty over 500ms on `ease-drawer`, the Goals meter's timing, staggered 50ms per row when Home first opens. A reached goal's check fades and scales in (200ms, ease-out) as the fill finishes. A changed Goal eases the ring from where it is. Under reduced motion the rings are simply there.

Goal settings' date slider only grows its end while the page is open; reopening starts afresh. When the end grows, the thumb and ▼ marker spring to their new places, a ▼ springs along its track when the Forecast moves, and tapping a ▼ springs the thumb to it (dragging still follows the finger exactly). All use `useSpring` with a 0.25s response, settling in about 300ms: quicker than the chart's 0.35s, as they move on every step of a drag. When the Forecast passes a slider's end (out of reach), its ▼ springs off the end while fading out over 250ms (plain ease-out, so the slide stays visible), and springs back in from the end while fading in when it returns. A ▼ that goes for any other reason, such as the thumb landing on it, fades out where it is over 150ms, and one that appears fades in the same way: quick, because dragging can cross it often. The ▼ moves with a transform, never `left`, on its own layer (`will-change: transform`), or iOS Safari leaves a trail behind it. Under reduced motion the thumb and ▼ jump, and a ▼ only fades.

Pressables scale to 0.97 the moment a finger touches down and ease back over 150ms: use `press` from `src/adapters/ui/press.ts`.

## Icons

Icons come only from [Lucide](https://lucide.dev) (`lucide-react`). SF Symbols aren't allowed: Apple's licence limits them to Apple platforms' native apps, not the web.

- Size icons 24–28px, inside a tap target of at least 44px (`size-11`).
- Stroke width 1.75 for outline icons such as the Settings gear (26px), 2.25 for the + on a filled button (28px).
- Icons are outlines, with one exception: the Forecast marker on goal settings' sliders is `Triangle`, filled and rotated to point down (24px, in tint). An outline triangle is too faint to find on the track.
- A reached goal's ring on Home holds a `Check` (20px, stroke 2.25, in tint). It isn't a button, so it sits inside the 44px ring rather than a tap target of its own.
- Icons inherit `currentColor`, so colour them with a text token (`text-tint`, `text-on-tint`).
- Mark them `aria-hidden` and put an `aria-label` on the button.

## iPhone rules

- **Text fields must be at least 16px.** Below that, iOS Safari zooms the page when the field is focused. The base CSS already forces `input`, `select` and `textarea` to at least 16px, so never set a smaller size on them. Never fix it with `maximum-scale=1` in the viewport tag either, because that also blocks pinch-to-zoom.
- **Tap targets are at least 44×44px.** Use `min-h-11` on anything tappable.
- **Respect the notch and home bar.** `body` already pads by the safe-area insets. Anything fixed to the top or bottom of the screen must add `env(safe-area-inset-*)` itself.
- **Use the number keyboard for numbers:** `inputMode="decimal"` for weight and `inputMode="numeric"` for reps.
- **Give feedback when a finger touches down, not on release.** Use the `active:` state (`active:opacity-70`, or `press` for a scale).
- **Respect reduced motion.** Wrap motion in `motion-safe:` so it drops out for people who turn it off.

## Adding a token

Add new tokens to `src/index.css` and to the tables above in the same PR. A one-off colour or size in a component means a token is missing.
