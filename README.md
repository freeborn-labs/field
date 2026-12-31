# Freeborn Field

Field is the Svelte 5 design system for Freeborn Labs. This repository contains the component package and the interactive showcase.

## Cloudflare Pages

The showcase builds as a fully prerendered static site. For a Cloudflare Pages Git integration, use the repository root as the root directory, `pnpm install --frozen-lockfile && pnpm build` as the build command, and `build` as the output directory. The repository pins Node.js through `.node-version` and pnpm through `packageManager` in `package.json`.

The Pages project must be connected to `freeborn-labs/field` with `main` as its production branch. Keep Functions and bindings unset; this site only needs static assets. Preview builds can run on pull requests. Verify the existing dashboard settings before enabling a Wrangler configuration file, since that file becomes the source of truth for the Pages project.

The `Deploy Field Pages` GitHub Actions workflow builds and deploys pushes to `main` that change `src/routes/**`. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as repository Actions secrets. The token needs Pages edit access for the Cloudflare account that owns the `freeborn-field` project.

## Install

Use a Svelte 5.63+ project with Svelte-aware bundling, such as SvelteKit. Choose one command for the versioned GitHub release.

```sh
pnpm add https://github.com/freeborn-labs/field/releases/download/v0.20.0/freeborn-labs-field-0.20.0.tgz
```

```sh
npm install https://github.com/freeborn-labs/field/releases/download/v0.20.0/freeborn-labs-field-0.20.0.tgz
```

Import the shared stylesheet once in your layout or entry point. Field inherits the app font. The showcase uses Inter.

```svelte
<script lang="ts">
  import '@freeborn-labs/field/field.css';
  import { FieldButton, FieldSwitch } from '@freeborn-labs/field';

  let alerts = $state(true);
</script>

<FieldSwitch label="Notifications" bind:checked={alerts} />
<FieldButton onclick={() => (alerts = true)} disabled={alerts}>Enable alerts</FieldButton>
```

| Export                     | Main props                                                                              |
| -------------------------- | --------------------------------------------------------------------------------------- |
| FieldButton                | children, onclick, variant (primary or quiet), type, disabled                           |
| FieldSwitch, FieldCheckbox | label, bind:checked, disabled                                                           |
| FieldText                  | label, bind:value, maxlength, disabled                                                  |
| FieldChips                 | label, items, bind:value (string array), disabled                                       |
| FieldRange                 | label, bind:value, min, max, step, display, disabled                                    |
| FieldSlider                | label, bind:value, min, max, step, display, disabled, fullWidth                         |
| FieldTabs                  | label, items, bind:value (one item), flowSpeed                                          |
| FieldProgress              | label, value (0–100), animated, flowSpeed, flow, trackStyle, dot, marker                |
| FieldSuperellipse          | power, size (pixels), children                                                          |
| FieldSelect                | label, items, bind:value, disabled                                                      |
| FieldSearch                | label, bind:value, disabled                                                             |
| FieldBadge                 | label, tone (neutral, red, gold, green or blue)                                         |
| FieldInfo                  | text, label, position (top, bottom, left or right), superellipse, children              |
| FieldAvatar                | name, size, superellipse                                                                |
| FieldSidebar               | label, children, footer, width, bind:collapsed, superellipse                            |
| FieldNavItem               | label, active, href, onclick, disabled, icon, children, badge, superellipse             |
| FieldSegmentedToggle       | label, items, bind:value, size, disabled                                                |
| FieldVideo                 | label, src, aspect, fit, bind:paused, bind:muted, superellipse, native video attributes |
| FieldDialog                | title, bind:open, children                                                              |
| FieldThemeSwitcher         | bind:value, label, compact                                                              |
| FreebornColorPicker        | mode, bind:value, bind:intensity, onPreview, onChange, label, disabled                  |
| FieldCoverLight            | src, preset, alt, position, height, duration                                            |
| FieldToast                 | message, bind:open, action, onaction, superellipse                                      |
| FieldToastStack            | bind:items, layout, position, duration, animation, animationDuration, superellipse      |
| FieldMark                  | name, amount, active, complete, hover                                                   |

### Dialog forms

`FieldDialog` accepts a form as its child. The Workspace example uses the same
dialog for creating and editing issues. Keep changes in a draft until submit
so Cancel, Escape and the close button leave the original issue untouched.

```svelte
<FieldDialog title="New issue" bind:open>
  <form onsubmit={save}>
    <FieldText label="Title" maxlength={96} bind:value={draft.text} />
    <FieldSelect label="Priority" items={priorities} bind:value={draft.priority} />
    <FieldButton variant="quiet" onclick={() => (open = false)}>Cancel</FieldButton>
    <FieldButton type="submit" disabled={!draft.text.trim()}>Create issue</FieldButton>
  </form>
</FieldDialog>
```

In `save`, call `event.preventDefault()`, validate the draft and set `open` to
`false` after saving.

### Completion slider

```svelte
<script lang="ts">
  import { FieldSlider } from '@freeborn-labs/field';
  import '@freeborn-labs/field/field.css';
  let completion = $state(40);
</script>

<FieldSlider label="Completion" bind:value={completion} fullWidth />
```

`FieldSlider` adds a label and value badge to `FieldRange`. Omit `fullWidth`
to cap its width at 320px. For a bare track, use `FieldRange` with an
accessible label. Both share the same 14px dot, keyboard behavior and
44px interaction area with `<FieldProgress label="Playback" bind:value dot />`.
Progress accepts `trackStyle="match"`, `"flat"`, `"long"` or `"tapered"` for the remaining
track. Tapered wave stretches the crests and settles into a straight line over
the final quarter of the remaining track. Without `dot`, progress is a read-only indicator.

### Flow presets

Pick a full bar with `flow.preset`, then adjust the filled side (`before`) and remaining side (`after`). The same object works in `FieldVideo` under `progress.flow`.

```svelte
<FieldProgress
  label="Uploading"
  value={40}
  animated
  flowSpeed={1.25}
  flow={{
    preset: 'Swell',
    before: { wavelength: 36, amplitude: 5 },
    after: { wavelength: 112, taper: 75 },
    thickness: 4,
    reverse: false,
  }}
/>
```

| Full bar   | Before | After        |
| ---------- | ------ | ------------ |
| Classic    | Wave   | Flat         |
| Continuous | Wave   | Wave         |
| Swell      | Wave   | Long wave    |
| Settle     | Wave   | Tapered wave |
| Ripples    | Ripple | Ripple       |
| Build      | Flat   | Wave         |
| Still      | Flat   | Flat         |

With no preset or legacy track style, omitting `after` mirrors `before`. Import `waves` to mix named shapes, for example `flow={{ before: waves.Ripple, after: waves.Flat }}`. Wavelength spans 20–240 CSS pixels, amplitude 0–12 and thickness 2–8. A taper of 75 settles to a line three quarters of the way from the marker to the outer edge. Zero disables tapering. Use `paused` to freeze the current phase. Interactive bars accept `marker="dot"` with `dotSize` or `marker="line"` with `lineWidth` and `lineHeight`.

`FieldTabs` and the SVG component `FieldFlow` accept `wavelength` and `amplitude` in SVG units. Leave both unset to retain the original ribbon motion.

### Toast

```svelte
<FieldToast
  message="Issue saved"
  bind:open
  position="bottom-right"
  duration={4000}
  animation="slide"
  animationDuration={300}
/>
```

Choose `inline` (default) or `top-left`, `top-center`, `top-right`,
`center-left`, `center`, `center-right`, `bottom-left`, `bottom-center`, or `bottom-right`. Popups use the browser's
top layer. Set `duration` in milliseconds, or use `0` (default) to keep the
toast open. Hover and keyboard focus suspend automatic dismissal. The full
timer restarts when both leave. Set `animation="none"` to disable sliding.
The default slide takes 300 ms and respects reduced motion. Pass `superellipse` (or a corner exponent from 2 to 6) to shape toast corners.

### Notification stacks

```svelte
<script lang="ts">
  import { FieldToastStack, type ToastItem } from '@freeborn-labs/field';
  let items = $state<ToastItem[]>([]);
  let id = 0;
</script>

<button onclick={() => items.unshift({ id: ++id, message: 'Issue saved' })}>Save</button>
<FieldToastStack bind:items layout="folder" position="bottom-right" duration={4000} />
```

Prepend each item with a unique ID. Dismissal removes just that item.
Use `layout="separate"` (default) for a list. In `folder` mode the first item
stays visible. Hover or focus the count to preview the rest, or tap to pin it open.
Timers restart when the folder closes. Each item can set its own `duration`,
`action`, and `onaction`. Use `duration={0}` for manual dismissal.

### Theme switcher

Set `data-field-theme` on the container you want to theme. Use `data-field-theme="System"` to follow OS changes immediately, including before hydration. System maps light to Daylight and dark to Midnight. Daylight, Dusk and Midnight pin a nested section until System is selected again. The switcher and Cover Light default to System. It works without an image and leaves the rest of the page alone.

```svelte
<script lang="ts">
  import '@freeborn-labs/field/field.css';
  import { FieldThemeSwitcher, type FieldTheme } from '@freeborn-labs/field';
  let theme = $state<FieldTheme>('System');
</script>

<div data-field-theme={theme}>
  <FieldThemeSwitcher bind:value={theme} />
  <!-- Place your workspace here. -->
</div>
```

Use `<FieldThemeSwitcher compact bind:value={theme} />` for the header's icon-only Day, Follow system and Night buttons. These bind to `Daylight`, `System` and `Midnight`. Use the full switcher for Dusk. Set `--field-theme-size` to change the compact button size (default 40px).

To sync a cover, also import `FieldCoverLight` and use `<FieldCoverLight src="/cover.webp" preset={theme} />`. For an optional link, keep a separate manual preset and pass `preset={sync ? theme : manualPreset}`. The app controls persistence. Custom surfaces inside the theme can use `--field-surface`, `--field-ink`, `--field-divider` and `--field-secondary`.

### Cover light

Supply your own image URL. Changing the preset keeps the crop fixed and crossfades over 850 ms. Set `duration={0}` for an instant change. Reduced motion disables the transition. Give meaningful covers an `alt` description and omit it for decorative images.

```svelte
<script lang="ts">
  import {
    FieldCoverLight,
    FieldSelect,
    coverPresets,
    type CoverPreset,
  } from '@freeborn-labs/field';
  let preset = $state<CoverPreset>('Daylight');
</script>

<FieldCoverLight src="/cover.webp" {preset} position="center 81%" height="240px" />
<FieldSelect label="Cover light" items={coverPresets} bind:value={preset} />
```

Use `fieldThemes` and `FieldTheme` for all four choices. The original `coverPresets` and `CoverPreset` still contain only Daylight, Dusk and Midnight. Each cover has its own Midnight filter so multiple covers can share a page.

### Tracker controls

Use `<FieldCheckbox variant="circle" label="Complete issue" bind:checked />` for task completion. Set `hideLabel` when the row already displays the title. Keep a descriptive label for assistive technology. Circle takes precedence over superellipse.

The issue example supports searching by ID, title and assignee. Select a title to edit its details. Escape discards the draft. The latest edit or creation can be undone until the notification is dismissed or replaced. Demo data resets on reload.

Use `<FieldButton superellipse>Save</FieldButton>` for the default exponent of 4 or `superellipse={5}` for squarer corners. Button, Switch, Checkbox, Text, Chips and the Slider value badge accept this prop. Omit it or set it to false to keep the original shape. The range runs from 2 (round) to 6 (squarer). Browsers without CSS `corner-shape` (such as Safari, Firefox, and Chromium < 139) automatically receive a scaled rounded approximation that preserves borders and focus rings. For exact aspect-ratio-aware superellipse corners on browsers without `corner-shape`, attach `use:superellipseFallback` (or call `superellipseCorners(width, height, radius, power)`), which computes the `|x|^n + |y|^n = 1` corner polygon with a `ResizeObserver` and is a zero-overhead no-op in native `corner-shape` browsers. Square surfaces can also use `superellipseMask(power)` (with `data-field-mask` and `--field-mask`) or `superellipseClipPath(power)`.

Switch, Checkbox and Chips also accept independent shapes for each state.
Pass a number from 2 to 6, `true` for the Field default, or `false` for the control's original shape.
Chips resolve the state for each item separately.

```svelte
<FieldSwitch label="Notifications" bind:checked superellipse={{ on: 5, off: false }} />
```

For an icon or initials, `<FieldSuperellipse size={64} power={4}>FL</FieldSuperellipse>` draws the same SVG curve as Foundations. Set `--field-fill` on an ancestor to change its color.

Pass `<FieldMark name="Bloom" hover />` to enable tilt and press feedback. Bind the setting with `hover={enabled}`. It defaults to false, responds to keyboard focus on a containing button and respects reduced motion.

Give FieldMark a parent with a width and height and provide a visible label for meaningful status. Import `shapes` for the five available contours and `@freeborn-labs/field/tokens.json` for design tokens. Override `--field-ink`, `--field-secondary`, `--field-focus`, `--field-action`, `--field-selection` or `--field-mist` on a parent to theme the controls.

## Build the package

After installing the development dependencies, run `npm pack` to build the release tarball. Run `node scripts/test-package.mjs` to install it in a temporary app, check types and build all eighteen components. The package excludes showcase pages, artwork and demo data.

## Development

Use Node 24 and the pnpm version in package.json.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

## Verification

```sh
pnpm lint
pnpm check
pnpm build
pnpm exec playwright install chromium
pnpm test
```

Run `pnpm format` before committing. CI checks formatting, Svelte diagnostics, the static build and Chromium interactions on desktop and phone. Compare the screenshots in the workflow artifact when changing layout or art.

## Design and implementation

- [Tokens](src/lib/tokens.json) keep palette and shape references independent of the renderer.
- [Foundations](src/lib/Foundations.svelte) demonstrates geometry with live SVG.
- [Components](src/lib/Playground.svelte) uses the same Svelte primitives as the [examples](src/lib/Examples.svelte).
- Use the same text-free landscape for the full-height hero and workspace cover. Preserve the glass entering the grass and the open sky around the heading. Keep reduced motion available.

Deploy the generated `build/` directory at the root of a static host. The examples use in-memory data and require no credentials.

### Sidebar and video

Place any controls inside the sidebar. Collapsing it keeps their state, and an optional
`footer` snippet stays below the scrollable content. The video defaults to inline
playback with native controls and a 16:9 frame. Use `aspect="9 / 16"` for portrait
and `fit="cover"` to crop. Supply your own media and caption files.

```svelte
<script lang="ts">
  import { FieldSidebar, FieldSwitch, FieldVideo } from '@freeborn-labs/field';
  let loop = $state(false);
</script>

<div style="display:flex; flex-wrap:wrap; gap:16px">
  <FieldSidebar label="Playback">
    <FieldSwitch label="Loop" bind:checked={loop} />
  </FieldSidebar>
  <div style="flex:1 1 300px; min-width:0">
    <FieldVideo label="Studio tour" src="/tour.mp4" {loop}>
      <track kind="captions" label="English" srclang="en" src="/tour.vtt" default />
    </FieldVideo>
  </div>
</div>
```

### Field video controls

The default player uses Field controls. Set `nativeControls` to use the browser toolbar
or `controls={false}` to supply external controls. Bind `paused`, `muted`, `volume`
(0–1), `currentTime` (seconds) and `playbackRate` to drive it from a sidebar.

- Use `superellipse` for the default exponent of 4 or set `superellipse={5}` to adjust the shape (2–6).
- Toggle `showTime`, `showTimeline`, `showVolume`, `showSpeed`, `showStats`, `showPip` and `showFullscreen` independently.
- Set `speeds={[0.5,1,1.5,2]}`, `seekStep={5}` in seconds and `hideDelay={2400}` in milliseconds. Zero keeps controls visible.
- Open Player settings for captions, speed, picture-in-picture where supported and Stats for nerds. Frame counts depend on browser support. Stats update twice a second while open.
- With a player button focused, K toggles playback, M toggles sound, F toggles fullscreen and the left and right arrows seek. Escape dismisses settings.

The Cinema example includes Cloud Drift, a 16-second original loop with a stereo score,
and Tide, a silent animation. Showcase media lives in the site’s static directory.

FieldVideo uses a straight seek slider by default. Pass `progress` to use the
interactive FieldProgress track. You can also pass a configuration object.

```svelte
<FieldVideo
  label="Cloud Drift"
  src="/cloud-drift.webm"
  poster="/cloud-drift.jpg"
  loop
  progress={{ trackStyle: 'tapered', animated: true, flowSpeed: 1.25 }}
  buttons={{
    size: 44,
    superellipse: 4,
    center: true,
    hover: true,
    hoverScale: 1.08,
    duration: 180,
  }}
  theme="Sync"
  hoverColor="Theme"
  motionDuration={260}
>
  <track kind="captions" label="English" srclang="en" src="/cloud-drift.vtt" />
</FieldVideo>
```

Track styles include `flat`, `match`, `long` and `tapered`. The wave moves during
playback when animation is enabled. Use `buttons={{ superellipse: true }}` for exponent 4, a number from 2–6 for a custom exponent, or `false` for round buttons. The frame shape is independent. Button size uses pixels and durations
use milliseconds. Set `buttons={{ hover: false }}` to disable pointer effects.
Settings open inside the player. Click the picture or press Escape to close them. Reduced motion disables transitions.

Open **Player settings → Theming** to choose System, Daylight, Dusk or Midnight. System follows the OS even inside a manually themed section.
The default `theme="Sync"` follows the nearest `data-field-theme` and falls back
to Midnight when no theme is present. Use `bind:theme` to share the selection.
The default `hoverColor="Theme"` follows the active preset. Choose Ocean,
Lavender, Meadow or Slate for a fixed hover color, or supply a CSS color
through the prop. Use `bind:hoverColor` to track changes made in the player.

Background playback is enabled by default. Field keeps media playing on focus
changes and integrates with system playback controls where available.
Set `backgroundPlayback={false}` to pause when the document is hidden.
Browsers and operating systems can suspend background tabs. Use picture-in-picture
to keep the video visible while working in another window.

### YouTube

Pass a YouTube watch, share, Shorts, live or embed URL as `src`. Field keeps
the video ID and start time and builds a privacy-enhanced YouTube embed.

```svelte
<FieldVideo label="YouTube player demo" src="https://youtu.be/M7lc1UVf-VE?t=10" />
```

YouTube's controls are the default. For a Field toolbar below the embed, opt into the YouTube IFrame API.

```svelte
<FieldVideo
  label="YouTube demo"
  src="https://youtu.be/M7lc1UVf-VE"
  youtubeControls="field"
  theme="Sync"
  progress={{ animated: true, flow: { preset: 'Swell' } }}
/>
```

Field mode loads the YouTube IFrame API from `https://www.youtube.com/iframe_api`. Allow YouTube scripts in your content security policy. Field supports seeking, playback, volume, available speeds, fullscreen, themes, and basic playback stats. YouTube retains its playback surface, branding and ads. Switch to native controls for YouTube's full settings and caption menus. If the API fails to initialize, Field offers a retry or an explicit switch to native controls. During a playback error, Field keeps the toolbar and last known position while YouTube retries. If playback has not resumed after three seconds, Field offers a manual resume button.

The timeline shows loaded media by default. Set `showBuffer={false}` to hide the preload layer or change `--field-video-buffer` to style it. Direct videos use the browser's buffered time ranges, including gaps. Stats for nerds shows seconds of media buffered ahead, even when the preload layer is hidden. Direct videos count only the current continuous range. YouTube supplies one loaded fraction, so Field estimates seconds ahead from that fraction, duration and playhead position (marked ≈). Gaps after seeking can make this estimate inaccurate. This display does not change the media element's `preload` policy.

The frame supports `aspect`,
`superellipse`, `loop`, `controls`, `showFullscreen` and `autoplay`.
Picture-in-picture controls and decoded frame statistics apply to direct video files. Use a video that allows embedding and allow
`https://www.youtube-nocookie.com` in your site's frame policy. For standard embeds set `youtubePrivacyEnhanced={false}` and allow `https://www.youtube.com`. The playground offers this as a manual retry and keeps looping off for YouTube by default. No third-party
player loads in the playground until you submit a valid YouTube link.
