# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Personal portfolio site for Oluwamurewa Oyetoro (Eddy Jordan) — ML Engineer, Full-Stack
Developer, Designer, and Artist. Astro + Tailwind CSS v4, built as a fully static site and
deployed to both GitHub Pages (under a non-root path) and Vercel.

## Commands

```sh
npm install       # install dependencies
npm run dev       # dev server at localhost:4321 (serves under the /ej-nexus-portfolio/ base path)
npm run build     # production build to ./dist/
npm run preview   # preview the production build locally
```

There is no test suite or linter configured in this project.

## Architecture

**Single-page site, component-per-section.** `src/pages/index.astro` assembles the entire
homepage by importing and stacking section components from `src/components/` in order
(Header, RibbonHero, Hero, About, Skills, Projects, DesignGallery, ArtGallery, Resume, Contact,
Footer). Each section component owns its own `id` (e.g. `id="projects"`) that the nav bar
scrolls to. There's a second real page, `src/pages/resume.astro`, which reuses
`Header`/`Footer` and renders the full CV inline.

**Content lives in `src/data/`, not hardcoded in components.** `projects.ts`, `art.ts`, and
`design.ts` export typed arrays that `Projects.astro`, `ArtGallery.astro`, and
`DesignGallery.astro` map over. To add/edit a project or artwork, edit the data file,
don't touch the component markup.

- `projects.ts` entries carry a `categories` array (`"ml"` / `"fullstack"` / `"design"`)
  that drives the client-side filter buttons in `Projects.astro`, and an `id={project.slug}`
  on each card (also what `CommandPalette.astro` links to). `featured: true` spans the card
  full-width in the grid and adds a "Featured" badge. Most projects use a single `liveUrl`,
  but a project with more than one deployed service (e.g. two separate demos) should use
  the `demos: { label, url }[]` array instead, `Projects.astro` renders one button per
  entry.
- `art.ts` / `design.ts` entries reference images by filename only
  (`file: "art-01-fury.jpg"`), resolved against `src/assets/art/` / `src/assets/design/`
  respectively, see the image pipeline note below. `DesignGallery.astro` shares
  `ArtGallery.astro`'s masonry layout (CSS columns, `break-inside-avoid`) and lightbox
  pattern, with every element id prefixed `design-` so the two galleries' lightboxes can
  coexist on the same page without id collisions. It diverges on one thing deliberately:
  `DesignGallery` shows an always-visible caption (title + client + type) below each
  thumbnail rather than `ArtGallery`'s hover-only overlay, since flyer work reads better
  with the client/context visible without requiring hover (and works on touch devices).

**Art/design images are optimized through `astro:assets`, not served raw from `public/`.**
Source files live in `src/assets/art/` and `src/assets/design/`. The gallery components glob
them with `import.meta.glob(...)` (design's pattern covers multiple extensions:
`*.{webp,png,jpg,jpeg}`, art's is `*.jpg` only), match each to its data-file entry by
filename, and render them through Astro's `<Image>` component (responsive `widths`, `webp`
format) for the grid, plus `getImage()` to pre-render a full-size webp URL for the lightbox.
Adding new artwork/design work means dropping the file in the matching `src/assets/`
subfolder **and** adding a matching entry to the data file, the component throws a build
error if an entry has no matching asset.

**Critical gotcha: the site is deployed under a base path, not root, and that path
differs per host.** This project deploys to both GitHub Pages and Vercel from the same
`main` branch. GitHub Pages serves it as a project site under a subpath
(`base: '/ej-nexus-portfolio/'`); Vercel serves it from its own domain root (`base: '/'`).
`astro.config.mjs` picks between them at build time by checking `process.env.VERCEL`
(set automatically by Vercel, absent in the GitHub Actions runner), so there is no manual
toggle to remember when deploying, but it does mean `base` is never a fixed string you can
assume while reading the code. Every internal link/asset reference that isn't handled by
`astro:assets` must be built from `import.meta.env.BASE_URL`, never a bare `/path` or bare
`#hash`:

- Bare `href="#about"` only works from the homepage — it silently no-ops on any other page
  (this broke nav on `/resume` once already; fixed by prefixing every nav link with
  `${BASE}#about`, see `Header.astro`).
- Asset paths must be `${BASE}${path.replace(/^\//, "")}`, and `base` in
  `astro.config.mjs` must end in a trailing slash — Astro does not add one automatically,
  so `BASE_URL` + a path without careful slash handling produces broken concatenations
  like `/ej-nexus-portfolioimages/...` (this exact bug shipped once and broke every art
  image, the resume download, and the favicon simultaneously, back when art images were
  still served from `public/`).

When adding any new internal link or download href, follow the existing pattern
(`const BASE = import.meta.env.BASE_URL` at the top of the component) rather than
hand-writing a path.

**Client-side interactivity is vanilla JS in `<script>` tags**, not a UI framework — there's
no React/Vue/Svelte integration installed. See `Header.astro` (mobile menu toggle),
`Projects.astro` (category filter buttons, toggles `display: none` on card elements),
`ArtGallery.astro` / `DesignGallery.astro` (lightbox with keyboard nav, built with
`<script define:vars>` to pass gallery data into plain JS), `Hero.astro` (count-up
animation on the stat numbers, triggered by `IntersectionObserver`), and
`CommandPalette.astro` (Cmd/Ctrl+K fuzzy-searchable nav, see below).

**Astro View Transitions (`<ClientRouter />`, wired up in `Layout.astro`) are enabled**,
so navigating Home ↔ `/resume` swaps content in place instead of a hard reload. This is the
single biggest thing to understand before touching any script in this codebase, because it
breaks assumptions that would otherwise be safe:

- A plain `<script>` tag (no `define:vars`) is bundled as a JS module by Astro, and module
  scripts only execute **once per browser session**, not once per navigation. Any init logic
  that used to run implicitly at the top of the script now has to run on the
  `astro:page-load` event instead, which fires on both the first load and every later
  transition. Every interactive component in this codebase follows this pattern:
  `function init() { ... } document.addEventListener("astro:page-load", init);`. When adding
  a new one, follow it too, don't rely on top-level execution.
- A script using `define:vars` (needed to pass server-computed data into client JS, see the
  two gallery lightboxes) is forced inline, and inline scripts **are** re-executed by the
  router on every transition. Naively wrapping that re-executing code in the same
  `astro:page-load` pattern would re-register `document`-level listeners (like the
  lightbox's `keydown` handler) on every visit, compounding with each navigation. Both
  galleries guard their one-time setup behind a `window.__xInitialized` flag, while the
  parts that must re-bind to that page's freshly-swapped elements (`init()`, re-querying
  thumbnails/lightbox) still run on every `astro:page-load`.
- Elements that must survive navigation with their references and state intact (rather than
  being torn down and recreated like everything else) need `transition:persist` *and* an
  `id` so Astro can match the old node to the new one. `CommandPalette.astro`'s trigger
  button and overlay, and `ThemeToggle.astro`'s button, use this, they're genuinely the same
  UI on every page, re-querying/re-binding them on each transition isn't just unnecessary,
  it's actively wrong (their open/closed or icon state would reset mid-navigation). Without
  `transition:persist`, Astro's router replaces even byte-identical markup across
  navigations by default, discovered the hard way: the command palette's cached element
  references went stale after a single round trip until this was added.
- A one-off exception: `data-theme` lives on `<html>`, which Astro's router replaces
  wholesale with the incoming page's `<html>` element (the fetched document never ran its
  own copy of the theme-detection script, since it was never loaded as a real page view).
  `transition:persist` doesn't apply to attributes on `<html>` itself, so `Layout.astro`
  carries the value across manually via the `astro:before-swap` event instead, see the
  Theming section below.
- A window-level listener (unlike per-element ones) must still only ever be attached once,
  since `window`/`document` persist across transitions even when the elements they act on
  don't. `ScrollEffects.astro`'s scroll listener (for parallax) guards itself with
  `window.__scrollListenerAttached`; the `[data-reveal]`/`[data-magnetic]`/`[data-tilt]`
  per-element listeners it also sets up don't need this, since they attach to elements that
  get discarded and freshly recreated each navigation anyway.

When adding any new interactive component, verify it survives a Home → `/resume` → Home
round trip (or more) before considering it done, not just a single fresh load, several of
the bugs above only appear on the second visit to a page.

**Scroll/pointer effects are centralized in `ScrollEffects.astro`**, loaded once from
`Layout.astro` so every page gets it. It drives several independent data-attribute-driven
behaviors, all skipped under `prefers-reduced-motion`:

- `[data-reveal]`: fade/rise into view via `IntersectionObserver`, optionally staggered per
  grid item with an inline `style="--reveal-delay: Nms"`.
- `[data-parallax="0.2"]`: rAF-throttled scroll-linked drift, speed set per element (used on
  Hero's decorative background blobs).
- `[data-magnetic]`: nudges toward the cursor within a small radius on hover, snaps back on
  leave (every primary CTA button across the site).
- `[data-tilt]`: subtle perspective tilt following the cursor (project cards).

Add new scroll/pointer effects by putting the attribute on the element in its own
component, don't duplicate the observer/listener logic elsewhere.

**Command palette (`CommandPalette.astro`, mounted inside `Header.astro` so its trigger
sits in the navbar)** opens on Cmd/Ctrl+K or a click, with full keyboard nav (arrows, Enter,
Escape). Its command list (section jumps, every project via `#${project.slug}`, contact
links) is rendered as real, pre-built `<a>`/`<button>` elements at build time with a
`data-keywords` attribute each; the search box just toggles their `display` based on a
substring match, there's no client-side data structure or fuzzy-match library involved.

**Light/dark theming is done entirely through CSS custom-property overrides, not Tailwind's
`dark:` variant.** `<html data-theme="light"|"dark">` (set by an inline, `is:inline`,
pre-paint script in `Layout.astro`, reading `localStorage` then falling back to
`prefers-color-scheme`, flipped at runtime by `ThemeToggle.astro`) is the source of truth.
`src/styles/global.css`'s `@theme` block defines the dark-mode (default) values for every
color token, and a `:root[data-theme="light"]` block (plus a `@media (prefers-color-scheme:
light)` fallback for the instant before the script runs) overrides them for light mode. The
key trick: Tailwind v4 generates every utility (`bg-ink-900`, `text-white`,
`border-white/10`, etc.) as a reference to its `--color-*` custom property rather than a
baked-in hex value, so overriding `--color-white` for light mode alone flips every
`text-white`/`bg-white`/`border-white/N` utility site-wide automatically, no component
markup had to change for ~70 occurrences of those classes across the codebase. Two tokens
are deliberately split from this scheme and documented inline in `global.css`:

- `--color-ink-950` is reserved for text sitting on the fixed violet→cyan gradient CTAs
  (which don't change color with the theme) and must never invert. Page/overlay
  backgrounds use the separate `--color-surface` token instead (`bg-surface`), which does
  invert, mixing these two up was an early mistake here: the Projects "All" filter
  button's active state used to pair `bg-white` with `text-ink-950`, which produced a
  near-black pill with near-black text once `white` started inverting; it was changed to
  the same fixed gradient treatment as the CTAs instead.
- `ArtGallery.astro`'s hover-overlay title/caption text uses literal hex colors
  (`text-[#f5f5fa]`), not the `text-white`/`text-ink-400` tokens, because that overlay is a
  darkening scrim over a photo and is intentionally dark in both themes. If it used the
  invertible tokens, light mode would flip the text to near-black while the scrim stayed
  dark, making it unreadable. `DesignGallery.astro` sidesteps this entirely, its caption
  sits below the image on the card's own background rather than overlaid on the photo, so
  it uses the normal theme-aware tokens like everything else.

`--color-violet-glow` / `--color-cyan-glow` (and anything using `.gradient-text`) are fixed
*across the light/dark themes*, but not fixed absolutely, see the next section:
`BackgroundCycler.astro` repoints them at runtime to match the rotating background.

**`BackgroundCycler.astro` (mounted once in `Layout.astro`, `transition:persist`) rotates a
full-viewport fixed background through `src/data/backgrounds.ts`'s 5 scenes every 10s, and
reassigns the site's entire accent gradient to match whichever scene is showing.** This
reuses the exact same "redefine the CSS custom property, not the component markup" trick
the light/dark theme uses:

- `--accent-a` / `--accent-b` are the two gradient stops, defaulting to the original
  violet/cyan brand pair. `--color-violet-glow`, `--color-cyan-glow`, **and Tailwind's own
  `--color-violet-500` / `--color-cyan-400`** are all defined in `global.css`'s `@theme`
  block as references to these two variables, not literal hex values. Every CTA button in
  the codebase uses the literal Tailwind utility classes `from-violet-500 to-cyan-400`
  (verified: every single occurrence across the codebase is this one gradient pairing,
  nothing depends on Tailwind's actual violet-500/cyan-400 hues), so redefining those two
  default-palette tokens means the whole site's buttons, badges, glow blobs, eyebrow labels,
  and `.gradient-text` all repaint on every background change with zero markup edits.
  `BackgroundCycler`'s script sets `--accent-a`/`--accent-b` via `root.style.setProperty(...)`
  (inline style, so it wins over the `@theme` defaults) in lockstep with the image crossfade.
- The rotation and accent-matching run in **both themes**, the interval and the
  `applyAccent`/`showLayer` logic in the script have no theme branching at all, they just
  always run. The only theme-dependent piece is the scrim (next bullet), which is pure CSS.
- `.bg-cycler-scrim` sits between the photos and the page content so every existing
  `.glass` card, and any text that sits directly on the background with no card behind it
  (Hero's heading/paragraph, a section's eyebrow label and `<h2>`), stays legible. It's a
  `:root[data-theme="light"]` override pair, not a single fixed color: dark mode's scrim is
  `rgba(7,7,11,...)` because dark mode's un-carded text is light-colored, light mode's is
  `rgba(248,247,251,...)` (the same value as `--color-surface`) because light mode's
  un-carded text is dark-colored. Using the same dark scrim in both themes would put
  light-mode's dark text on an equally-dark backdrop in exactly those un-carded spots,
  illegible. The opacity stops (~0.62 to 0.9) are deliberately low enough that the photo
  reads as a real, fairly visible background rather than a barely-there tint, tuned by
  checking Hero's un-carded heading/paragraph text against several scenes in both themes
  before settling on these values, don't lower them further without rechecking that.
- Like the two gallery lightboxes, this component's script uses `define:vars` (to receive
  the pre-resolved image URLs from `getImage()`), which Astro's router re-executes on every
  transition; the whole thing is guarded behind `window.__bgCyclerInitialized` for the same
  reason theirs are. Unlike them, the root `#bg-cycler` element also carries
  `transition:persist`, so the rotation continues uninterrupted (not reset to scene 0) across
  a Home ↔ `/resume` navigation, this was deliberate here (an ambient site-wide background
  should feel continuous), not just a leftover from copying the gallery pattern.
- `prefers-reduced-motion` stops the rotation interval entirely (scene 0 shown statically)
  rather than disabling the feature outright, since a single static photo isn't itself a
  motion concern.

**`Hero3D.astro` (rendered inside `Hero.astro`, between the CTA buttons and the stat row)
is the one component in this codebase that uses a real dependency, `three`, rather than
plain DOM APIs.** It draws a draggable, auto-rotating wireframe icosahedron (a transparent
core mesh plus a wireframe overlay, two colored point lights) into a `<canvas>`, synced to
the same `--accent-a`/`--accent-b` custom properties `BackgroundCycler` drives, so the
object's color follows the current background scene like everything else does. A few things
matter if you touch it:

- It is **not** marked `transition:persist`, Hero itself doesn't survive navigation (it
  only exists on the homepage), so the canvas element, and the WebGL context bound to it,
  get torn down whenever the router navigates away and recreated fresh whenever it navigates
  back. The script therefore can't use the usual "set up once, re-bind on every
  `astro:page-load`" pattern the galleries use, every `astro:page-load` has to do a full
  teardown-then-rebuild: cancel the running `requestAnimationFrame` loop, disconnect the
  `ResizeObserver`, remove the pointer listeners, and call `renderer.dispose()` on whatever
  the previous visit created, tracked via a single `window.__hero3dState` object, before
  constructing a new `THREE.Scene`/`WebGLRenderer` for the new canvas. Skipping this would
  leak a running render loop (and its WebGL context) every time the component unmounts.
  `teardown()` also runs on `astro:before-swap` (not just defensively at the top of `init()`),
  so the old loop stops before the old canvas is even removed from the DOM, not after.
- Drag-to-rotate is hand-rolled with Pointer Events (`pointerdown`/`pointermove`/`pointerup`,
  plus `setPointerCapture` so the drag keeps tracking even if the cursor leaves the canvas),
  not `three/examples/jsm/controls/OrbitControls`, to avoid pulling in Three's examples
  tree for something this simple. Releasing the drag leaves the object's last angular
  velocity in place and lets it decay (`* 0.97` per frame), then eases back into the idle
  auto-rotation speed, rather than snapping to a stop.
- The accent color sync sets a *target* color from the CSS custom properties every 500ms
  and `lerp`s the actual material/light colors toward it a little every frame, rather than
  snapping the color once per read. Snapping would make the object's color jump instantly
  in lockstep with the 500ms poll instead of drifting smoothly the way `BackgroundCycler`'s
  own CSS-transitioned accent usage does elsewhere (`.gradient-text`, buttons).
- `prefers-reduced-motion` stops the idle auto-rotation (velocity decays to zero and stays
  there) but still allows drag, same philosophy as the rest of the site: kill ambient motion,
  keep motion the user directly asked for.

**`RibbonHero.astro` (rendered in `index.astro` before `Hero`, homepage only) is a 900vh
scroll-driven intro: a two-line headline slides across in opposite directions while a
ribbon of this portfolio's own project screenshots spirals through 3D space on a fixed
rail, wraps around the viewport edge, and lands card-by-card into a calm 3x2 grid.** Scroll
progress (0 to 1, smoothed with `p += (target - p) * .09` each frame) drives every value in
it, text position, ribbon position, grid-landing, opacity fades, all as proportions of that
one number, so scrolling back reverses the whole thing perfectly. A few things matter if you
touch it:

- The card images are plain files in `public/ribbon/*.jpg`, **not** run through
  `astro:assets`. This is a deliberate exception to the image-pipeline rule used for
  `art.ts`/`design.ts`: those feed Astro's `<Image>` component for responsive `<img>` markup,
  these feed `new THREE.Texture(img)` WebGL textures instead, a concern `astro:assets`
  doesn't serve. Paths are still built from `BASE_URL` (`${BASE}ribbon/${file}`), same as any
  other asset reference. `src/data/ribbon.ts` maps each card to a project slug, title, and
  filename, first 6 land in the grid, last 2 (`loan-approval-predictor`,
  `house-price-prediction`) only ever appear on the ribbon, matching the split this
  component's source choreography was built around. Seven of the eight are real screenshots
  of this portfolio's own live project URLs; `house-price-prediction` has no deployed demo,
  so its card is a generated gradient/title placeholder (`scripts/gen-ribbon-placeholder.mjs`,
  rasterized with `sharp`, which is already a transitive dependency via Astro's image
  pipeline) rather than a screenshot.
- Like `Hero3D`, this component only exists on the homepage and is not `transition:persist`,
  so it follows the same full teardown-then-rebuild pattern on every `astro:page-load`
  (cancel the RAF loop, remove the scroll/resize/pointer listeners, `renderer.dispose()`)
  tracked through a single `window.__ribbonHeroState`, rather than the galleries'
  "set up once, re-bind" pattern. Verified directly: a single canvas and an advancing RAF id
  survive a Home → `/resume` → Home round trip with nothing left running underneath.
- Card data reaches the client script through a `data-cards={JSON.stringify(...)}` attribute
  on the canvas, not `define:vars`, because this script needs `import * as THREE from
  "three"` and a `define:vars` script is forced inline in a way that doesn't reliably support
  bundling npm imports, the same reasoning `Hero3D` already uses a plain `<script>` for.
- The card shader's thin edge highlight is tinted via an `edgeColor` uniform lerped toward
  `--accent-a` every frame (same 500ms-poll-then-lerp pattern as `Hero3D`'s material color),
  tying this component into the same accent system `BackgroundCycler` drives, rather than
  the fixed white edge the source choreography used.
- The stage's own backdrop is a hardcoded near-black (`#0a0a0b`) **regardless of the site's
  light/dark toggle**, and its headline/caption/chrome text colors are fixed hex values, not
  the theme's invertible tokens. This is a deliberate, scoped exception (same category as
  `ArtGallery`'s fixed overlay hex or the CTA gradient's fixed `ink-950`): this section is a
  quiet, high-contrast title sequence, not themed site content, and switching it to a light
  backdrop would undermine the whole point of the glowing ribbon cards. Toggling light/dark
  while scrolled into this section changes the header chrome and the rest of the page, but
  not this section itself.
- `prefers-reduced-motion` skips the scroll-jacking choreography entirely rather than just
  freezing it mid-animation: `#rb-track` collapses to `height: auto` (no 900vh of dead
  scroll) and the script poses the first `cols * rows` cards directly into their resting grid
  coordinates (`poseGrid(c, 1)`) and renders one static frame, image `load` handlers still
  trigger a one-off re-render each so a slow-loading screenshot doesn't stay stuck on its
  placeholder forever (the normal path doesn't need this, its RAF loop repaints every frame
  regardless). `p` is pinned to `1` in this mode so the hover-to-project-link pill (gated on
  `p > .86`) still works against the static grid.
- Hovering a landed grid card past `p > .86` shows an ink pill with the project's title
  (same as the source choreography); clicking it additionally navigates to that project's
  `#${slug}` anchor in the Projects section, a small enhancement over the original's purely
  decorative hover.
- The top-right "MENU" pill opens the existing `CommandPalette` (`#cmdk-trigger`) rather
  than being decorative chrome, "LET'S TALK" and "VIEW PROJECTS" are plain anchors to
  `#contact` / `#projects`.

**Contact form posts directly to Formspree** (no backend in this repo). The endpoint is a
hardcoded constant `FORMSPREE_ENDPOINT` in `Contact.astro`; the submit handler does a
`fetch()` and falls back to an inline message if the endpoint still contains the
`YOUR_FORM_ID` placeholder.

**Site copy avoids em-dashes.** All visible text (headings, descriptions, project/art data
in `src/data/`) was deliberately rewritten to use commas instead of em-dashes as
punctuation. Hyphens inside compound words (`full-stack`, `e-commerce`, `self-updating`)
are unaffected, only the standalone `—` punctuation mark. Keep new copy consistent with
this rather than reaching for an em-dash.

## Deployment

Two independent deploy targets build from the same `main` branch; see the base-path note
above for how they coexist.

- **GitHub Pages**: `.github/workflows/deploy.yml` builds and deploys on every push to
  `main` via `actions/deploy-pages`. This workflow does **not** handle one-time repo
  settings: GitHub Pages must be manually set to **Source: GitHub Actions** in repo
  Settings → Pages before the first deploy will succeed (a push before this is done builds
  fine but fails at the deploy step). If the repo is ever renamed or forked under a
  different name/owner, the GitHub Pages branch of `site`/`base` in `astro.config.mjs`
  needs to be updated to match.
- **Vercel**: no adapter needed since the site is fully static (`output: 'static'`,
  the default). `vercel.json` pins `framework: "astro"` and the build command/output
  directory, but Vercel would auto-detect these anyway. No environment variables are
  required. If the production domain changes, update the Vercel branch of `site` in
  `astro.config.mjs` (cosmetic only; `base` stays `'/'` regardless of domain).
