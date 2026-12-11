<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="brand/logo-light.svg" />
    <img src="brand/logo.svg" width="324" alt="DevPocket" />
  </picture>
</p>

<p align="center">
  101 focused developer tools. One fast, private Windows workspace.
</p>

<p align="center">
  <img alt="Version 1.2.0" src="https://img.shields.io/badge/version-1.2.0-8B7CFF" />
  <img alt="Windows 10 and 11" src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-45D6B5" />
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-5AA7FF" />
  <img alt="Offline by design" src="https://img.shields.io/badge/network-not%20required-F0B55A" />
</p>

---

DevPocket is a local-first desktop toolkit for the small tasks that interrupt real work: formatting JSON, decoding Base64, generating a UUID, checking a hash, comparing two blocks of text, testing a regex, converting a color or timestamp, or making a QR code. Everything runs on your machine. There are no accounts, no cloud calls, no telemetry, and no browser tabs full of ad-supported utilities.

![DevPocket dashboard in dark mode](docs/screenshots/dashboard-dark.png)

## Highlights

- **101 complete tools** across eleven groups, with live feedback, copy actions, keyboard-friendly controls, and thoughtful empty/error states.
- **Global search and a command palette** (`Ctrl+K`) across tools, pages, categories, and keywords in English and Turkish.
- **Favorites and recents** so the tools you reach for stay one click away.
- **Dark, light, and system themes** with a custom title bar that follows the app theme.
- **English and Turkish** interfaces with Turkish-aware search keywords and Unicode-safe text handling.
- **First-launch welcome** with language choice, plus Settings and About pages.
- **Native save dialogs** for JSON, Base64, UUID lists, and QR PNGs — no arbitrary filesystem access from the renderer.
- **Hardened Electron shell**: context isolation, sandboxed renderer, a frozen preload bridge, schema-validated IPC, a restrictive CSP, denied permissions, and blocked navigation/window creation.
- **Offline by design**: there is no backend, no analytics SDK, and no runtime network dependency. Every tool works without a connection. The only outbound feature is the HTTP Request Builder, which sends a request only after you press Send.
- **Real file tools**: image resize and format conversion, PDF merge and split, ZIP inspection, hashing, data URIs, and a local SQLite reader.

## The toolkit

| Tool | What it does |
| --- | --- |
| **JSON Studio** | Format, minify, validate, and explore JSON in a tree. Live parsing with line/column errors, 2/4-space or tab indentation, syntax-highlighted output, input statistics, sample data, and native JSON export. |
| **Base64 Toolkit** | Encode and decode Base64 with full Unicode support, including Turkish characters and emoji. Live conversion, one-click swap, copy, and save to a text file. |
| **UUID Generator** | Generate 1–500 RFC 4122 v4 UUIDs using the operating system's cryptographically secure random source. Uppercase/lowercase output, copy individually or all, and export TXT. |
| **Hash Generator** | SHA-256, SHA-384, and SHA-512 digests for text via Web Crypto, plus streaming file hashing in the main process so large files do not block the interface. |
| **Text Diff** | Line-based comparison with side-by-side and unified views, added/removed/changed counts, a legend, and copyable results. Safely capped at 500,000 characters and 4,000 lines per side. |
| **Regex Tester** | Run patterns in an isolated Web Worker with a 1.5-second safety timeout. Flags, live match highlighting, match list, capture groups, and built-in examples. Capped at 100,000 characters and 1,000 matches. |
| **Color Converter** | Convert between HEX, RGB, RGBA, HSL, and HSLA while preserving alpha. Native color picker, per-format copy, preview, favorite colors, and recent color history. |
| **Timestamp Converter** | Convert Unix seconds/milliseconds to local time, UTC, and ISO 8601 — and back. Live current time, "use current time", timezone display, and copy actions. |
| **QR Code Generator** | Live QR previews for text or URLs with selectable size and L/M/Q/H error correction. Export a PNG or copy the image to the clipboard. DevPocket never opens URLs automatically. |

### Added in 1.2.0

| Group | Tools |
| --- | --- |
| **API & Web** | HTTP Request Builder, API Response Viewer, Webhook Payload Generator, Open Graph Preview, URL Parser, HTTP Header Analyzer, robots.txt Generator, OpenAPI Viewer, Query String Builder, cURL Converter |
| **Developer** | Code Snippet Manager, Gitignore Generator, Changelog Generator, Docker Compose Formatter, Environment File Editor, Git Command Generator, package.json Generator, Semantic Version Calculator, License Generator, HTML Email Preview |
| **Design** | SVG Viewer, SVG Optimizer, Image to Base64, Image Metadata Viewer, Favicon Generator, CSS Animation Generator, Gradient Library, Flexbox Playground, CSS Grid Generator, CSS Transform Generator |
| **Database** | SQL Schema Generator, SQL INSERT Generator, SQLite Viewer, CSV Data Explorer, Connection String Builder, Database Diagram, SQL Query Builder, SQL Validator, Sample Data Generator, Database Type Converter |
| **Files** | Image Resizer, Image Format Converter, Image Color Picker, File Metadata Viewer, File Hash Checker, Data URI Generator, PDF Metadata Viewer, PDF Merger, PDF Splitter, ZIP File Inspector |
| **Productivity** | Keyboard Shortcut Reference, Markdown Editor, JSON Schema Generator, Developer Notes, Project Structure Generator |

### Screens

| JSON Studio | Regex Tester |
| --- | --- |
| ![JSON Studio](docs/screenshots/json-studio.png) | ![Regex Tester](docs/screenshots/regex-tester.png) |

| Color Converter | Command palette |
| --- | --- |
| ![Color Converter](docs/screenshots/color-converter.png) | ![Command palette](docs/screenshots/command-palette.png) |

<p align="center">
  <img src="docs/screenshots/dashboard-light.png" width="49%" alt="DevPocket dashboard in light mode" />
  <img src="docs/screenshots/settings-light.png" width="49%" alt="DevPocket settings in light mode" />
</p>

## Privacy and security

DevPocket is deliberately boring about data:

- No accounts, sign-in, cloud sync, telemetry, analytics, crash reporting, or external fonts.
- Tool input is handled in memory. Only preferences such as theme, language, favorites, recents, and color history are stored locally.
- The renderer runs with `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`.
- The preload exposes a small, frozen API instead of `ipcRenderer` or Node primitives.
- Every IPC payload is validated with Zod before use; file hashing accepts opaque tokens, not renderer-supplied paths.
- Navigation away from the app, pop-up windows, webviews, and permission requests are blocked.
- A restrictive Content Security Policy is applied in production, and the packaging excludes source maps.
- File writes always go through a native save dialog and only after the user confirms a destination.
- Regex execution is isolated in a Worker and terminated on timeout.

See [SECURITY.md](SECURITY.md) for the vulnerability reporting process.

## Tech stack

| Layer | Choice |
| --- | --- |
| Desktop shell | Electron 45 |
| UI | React 19, TypeScript 5.9, Vite 7, electron-vite |
| Styling | Tailwind CSS 4, custom design tokens, Lucide icons, Framer Motion |
| State | Zustand 5 with validated, persisted preferences |
| Validation | Zod 4 |
| Utilities | `qrcode` for local QR generation, Web Crypto and Node `crypto` for hashing |
| Testing | Vitest 4 (unit, 12 files / 87 tests) and Playwright 1.66 (Electron E2E, 5 tests) |
| Packaging | electron-builder 26 (NSIS installer and portable executable) |

## Getting started

### Requirements

- Windows 10 or Windows 11 (x64 builds are produced)
- Node.js 22.12 or newer and npm 10+
- No network access is needed to run the app after installation

### Run from source

```powershell
npm install
npm run dev
```

`npm run dev` starts electron-vite with HMR for the renderer. The app uses an isolated data directory when `DEVPOCKET_USER_DATA` is set; this is used by the automated tests.

### Build the app

```powershell
npm run build
```

This runs both TypeScript projects and produces the main, preload, and renderer bundles in `out/`.

### Create Windows installers

```powershell
npm run dist
```

The build produces:

| Artifact | Purpose |
| --- | --- |
| `release/DevPocket-Setup-1.2.0.exe` | Assisted NSIS installer (per-user, choose install directory, desktop and Start menu shortcuts) |
| `release/DevPocket-Portable-1.2.0.exe` | Portable single-file executable |

The release binaries are unsigned. Windows SmartScreen may show a warning until a code-signing certificate is configured. The installers do not auto-update.

### Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Electron app in development with HMR |
| `npm run typecheck` | Type-check the Node/main and web/renderer projects |
| `npm run lint` | Run ESLint over the repository |
| `npm test` | Run unit tests with Vitest |
| `npm run test:e2e` | Build the app and run Playwright Electron tests |
| `npm run build` | Type-check and build production bundles |
| `npm run dist` | Build and package the NSIS installer and portable executable |
| `npm run dist:dir` | Build an unpacked application directory only |
| `npm run icons` | Regenerate PNG/ICO assets from `brand/app-icon.svg` |
| `npm run screenshots` | Capture documentation screenshots from the running app |

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` | Open global search / command palette |
| `Ctrl+1` | Go to the dashboard |
| `Ctrl+Shift+J` | Open JSON Studio |
| `Ctrl+Shift+B` | Open Base64 Toolkit |
| `Ctrl+Shift+U` | Open UUID Generator |
| `Ctrl+Shift+C` | Open Color Converter |
| `Esc` | Close the active dialog, palette, or menu |

Global shortcuts intentionally do nothing while focus is inside an input, textarea, select, or contenteditable element, so typing is never hijacked. Use the buttons or leave the field to use a shortcut.

## Project structure

```text
src/
  main/            Electron main process, window hardening, validated IPC, file hashing
  preload/         Frozen, minimal renderer bridge
  shared/          Shared IPC types and contracts
  renderer/
    components/    App shell, dialogs, command palette, UI primitives
    data/          Tool registry and categories
    hooks/         Hotkeys, theme, clipboard, debounce
    i18n/          English and Turkish dictionaries
    lib/           Pure utilities and tool logic
    pages/         Dashboard, tools, favorites, recents, settings, about
    stores/        Zustand preferences, toasts, UI state, app info
    tools/         The nine tool interfaces
    workers/       Isolated regex worker
tests/
  unit/            Vitest unit and component tests
  e2e/             Playwright Electron tests
brand/             Original logo, app icon, and favicon sources
build/             Generated packaging icons
public/            Runtime favicon/icon and theme bootstrap
docs/screenshots/  Real screenshots captured from the app
scripts/           Icon generation and screenshot capture
release/           Generated installers (not committed)
```

## Testing

The project was validated with:

```powershell
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

At the v1.2.0 release, all checks passed: **195 unit tests across 30 files** and **5 Playwright Electron tests** covering first launch, JSON Studio, command palette/shortcuts, typing isolation, and rendering all 101 tools. The E2E suite uses isolated user-data directories and forces a deterministic English locale for stable assertions.

## Data and reset

Preferences are kept in the Electron user-data directory (localStorage), never in the cloud. The Settings page can reset theme, language, favorites, recent tools, usage counts, and color history. Tool inputs are not saved; closing a tool discards them. Uninstalling the app leaves user preferences in place (`deleteAppDataOnUninstall: false`).

## Known limitations

- Windows 10/11 x64 only; macOS and Linux builds are not produced in v1.2.0.
- Installers are unsigned and there is no automatic updater.
- English and Turkish are the only interface languages.
- JSON Studio previews are capped at 2 MB; Diff at 500,000 characters / 4,000 lines per side; Regex at 100,000 characters, 1,000 matches, and 1.5 seconds per run.
- Hash Generator supports SHA-2 (SHA-256/384/512) only; QR export is PNG only.
- Only the HTTP Request Builder uses the network, and only on an explicit Send. Open Graph and API response tools read pasted content and never fetch a URL. The SQLite viewer is read-only.

## Contributing and license

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, coding standards, tests, and the pull-request checklist. Release history is in [CHANGELOG.md](CHANGELOG.md).

DevPocket is released under the [MIT License](LICENSE). Copyright © 2026 DevPocket Open Source.

The brand assets in `brand/` are original artwork created for this project. Third-party dependencies keep their respective licenses; Electron's Chromium and Node notices are included with the packaged app.
