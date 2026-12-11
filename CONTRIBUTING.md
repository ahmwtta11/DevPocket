# Contributing to DevPocket

Thanks for taking the time to improve DevPocket. This project is a local-first Windows desktop app, and contributions should keep it fast, private, accessible, and predictable.

## Before you start

- Use Node.js **22.12+** and npm **10+**.
- DevPocket targets **Windows 10/11 x64**. The source can be developed on another OS, but the release artifacts are Windows builds.
- Open an issue before starting a large feature or refactor so the approach can be discussed.
- For security issues, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Setup

```powershell
npm install
npm run dev
```

Useful checks while developing:

```powershell
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

`npm run test:e2e` builds the app first and launches it with Playwright. The tests set `DEVPOCKET_USER_DATA` to a temporary directory and seed a deterministic English locale.

## Project conventions

### Architecture

- The **main process** owns windows, native dialogs, filesystem access, and file hashing. Keep it small and audit every IPC handler.
- The **preload** exposes only the typed `window.devpocket` bridge. Never expose `ipcRenderer`, `require`, or Node primitives.
- The **renderer** contains all UI and in-memory tool logic. It must not access the filesystem directly.
- Shared IPC contracts live in `src/shared/`. Validate every inbound payload with Zod in the main process.
- Prefer pure functions in `src/renderer/lib/` so logic can be unit tested without React or Electron.

### UI and UX

- Follow the existing design tokens and components in `src/renderer/components/` and `src/renderer/styles/globals.css`.
- Every user-visible string must use the translation system. Add keys to **both** English and Turkish dictionaries.
- Keep keyboard navigation intact. Global shortcuts must not fire while the user is typing in an input, textarea, select, or contenteditable element.
- Every dialog must close on `Escape` and restore focus sensibly.
- Provide empty, loading, success, and error states. Do not silently ignore invalid input.
- Use Lucide icons from the version pinned in `package.json`; check existing icon names before importing a new one.
- Test both dark and light themes and the minimum window size.

### Privacy and security

- Do not add accounts, telemetry, analytics, remote fonts, CDNs, or runtime network requests. DevPocket is offline by design.
- Do not add arbitrary renderer filesystem access. Use the validated bridge and native save dialogs.
- Do not weaken `contextIsolation`, `sandbox`, the CSP, permission handlers, or navigation blocks.
- Avoid rendering untrusted HTML. Use text nodes or the project's safe rendering helpers.
- When adding a dependency, check its license and maintenance status. Prefer small, focused libraries.

### Code style

- TypeScript strict mode is enabled; avoid `any` and non-null assertions unless genuinely necessary.
- React components use function components and hooks. Keep effects minimal and clean them up.
- Follow the formatting and lint rules already configured; run `npm run lint` before opening a pull request.
- Name files and exports consistently with the surrounding code (`PascalCase` for components, `camelCase` for utilities).
- Keep changes focused. Do not reformat unrelated files.

## Tests

- Add or update unit tests for pure logic in `tests/unit/`.
- Add an E2E test when a change affects navigation, hotkeys, dialogs, or a full tool flow.
- Keep tests deterministic: no real network, no user-specific paths, no reliance on the host locale.
- Use the existing helpers for translation, isolated user data, and temporary files.

Run the full suite before submitting:

```powershell
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

## Commit and pull request checklist

1. The change is scoped and described clearly.
2. `npm run typecheck` passes.
3. `npm run lint` passes.
4. `npm test` passes.
5. `npm run test:e2e` passes when relevant.
6. New strings exist in both languages.
7. Dark/light themes and keyboard-only use were checked.
8. No new network access, telemetry, or renderer filesystem access was introduced.
9. Screenshots or a short recording are included for visible UI changes.
10. `release/`, `out/`, `node_modules/`, and test reports are not committed.

For packaging changes, also run `npm run dist` and verify both `release/DevPocket-Setup-1.0.0.exe` and `release/DevPocket-Portable-1.0.0.exe` launch correctly.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
