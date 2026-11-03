# Chrome Web Store Listing & Submission Guide

This document contains all metadata, permissions justifications, privacy disclosures, and submission details required by the Chrome Developer Dashboard and Firefox Add-on Developer Hub for **Dark Theme**.

---

## 1. Store Metadata

- **Extension Name**: Dark Theme
- **Version**: 1.0.0
- **Manifest Version**: 3
- **Category**: Accessibility / Productivity
- **Primary Language**: English (United States)
- **Supported Hosts**: `<all_urls>`

### Short Description (Max 132 characters)
> Enable dark mode on any website with smart native-first detection, system sync, and an Apple-inspired draggable settings modal.

---

### Detailed Description (Full Store Listing)

```markdown
Dark Theme enables a clean, eye-friendly dark mode across any website. Featuring an intelligent Native-First Theme Engine, an Apple-inspired draggable floating settings window, and seamless real-time system synchronization.

⚡ SMART NATIVE-FIRST THEME ENGINE:
Unlike conventional dark mode extensions that blindly invert every website, Dark Theme searches for official built-in dark modes first:
• Detects and triggers native dark themes across popular frameworks: Tailwind CSS (.dark), Bootstrap 5.3+ (data-bs-theme="dark"), GitHub Primer, Mantine, DaisyUI, and Wikipedia Night.
• Bidirectional adaptation: Activates native dark mode when Dark is selected, and restores official native light styles when Light is selected.
• Falls back smoothly to an anti-glare, eye-comfort dark filter only on websites without native dark mode support.

🍏 APPLE-INSPIRED DRAGGABLE SETTINGS MODAL:
• Click the extension toolbar icon on any page to open a floating Apple-styled Settings window.
• Grab and drag the window anywhere across your screen using smooth mouse or touch input.
• Isolated inside a custom Shadow DOM to ensure website styles never interfere with the extension UI.
• Anti-Inversion Protected: Mathematical counter-inversion filters guarantee the modal never appears inverted or washed out.
• Quick dismiss with the Escape key or header close button.

🌟 THREE CORE THEME MODES:
1. 🖥️ Match System (Auto): Real-time synchronization with your operating system and browser scheme (prefers-color-scheme).
2. ☀️ Light: Forces official native light styles or intelligent anti-glare light inversion.
3. 🌙 Dark: Enforces native dark mode or comfortable anti-glare dark inversion.

🎨 COLOR & MEDIA RESTORATION:
• Restores true natural colors for images, videos, canvas elements, badges, and avatars.
• Preserves syntax-highlighted code blocks, pre elements, terminals, and pre-existing dark containers.
• Softens harsh glowing box shadows and text halos for ultimate eye comfort during late-night browsing.

🔄 ONE-CLICK ORIGINAL RESET:
• Click the circular Refresh icon (🔄) in the modal header to instantly restore any website to its original, untouched theme.
• Remembers your reset preference so the site remains untouched across visits until you choose otherwise.

🚀 PERFORMANCE & SPA COMPATIBILITY:
• Zero Flash of White: Scripts and stylesheets inject at document_start before DOM paint.
• Transparent matchMedia Interception: Intercepts media queries in the MAIN world so modern web applications (YouTube, Twitter, GitHub) adapt dynamically without page reloads.
• Full SPA support: Retains your chosen theme across Next.js, React, Vue, and YouTube navigation.

🔒 PRIVACY FIRST:
• 100% Local: All style computations and DOM queries run purely inside your local browser memory.
• No tracking.
• No analytics.
• No advertisements.
• Zero data collection. No personal data, URLs, or browsing history are ever transmitted.
```

---

## 2. Permissions Justifications (Required for Review Team)

Chrome Web Store reviewers require a clear, specific, plain-English justification for each declared permission:

| Permission / Host | Specific Justification for Chrome Web Store Reviewers |
| :--- | :--- |
| `storage` | Used exclusively to save the user's preferred theme mode (`auto`, `on`, `off`) and per-site custom override settings locally on their device. |
| `activeTab` | Used to communicate with the current active tab when the user clicks the extension action icon to open or toggle the on-screen Apple Settings modal. |
| `scripting` | Used to inject content scripts and baseline styles dynamically into pre-existing tabs if the extension is reloaded or updated during an active browsing session. |
| `<all_urls>` | Required to inspect DOM theme classes, parse media queries, and apply eye-comfort dark mode styles across any website the user chooses to browse. |

---

## 3. Privacy & Data Handling Disclosures

Fill in the **Privacy Practices** tab in the Developer Dashboard as follows:

- **Single Purpose Statement**:
  > Enable dark mode across any website using native website themes or comfortable fallback filters, with real-time system theme synchronization and an on-screen floating settings window.
- **Does this extension collect or transmit user data?**: **NO**
- **Data Usage Checkboxes**: Uncheck all data categories (No Personally Identifiable Information, No Health Information, No Financial Information, No Authentication Information, No Personal Communications, No Location, No Web History).
- **Certification Statements**:
  - [x] I do not sell user data to third parties.
  - [x] I do not use or transfer user data for purposes unrelated to the item's single purpose.
  - [x] I do not use or transfer user data to determine creditworthiness or for lending purposes.

---

## 4. Packaging & Publishing Checklist

- [x] Manifest V3 compliance verified for Chromium (`chromium/`) and Firefox (`firefox/`).
- [x] Clean circular icons provided in 16×16, 32×32, 48×48, and 128×128 dimensions.
- [x] Anti-inversion protection verified on modal host.
- [x] `.gitignore` configured to prevent OS metadata, credentials, and archive leakage.
- [x] Dual-browser build structure ready for ZIP packaging and upload.
