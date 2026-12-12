# Changelog

All notable changes to DevPocket are documented here. The project follows [Semantic Versioning](https://semver.org/) and the format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## 1.4.1 - 2026-12-12

Built-in code studio: file explorer, multi-language editor, terminal, runner, Git panel, AI assistant, and HTML preview.

### Added

- New Studio page with a folder explorer, open/save files, new file and folder actions.
- CodeMirror editor with syntax highlighting for more than 40 languages and per-file tabs.
- Integrated terminal for PowerShell, CMD, and Bash with a persistent session.
- Run button for Python, JavaScript, PowerShell, and shell files, with a live output panel.
- Git panel with branch, changed files, staging, commit, and recent commits.
- AI panel to explain or fix code and to chat about the open file.
- Studio settings for font size, tab size, wrapping, line numbers, auto-save, Python command, shell, and AI key, address, and model.
- HTML and SVG preview in a separate window.
- Studio takes the full app area instead of a fixed-height panel.
- AI provider picker: OpenAI, Google Gemini, Groq, OpenRouter, or a custom OpenAI-compatible address, each with suggested models, plus a free-text model field.
- Quick open with Ctrl+P, save all with Ctrl+Shift+S, JSON format button, file rename and delete from the tree right-click menu, and a status bar with word and character counts.

## 1.4.0 - 2026-12-11

Monochrome glass redesign, new metallic DevPocket brand mark, external website link support on the About page, and browser demo compatibility.

### Changed

- Applied a monochrome black, gray, and white frosted-glass theme across dark and light modes, titlebar overlay, sidebar, top bar, cards, and modals.
- Replaced all application, installer, taskbar, and in-app brand icons with the new metallic chrome DevPocket emblem and banner.
- Added safe external `https://` opening in `setWindowOpenHandler` so the About page website link (`https://devpocket1-eta.vercel.app`) launches in the default browser.
- Added browser fallback support for file export and Web Demo mode (`vite.web.config.ts`).

## 1.3.0 - 2026-12-11

### Added

- In-app auto-updater (`electron-updater`) with Settings controls to check, download, and install updates.

## 1.2.0 - 2026-12-11

Fifty-five new tools join the toolkit, and the interface gains grouped browsing, a category rail, related tools, and Markdown styles.

### Added

- **API & Web**: HTTP Request Builder (real requests through the Electron main process), API Response Viewer, Webhook Payload Generator, Open Graph Preview, URL Parser, HTTP Header Analyzer, robots.txt Generator, OpenAPI Viewer, Query String Builder, and cURL Converter.
- **Developer**: Code Snippet Manager, Gitignore Generator, Changelog Generator, Docker Compose Formatter, Environment File Editor, Git Command Generator, package.json Generator, Semantic Version Calculator, License Generator, and HTML Email Preview.
- **Design**: SVG Viewer and PNG export, SVG Optimizer, Image to Base64, Image Metadata Viewer, Favicon Generator, CSS Animation Generator, Gradient Library, Flexbox Playground, CSS Grid Generator, and CSS Transform Generator.
- **Database**: SQL Schema Generator, SQL INSERT Generator, read-only SQLite Viewer (sql.js), CSV Data Explorer, Connection String Builder, Database Diagram, SQL Query Builder, SQL Validator, Sample Data Generator, and Database Type Converter.
- **Files**: Image Resizer, Image Format Converter, Image Color Picker, File Metadata Viewer, File Hash Checker, Data URI Generator, PDF Metadata Viewer, PDF Merger and Splitter (pdf-lib), and ZIP File Inspector.
- **Productivity**: Keyboard Shortcut Reference, Markdown Editor, JSON Schema Generator, Developer Notes, and Project Structure Generator.
- Grouped All Tools browser, sidebar category rail with counts, related tools on every tool page, and Markdown preview styles.
- Zod-validated `http:request` IPC handler with a 20-second timeout and a 2 MB response cap.
- Local storage for snippets and notes; nothing leaves the machine.
- Unit tests for the new libraries and an E2E pass that renders all 101 tools.

### Fixed

- Restored the complete English and Turkish dictionaries after the earlier tool additions lost their strings.
- Rebuilt the tool registry so every tool is registered once and searchable.

## 1.0.0 - 2026-12-11

The first stable release of DevPocket: a local-first Windows developer toolkit with nine tools, English and Turkish interfaces, dark and light themes, and a hardened Electron shell.

### Added

- **JSON Studio** with live parse/format, minify, validation, tree explorer, line/column errors, indentation choices, syntax-highlighted output, sample data, statistics, and native JSON export.
- **Base64 Toolkit** with Unicode-safe encode/decode, live conversion, swap, copy, and text export.
- **UUID Generator** producing 1–500 RFC 4122 v4 values from a cryptographically secure source, with case control, individual/all copy, and TXT export.
- **Hash Generator** for SHA-256, SHA-384, and SHA-512 text digests plus streaming file hashing in the main process.
- **Text Diff** with line-based side-by-side and unified views, change counts, legend, and copyable results.
- **Regex Tester** with an isolated worker, 1.5-second timeout, flags, live highlighting, match/capture details, examples, and bounded input.
- **Color Converter** for HEX, RGB(A), and HSL(A) with alpha preservation, native picker, copy actions, favorites, and recent colors.
- **Timestamp Converter** for Unix seconds/milliseconds, local time, UTC, ISO 8601, live "now", and date-to-timestamp conversion.
- **QR Code Generator** with live preview, size and error-correction controls, PNG export, and clipboard image copy.
- First-launch welcome experience with language selection and a shortcut hint.
- Dashboard with global search, quick tools, categories, favorites, recents, usage-based suggestions, and shortcut reference.
- All Tools page with search, category filters, and result counts.
- Command palette (`Ctrl+K`) searching tools, pages, categories, actions, and English/Turkish keywords.
- Favorites and recents with dedicated pages and clear-history confirmation.
- Settings for dark, light, and system themes; English and Turkish; privacy information; and preference reset.
- About page with version, runtime, platform, license, credits, and shortcut reference.
- Global shortcuts: `Ctrl+K`, `Ctrl+1`, `Ctrl+Shift+J`, `Ctrl+Shift+B`, `Ctrl+Shift+U`, `Ctrl+Shift+C`, and `Escape` for dialogs.
- Toast notifications, copy feedback, focus management, reduced-motion support, and responsive layouts down to the minimum window size.
- Native title-bar overlay that follows the active theme.
- Original DevPocket branding: pocket-plus-code mark, logo variants, favicon, and multi-size Windows icon.
- English and Turkish dictionaries with localized tool names, descriptions, errors, and empty states.
- Vitest unit/component suite (12 files, 87 tests) and Playwright Electron E2E suite (5 tests).
- electron-builder packaging for an assisted NSIS installer and a portable executable.
- MIT license, contribution guide, changelog, security policy, and GitHub Actions release workflow.

### Security

- Renderer hardened with context isolation, sandboxing, disabled Node integration, web security, and no devtools in packaged builds.
- Frozen, minimal preload bridge; all IPC payloads validated with Zod.
- Opaque file tokens for hashing; arbitrary renderer filesystem paths are not accepted.
- Native save dialogs for all file writes.
- Restrictive production CSP, no inline scripts, and no source maps in packaged builds.
- Navigation, new windows, webviews, and permission requests blocked.
- Regex patterns isolated in a Worker with a timeout and match cap.
- No accounts, telemetry, analytics, remote fonts, or runtime network calls.

### Build

- Pinned dependency versions and a committed `package-lock.json`.
- electron-vite build pipeline for main, preload, and renderer bundles.
- Reproducible icon generation from `brand/app-icon.svg`.
- Documentation screenshots captured from the running app.
- Release artifacts:
  - `release/DevPocket-Setup-1.0.0.exe`
  - `release/DevPocket-Portable-1.0.0.exe`

### Known limitations

- Windows 10/11 x64 only.
- Unsigned binaries and no automatic updates.
- English and Turkish only.
- Documented input caps for JSON, Diff, and Regex.
- SHA-2 only for hashing; QR export is PNG only.
