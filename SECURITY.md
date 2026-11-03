# Security Policy

## Supported Versions

The following versions of **Dark Theme** are currently supported with security, compatibility, and stability updates.

| Version | Supported |
| -------- | --------- |
| 1.0.x (latest release) | ✅ |
| < 1.0.0 | ❌ |

---

## Reporting a Vulnerability

If you discover a security vulnerability, privacy defect, or behavior that could negatively impact users or the extension, please report it responsibly.

### Before Reporting

Please ensure that:

- The issue is reproducible on standard web pages.
- You are using the latest supported version of **Dark Theme**.
- The issue is not caused by modified builds, unsupported browser forks, or conflicting third-party filter extensions.

### How to Report

You can report vulnerabilities through:

- **GitHub Issues:** [hamzabellouch/dark-theme-ex/issues](https://github.com/hamzabellouch/dark-theme-ex/issues) (for general non-sensitive bugs or compatibility queries)
- **Email Contact:** `hamzabellouchcontact@gmail.com` (for sensitive vulnerabilities, security disclosures, or exploit details)

When submitting a report, please include:

- Browser name and version (e.g., Chrome 130, Firefox 132, Edge 130, Brave 1.71)
- Operating system and version (e.g., Windows 11, macOS Sequoia, Ubuntu 24.04)
- **Dark Theme** package version (e.g., v1.0.0)
- Steps to reproduce the issue
- Target webpage URL where the issue occurred (if public)
- Screenshots, console error logs, or network inspector records (if available)
- A clear description of the potential security or privacy impact

### Response Policy

Security reports are reviewed as quickly as possible.

If a report is confirmed:

- The vulnerability will be investigated and patched promptly.
- A fix will be included in the next update release.
- Credit may be given to the reporter upon request.

If a report cannot be reproduced, lacks sufficient information, or is determined not to be a security issue, it will be closed with a clear explanation.

---

## Security & Architecture Notes

**Dark Theme** runs locally within your browser and is engineered according to strict client-side security principles:

- **Local Client-Side Execution:** All theme application logic, CSS rule parsing, and DOM mutations run strictly within local browser memory using Manifest V3 service workers (Chromium) and background event scripts (Firefox). No remote code execution (`eval`, `new Function`, external script injection, or remote CDN loading) is used, fully complying with Google Web Store and Mozilla Add-on security standards.
- **Isolated Shadow DOM Architecture:** The on-screen Apple Settings modal is mounted within a closed/isolated Shadow Root (`#smart-dark-mode-modal-host`). This ensures host webpage styles and malicious scripts cannot access, leak, or tamper with the extension's user interface.
- **Safe Media Query Interception (`MAIN` World):** The `content/page.js` script runs at `document_start` solely to transparently intercept `window.matchMedia('(prefers-color-scheme: ...)')`. It operates strictly in-memory without exposing browser credentials, modifying global JavaScript prototypes dangerously, or accessing session tokens.
- **Anti-Inversion Mathematical Protection:** High-precision CSS counter-inversion filters are applied directly to the modal host, ensuring that even when the root `<html>` document undergoes dark/light inversion, the extension UI retains its authentic colors without modifying host site scripts or injecting unauthorized inline scripts.
- **Non-Destructive Native Adaptation:** When activating native website themes (Tailwind, Bootstrap, Mantine, GitHub Primer, YouTube), the extension only toggles standard CSS classes and data attributes (`data-theme`, `data-bs-theme`, `color-scheme`). It never accesses cookies outside the necessary UI preferences (`PREF`, `li_theme`) and never intercepts secure user input, passwords, or credit card forms.
- **Secure Local State Storage:** `chrome.storage.local` is used exclusively to persist the user's mode preference (`'auto'`, `'on'`, `'off'`) and domain overrides in `siteModes` and `disabledSites`. No browsing history, page contents, visited URLs outside hostnames, or timestamps are ever stored.
- **Secure Cross-Origin Stylesheet Fetching:** Cross-origin stylesheets required for media query parsing are fetched securely by the background service worker using `{ credentials: 'omit' }` to prevent transmission of authentication cookies or session credentials.
- **Zero Background Telemetry:** The extension contains zero tracking SDKs, analytics beacons, telemetry collectors, or background network calls.

Users are encouraged to:

- Keep **Dark Theme** updated to the latest release.
- Install the extension only from the official repository ([hamzabellouch/dark-theme-ex](https://github.com/hamzabellouch/dark-theme-ex)) or verified store listings.
- Avoid installing modified, repackaged, or unofficial third-party builds.
- Report any unexpected behavior that could affect security or privacy.

Security, performance, and user privacy are foundational priorities for this project.
