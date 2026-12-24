<p align="center">
  <img src="public/logo.svg" alt="Badminton Business Match Whiteboard logo" />
</p>

<h1 align="center">Badminton Business Match Whiteboard</h1>

<p align="center">
  A simple one-page whiteboard for recording badminton money-match results.
</p>

<p align="center">
  Live site:
  <a href="https://saberliou.github.io/BadmintonBusinessMatchWhiteboard/">GitHub Pages</a> ·
  <a href="https://saberliou.gitlab.io/BadmintonBusinessMatchWhiteboard/">GitLab Pages</a> ·
  <a href="https://saberliou.bitbucket.io/BadmintonBusinessMatchWhiteboard/">Bitbucket Cloud</a>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#development">Development</a> ·
  <a href="#project-architecture">Project Architecture</a> ·
  <a href="#deployment">Deployment</a>
</p>

<p align="center">
  <a href="https://github.com/saberLiou/BadmintonBusinessMatchWhiteboard/actions/workflows/deploy.yml"><img src="https://img.shields.io/github/actions/workflow/status/saberLiou/BadmintonBusinessMatchWhiteboard/deploy.yml?branch=main&label=Actions&logo=github" alt="GitHub Actions" /></a>
  <a href="https://gitlab.com/saberliou/BadmintonBusinessMatchWhiteboard/-/pipelines"><img src="https://img.shields.io/gitlab/pipeline-status/saberliou%2FBadmintonBusinessMatchWhiteboard?branch=main&label=CI/CD&logo=gitlab" alt="GitLab CI/CD" /></a>
  <a href="https://bitbucket.org/saberLiou/badmintonbusinessmatchwhiteboard/pipelines"><img src="https://img.shields.io/bitbucket/pipelines/saberLiou/badmintonbusinessmatchwhiteboard/main?label=Pipelines&logo=bitbucket" alt="Bitbucket Pipelines" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-main.svg" alt="License: MIT" /></a>
</p>

<p align="center">
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node.js-24.22.3-5FA04E?logo=nodedotjs" alt="Node.js 24.22.3" /></a>
  <a href="https://vite.dev"><img src="https://img.shields.io/badge/Vite-6.4.6-9135FF?logo=vite" alt="Vite 6.4.6" /></a>
  <a href="https://vuejs.org"><img src="https://img.shields.io/badge/Vue-3.5.45-4FC08D?logo=vuedotjs" alt="Vue 3.5.45" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4.3.5-06B6D4?logo=tailwindcss" alt="Tailwind CSS 4.3.5" /></a>
  <a href="https://vitest.dev"><img src="https://img.shields.io/badge/Vitest-5.1.0-6E9F18?logo=vitest" alt="Vitest 5.1.0" /></a>
  <a href="https://test-utils.vuejs.org"><img src="https://img.shields.io/badge/Vue_Test_Utils-2.4.11-4FC08D?logo=vuedotjs" alt="Vue Test Utils 2.4.11" /></a>
  <a href="https://prettier.io"><img src="https://img.shields.io/badge/Prettier-3.10.1-F7B93E?logo=prettier" alt="Prettier 3.10.1" /></a>
  <a href="https://eslint.org"><img src="https://img.shields.io/badge/ESLint-10.15.0-4B32C3?logo=eslint" alt="ESLint 10.15.0" /></a>
</p>

## Features

- Record each round with a tap (+2, +1, -1, -2); totals update automatically, and a new round is added once the last one is filled.
- Rounds where wins and losses don't cancel out are flagged with ⚠.
- The player row stays pinned to the top while scrolling through rounds.
- A toggle under each total strikes it out, e.g. once that player has settled up.
- Text inputs show a ✓ button while typing, since mobile keyboards don't always have a "Done" key. Enter also finishes, except while an IME such as Zhuyin is still composing, where it only confirms the text.
- Tap a round number or player name to show its delete button; a tapped player name also becomes editable. Tapping elsewhere (or the round number again, or ✓ / Enter after renaming) hides it.
- Long-press a round number or player name until a grip icon appears, then drag without lifting to reorder rounds and players; releasing ends the drag. On a keyboard, tap a round number or player name first, then press Alt (⌥ Option on macOS) + ↑/↓ to move the round or ←/→ to move the player.
- An ⓘ button opens a help dialog, shown automatically on first visit.
- Share the board as a PNG image (falls back to download when sharing isn't supported).
- Light and dark themes; everything is saved in the browser's localStorage.

## Development

Requires [nvm](https://github.com/nvm-sh/nvm); the Node.js version is pinned in `.nvmrc`. `npm install` fails on Node.js or npm older than `engines` in `package.json`, and on dependency install scripts not reviewed in `allowScripts`. To review the latter:

```sh
npm install --ignore-scripts      # Install without running scripts, as `ls` and `deny` only see installed packages
npm install-scripts ls            # List the unreviewed install scripts
npm install-scripts deny <pkg>    # Or `approve <pkg>`, only if the script is really needed
npm ci                            # Reinstall with the reviewed policy
```

Commands:

```sh
nvm use          # Switch to the Node.js version in .nvmrc (run `nvm install` first if missing)
npm install
npm run dev      # Start the dev server
npm run build    # Build to dist/ (relative paths, deployable to GitHub Pages, GitLab Pages, Bitbucket Cloud, or any static host)
npm run preview  # Serve the built dist/ locally to check the production build
npm test         # Run unit and component tests (Vitest)
npm run lint     # Lint with ESLint (`npm run lint:fix` to auto-fix)
npm run format   # Format with Prettier (`npm run format:check` to check only)
```

## Project Architecture

### Structure

```
src/
├─ App.vue              # Page layout: header, whiteboard, bottom action bar
├─ components/          # UI: ScoreTable, ScorePicker, DoneInput, ConfirmDialog, HelpDialog,
│                       #   AppToast, icons. Data comes in as props and goes out as emits,
│                       #   except ConfirmDialog / AppToast, which read the useConfirm /
│                       #   useToast singletons directly
├─ composables/         # State & logic: useBoard (data & persistence), useDragSort,
│                       #   useLongPress, useConfirm, useToast, useTheme
└─ utils/               # Pure functions, no Vue: score, renderImage, shareImage
public/
├─ logo.svg             # Logo (README, favicon for modern browsers)
└─ logo.ico             # Favicon fallback (16–256px)
tests/                  # Vitest tests
```

### File dependencies

Arrows point from the importing file to the imported one.

```text
                               index.html
                                   │
                                main.js ───────▶ style.css
                                   │
                           ┌───────▼────────┐
                           │    App.vue     │      ← orchestrator: wires data to UI
                           └───────┬────────┘
     ┌─────────────┬─────────────┬─┴───────────┬─────────────┬─────────────┐
     │             │             │             │             │             │
     ▼             ▼             ▼             ▼             ▼             ▼
 ScoreTable ──▶ DoneInput   ScorePicker  ConfirmDialog   AppToast      useBoard ───┐
  │   │   │        │             │             │             │         useTheme    │
  │   │   │        ▼             │             ▼             ▼         shareImage  │
  │   │   └──▶ icons.js          │        useConfirm     useToast          │       │
  │   ▼                          │        (singleton)    (singleton)       ▼       │
  │ useDragSort                  │                                   renderImage   │
  ▼                              ▼                                                 │
 score.js ◀──────────────────────┴─────────────────────────────────────────────────┘
```

Omitted to keep the diagram readable: `App.vue` also imports `icons.js`, `score.js`, `HelpDialog`, `useConfirm` (`askConfirm`), and `useToast` (`showToast`), and `ScoreTable.vue` also imports `useLongPress`, plus `MIN_PLAYERS` from `useBoard`.

### Data flow when entering a score

```text
  user taps a cell
       │
       ▼
 ┌────────────┐  emit pick(r,c)   ┌──────────┐   open    ┌─────────────┐
 │ ScoreTable │ ────────────────▶ │ App.vue  │ ────────▶ │ ScorePicker │
 └────────────┘                   └──────────┘           └──────┬──────┘
       ▲                               ▲   │                    │
       │                               └───┼── emit select(v) ──┘
       │ props: rows / totals              │ board.setScore()
       │                                   ▼
       │                          ┌─────────────────┐
       └───────────────────────── │    useBoard     │ ──┐ last round filled
                                  │  rows / totals  │ ◀─┘ → auto addRow
                                  └────────┬────────┘
                       computed totals     │     deep watch
                      ┌────────────────────┴───────────────────┐
                      ▼                                        ▼
               score.js                                localStorage
            columnTotals()                              "bbmw-state"
```

### Strike out a total

```text
  user taps the toggle under a total
       │
       ▼
 ┌────────────┐  emit toggle-struck(c)  ┌──────────┐  board.toggleStruck(c)  ┌─────────────┐
 │ ScoreTable │ ──────────────────────▶ │ App.vue  │ ──────────────────────▶ │  useBoard   │
 └────────────┘                         └──────────┘                         │   struck    │
       ▲                                                                     └──────┬──────┘
       │ props: struck → total gets a line-through                                  │
       └────────────────────────────────────────────────────────────────────────────┤
                                                                                    │ deep watch
                                                                                    ▼
                                                                              localStorage
```

`struck` follows players when they're added, removed, or reordered, and is reset by "Clear". It only affects the on-screen board; shared images always show plain totals.

### Reorder rounds and players

```text
 long-press a round number / player name       Alt (⌥ Option) + arrow key
 (useLongPress: held 450 ms, moved ≤ 8 px)     on a selected round number / player name
                     │                                        │
                     ▼                                        │
 useDragSort.start → grip icon shown,                         │
 touch scrolling blocked until release                        │
                     │ pointermove on window                  │
                     ▼                                        │
 findTargetIndex (rounds by Y, players by X)                  │
                     │                                        │
                     └───────────────────┬────────────────────┘
                                         ▼
 ┌────────────┐  emit move-row / move-player(from, to)  ┌──────────┐
 │ ScoreTable │ ──────────────────────────────────────▶ │ App.vue  │
 └────────────┘                                         └────┬─────┘
       ▲                                                     │ board.moveRow / movePlayer
       │ props: rows / players / totals / struck             ▼
       │                                              ┌─────────────┐  deep watch
       └───────────────────────────────────────────── │  useBoard   │ ───────────▶ localStorage
                                                      └─────────────┘
```

A drag ends on `pointerup` / `pointercancel`; moving more than 8 px before the long-press fires counts as scrolling instead. With the keyboard, the selection and focus follow the moved item, so it can be moved repeatedly. `movePlayer` moves the player's scores in every round and their `struck` flag along with the name.

### Delete and clear

```text
 delete (tap to select) / "Clear" button
             │
             ▼
     needs confirmation? ──── no (empty round) ───▶ removeRow (no toast)
             │ yes
             ▼
   askConfirm() → Promise
             │
             ▼
      ConfirmDialog
   confirm / cancel / Esc
        │         │
     cancel    confirm
        │         │
        ▼         ▼
      abort    removeRow / removePlayer / clearScores
                  │
                  ▼
       showToast → AppToast
```

`removePlayer` is refused (returns `false`, no toast) when only `MIN_PLAYERS` remain; its button is disabled then anyway.

### Share image

```text
 "Share" → shareBoardImage → renderBoardImage (Canvas) → canvasToFile (PNG)
                                                               │
                                                  navigator.canShare?
                                                    │              │
                                                   yes            no
                                                    ▼              │
                                             Web Share API         │
                                            ┌───────┼───────┐      │
                                         shared cancelled failed   │
                                            │ (AbortError)  └──────┤
                                            ▼       ▼              ▼
                                          done    done       <a download>
                                                      + toast "Image downloaded"
```

## Deployment

Pull requests on GitHub only run the checks; pushes to the default branch (`main`) also deploy, to GitHub Pages, GitLab Pages and Bitbucket Cloud respectively:

```text
 PR (GitHub) → npm ci → lint → format:check → vitest → vite build
 push main   → npm ci → lint → format:check → vitest → vite build → Pages
```

| Host            | Pipeline                                           | URL                                                             |
| --------------- | -------------------------------------------------- | --------------------------------------------------------------- |
| GitHub Pages    | GitHub Actions (`.github/workflows/deploy.yml`)    | https://saberliou.github.io/BadmintonBusinessMatchWhiteboard    |
| GitLab Pages    | GitLab CI/CD (`.gitlab-ci.yml`, `build` → `pages`) | https://saberliou.gitlab.io/BadmintonBusinessMatchWhiteboard    |
| Bitbucket Cloud | Bitbucket Pipelines (`bitbucket-pipelines.yml`)    | https://saberliou.bitbucket.io/BadmintonBusinessMatchWhiteboard |

The build uses relative paths (`base: './'`), so the same output works under any of these URLs.

## License

[MIT](LICENSE) © saberLiou
