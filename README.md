# Peelpop

Interactive SVG stickers for the web. Each sticker is generated from a string, then blinks, follows the cursor, squishes when pressed, peels off the page when dragged and lands a little askew. Zero dependencies.

- **Four generated packs:** blobs, holographic badges, pixel critters and hand-drawn doodles
- **Micro-interactions:** eye-tracking (eyes go cross-eyed when you hover the face), hover tilt with glare and foil, press squash, click reactions with particles, drag and throw with inertia, slap-on entrance, idle breathing, blinking and boiling outlines
- **Works in any stack:** `<peel-sticker>` web component, React, vanilla JS, and server-side SVG strings
- **Polite:** respects `prefers-reduced-motion`, pauses off-screen, keyboard accessible, one shared animation loop that sleeps when idle

## Install

```bash
npm install peelpop
```

## Use

```html
<script type="module">
  import "peelpop/auto";
</script>

<peel-sticker name="Ada" size="120" draggable></peel-sticker>
```

```jsx
import { Sticker } from "peelpop/react";

<Sticker name={user.email} size={64} onReact={() => console.log("boop")} />;
```

```js
import { createSticker } from "peelpop";

const sticker = createSticker("#slot", { name: "Grace", pack: "badge", text: "SHIP", draggable: true });
sticker.react();
```

```js
import { renderStickerSvg } from "peelpop/core"; // no DOM needed

const svg = renderStickerSvg({ sticker: "blob/41", size: 128 });
```

## Options

| Option | Default | Notes |
| --- | --- | --- |
| `name` | `"peelpop"` | Seed; the same string gives the same sticker |
| `pack` | `"auto"` | `blob`, `badge`, `pixel`, `doodle` or `auto` |
| `sticker` | | Pin one by key, e.g. `"blob/41"` |
| `size` | `96` | Pixels |
| `palette` | `"candy"` | `candy`, `sorbet`, `retro`, `neon`, `forest`, `ocean`, `mono` or an array of hex colours |
| `text` | | Badge label, up to 8 characters |
| `draggable` | `false` | `true` or `{ bounds: "parent" \| "viewport" \| selector \| element \| null, inertia }` |
| `motion` | `"auto"` | `auto`, `hover` or `off` |
| `interactive` | `true` | |
| `tilt` | `16` | Max tilt in degrees |
| `rotate` | `0` | Resting rotation |
| `glare` | `true` | Light and foil layers |
| `sound` / `haptics` | `false` | Synthesized sounds, short vibrations |
| `enter` / `delay` | `true` / `0` | Entrance animation and its delay |
| `onReact` / `onDrop` | | Callbacks |

Events `peelpop:react`, `peelpop:dragstart` and `peelpop:drop` bubble from every sticker. `configure({...})` changes defaults for all stickers on the page. Full docs are in `docs.html`.

## Website

The site (home, library and docs) lives at the repo root and imports the library straight from `src/`, so there is no build step:

```bash
npm run dev   # http://localhost:5173
```

It can be deployed as-is to GitHub Pages or any static host.

## Tests

```bash
npm test
```

## License

MIT
