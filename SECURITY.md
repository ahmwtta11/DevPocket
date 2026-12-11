# Security Policy

DevPocket is a local-first desktop application. It has no backend, accounts, telemetry, or runtime network dependency. That reduces the attack surface, but the desktop shell and local file handling still deserve careful review.

## Supported versions

| Version | Supported |
| --- | --- |
| 1.0.x | Yes |
| Earlier | No |

Security fixes are shipped in the latest 1.0.x release. There is no automatic updater in v1.0.0, so users must install a fixed build manually.

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Use GitHub's private vulnerability reporting for this repository if it is available, or contact the maintainer through the repository's private security advisory channel. Include:

- The affected version and Windows version.
- A clear description of the issue and its impact.
- Reproduction steps or a minimal proof of concept.
- Any relevant logs, screenshots, or configuration.
- Whether the issue is already public and any suggested fix.

You can expect an acknowledgement as soon as practical, an initial assessment, and coordination on disclosure. Please give the maintainer a reasonable opportunity to release a fix before public disclosure. This is a volunteer open-source project, so no bounty is offered.

## Scope

Reports are especially useful for:

- Escaping the renderer sandbox or bypassing `contextIsolation`.
- Reaching Node.js, `ipcRenderer`, or arbitrary filesystem APIs from the renderer.
- Bypassing IPC payload validation in `src/main/ipc.ts`.
- Reading or writing files outside the user-selected save location.
- Bypassing the Content Security Policy, navigation blocks, window-open denial, or permission handlers.
- Injection through tool input, filenames, translations, or file contents.
- Local privilege escalation caused by the installer, uninstaller, or portable executable.

## Out of scope

- Windows SmartScreen warnings caused by unsigned binaries.
- Vulnerabilities in third-party dependencies that have no realistic exploit path in DevPocket.
- Attacks requiring physical access to an unlocked machine or an already-compromised OS.
- Modified builds not produced from this repository.
- Denial of service through extremely large local input beyond the documented limits (the app caps JSON, diff, and regex inputs).
- Social engineering or issues in external websites.

## Security design notes

- Renderer windows use `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, and `webSecurity: true`.
- The preload exposes a frozen, minimal API; `ipcRenderer` and Node.js are not exposed.
- Main-process IPC validates payloads with Zod. File hashing accepts opaque file tokens rather than paths.
- Production builds apply a restrictive CSP; source maps are excluded from packaging.
- Navigation away from the app, new windows, webviews, and permission requests are denied.
- File saves use native dialogs and require explicit user confirmation.
- Regex execution runs in a Worker with a timeout and bounded match count.

## Dependency updates

Dependencies are pinned in `package.json` and `package-lock.json`. When updating, run the full typecheck, lint, unit, E2E, and packaging checks. Review the licenses and release notes of new versions, and avoid dependencies that introduce network access or native code without a clear need.
