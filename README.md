# Dark Theme

A professional, high-performance browser extension that enables dark mode across any website, featuring an Apple-inspired draggable settings modal and an intelligent **Native-First Theme Engine**—with seamless system theme synchronization, zero flash of white, isolated Shadow DOM styling, and comprehensive cross-browser support.

<img width="6000" height="3375" alt="dark-theme" src="https://github.com/user-attachments/assets/8a1e1eda-cd09-4982-8658-34cd9e54a602" />

Compatible with all major browsers: **Chrome, Brave, Edge, Opera, Vivaldi (Chromium-based)** and **Mozilla Firefox**.



### <a name="Features"></a> ⭐ Features

- **Smart Native-First Theme Engine:** Prioritizes official native website dark modes (Tailwind `.dark`, Bootstrap 5.3+ `data-bs-theme="dark"`, GitHub Primer, Mantine, DaisyUI, and Wikipedia Night) before falling back to custom filters.
- **Bidirectional Adaptation (Native Light & Dark):** Seamlessly toggles native dark themes when switching to Dark mode, and activates official native light themes when switching to Light mode on naturally dark websites.
- **Apple-Inspired Draggable Modal:** Click the toolbar icon to reveal a sleek, centered floating Settings modal that can be dragged freely anywhere across your screen with smooth mouse and touch tracking.
- **Three Core Theme Modes:**
  - **🖥️ Match System (Auto):** Automatically synchronizes in real time with your operating system and browser color scheme (`prefers-color-scheme`).
  - **☀️ Light:** Forces official native light styles or intelligent anti-glare light inversion.
  - **🌙 Dark:** Enforces native dark mode or a comfortable anti-glare dark filter.
- **One-Click Original Reset (Refresh Button):** Instantly restores any website to its original, untouched theme with a single click, recording the site in `disabledSites` so it remains pristine.
- **Anti-Inversion Protected Interface:** The draggable settings modal uses mathematical counter-inversion filters, guaranteeing it never appears inverted, washed out, or distorted when fallback filters are active.
- **Media & Avatar Color Restoration:** Preserves true natural colors for images, videos, canvas elements, badges, avatars, and emojis without dullness or nested double-inversion artifacts.
- **Code Block & Syntax Preservation:** Automatically detects and preserves syntax-highlighted code blocks, terminals, and pre-existing dark containers.
- **Zero Flash of White (`document_start`):** Scripts and baseline styles inject before DOM paint, eliminating blinding white flashes during navigation.
- **Transparent Media Query Interception:** Injects a lightweight `MAIN`-world handler (`page.js`) that intercepts `window.matchMedia('(prefers-color-scheme: ...)')` so modern web applications natively adopt your chosen mode.
- **SPA & Dynamic Navigation Support:** Retains user theme preferences smoothly across Single Page Application navigations (Next.js, React, Vue, YouTube, GitHub, Twitter).
- **Dual Browser Architecture (MV3):**
  - **Chromium:** Powered by Manifest V3 service worker lifecycle and declarative scripting.
  - **Mozilla Firefox:** Tailored Manifest V3 implementation with non-persistent Event Scripts and Gecko ID integration.
- **100% Local & Zero External Dependencies:** Operates entirely client-side in browser memory with zero tracking, telemetry, analytics, or remote server communications.



### <a name="RepositoryStructure"></a> 📁 Repository Structure

```text
Dark Theme/
│
├── chromium/          # Extension package for Chrome, Brave, Edge, Opera, Vivaldi
│   ├── background/
│   │   └── background.js     # Manifest V3 service worker handling action clicks & CORS CSS fetching
│   ├── content/
│   │   ├── content.js        # Core theme engine, DOM observers, and draggable Apple modal
│   │   ├── dark-theme.css    # Anti-glare palette, media restoration, and counter-inversion rules
│   │   └── page.js           # MAIN-world script intercepting matchMedia queries transparently
│   ├── icons/                # Extension toolbar and web store icons (16px, 32px, 48px, 128px)
│   ├── popup/
│   │   ├── popup.css         # Popup stylesheet fallback
│   │   ├── popup.html        # Settings popup HTML
│   │   └── popup.js          # Controller script for standalone popup
│   └── manifest.json         # Chromium Manifest V3 configuration (Service Worker)
│
├── firefox/           # Extension package for Mozilla Firefox
│   ├── background/
│   │   └── background.js     # Firefox background event script with internal URL safeguards
│   ├── content/
│   │   ├── content.js        # Core theme engine, DOM observers, and draggable Apple modal
│   │   ├── dark-theme.css    # Anti-glare palette, media restoration, and counter-inversion rules
│   │   └── page.js           # MAIN-world script intercepting matchMedia queries transparently
│   ├── icons/                # Extension toolbar and web store icons (16px, 32px, 48px, 128px)
│   ├── popup/
│   │   ├── popup.css         # Popup stylesheet fallback
│   │   ├── popup.html        # Settings popup HTML
│   │   └── popup.js          # Controller script for standalone popup
│   └── manifest.json         # Firefox Manifest V3 configuration (Gecko ID & Event Scripts)
│
├── .gitignore         # Prevents tracking of OS metadata, archives, and temporary files
├── LICENSE            # Apache License 2.0
├── PRIVACY_POLICY.md  # Privacy policy and local data handling guidelines (Bilingual)
├── README.md          # Project documentation and setup guide
└── SECURITY.md        # Security policy, architecture safeguards, and vulnerability reporting
```



### <a name="InstallationUsage"></a> ⚙️ Installation & Usage

### <a name="ForChromiumBasedBrowsers"></a> 🌐 For Chromium-Based Browsers (Chrome, Brave, Edge, Opera)

1. Open your Chromium-based browser and navigate to:
   - **Google Chrome / Brave / Opera:** `chrome://extensions/`
   - **Microsoft Edge:** `edge://extensions/`

2. Enable **Developer mode** (toggle located in the top-right corner).

3. Click **Load unpacked**.

4. Select the `chromium` directory:

```text
Dark Theme/chromium/
```

5. The **Dark Theme** icon will appear in your browser toolbar, ready for instant use.

### <a name="ForMozillaFirefox"></a> 🦊 For Mozilla Firefox

1. Open **Mozilla Firefox** and navigate to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**.
3. Select the `manifest.json` file inside the `firefox` folder:

```text
Dark Theme/firefox/manifest.json
```

4. The extension is now loaded as a temporary add-on in Firefox.

> [!NOTE]
> For permanent installation in Firefox, the extension package can be uploaded and signed through [addons.mozilla.org](https://addons.mozilla.org) as a self-distributed add-on to generate a signed `.xpi` file.



### <a name="HowToUse"></a> 🖱️ How to Use

1. Navigate to any website (e.g., Google, Wikipedia, GitHub, news outlets, or documentation sites).
2. Click the **Dark Theme** icon in your browser toolbar.
3. The Apple-styled Settings window will appear smoothly in the center of your active webpage.
4. **Choose Your Preferred Theme:**
   - **🖥️ Match System (Left button):** Automatically tracks your operating system's light/dark appearance.
   - **☀️ Light (Center button):** Forces native light colors or crisp light inversion.
   - **🌙 Dark (Right button):** Activates native website dark mode or comfort dark filtering.
5. **Move the Window:** Click and drag anywhere on the modal body to move it to any corner of your screen (works seamlessly with both mouse and touch input).
6. **One-Click Reset (Refresh Button):** Click the circular refresh icon (`🔄`) in the top-right header to instantly reset the website to its original, untouched theme.
7. **Dismiss the Modal:** Press the `Escape` key on your keyboard or click the close button (`✕`) in the header.



### <a name="Privacy & Safety"></a> 🛡️ Privacy & Safety

- **100% Local Processing:** All stylesheet parsing, native theme attribute detection, and visual filter calculations execute exclusively within local client memory. No webpage content, URLs, browsing history, or personal data are ever captured, logged, or transmitted externally.
- **Isolated Shadow DOM Styling:** The on-screen settings modal is encapsulated within a custom Shadow Root (`#smart-dark-mode-modal-host`), preventing host webpage stylesheets from bleeding into or corrupting the extension's UI.
- **Safe Attribute Mutation:** Modifies only standard layout attributes (`data-theme`, `color-scheme`, `.dark`) on the root element, preserving host page scripts and DOM integrity without breaking interactive page features.



### <a name="Copyright©2026"></a> Copyright © 2026

Thank you for engaging with us. For inquiries or collaboration, please contact:  
hamzabellouchcontact@gmail.com

Stay connected and follow us on:  
[WhatsApp](https://whatsapp.com/channel/0029Vb7MArw0LKZMpjjqOk2P) | [Facebook](https://facebook.com/hamzabellouch1) | [Instagram](https://instagram.com/hamzabellouch0) | [Twitter](https://twitter.com/hamzabellouch0) | [Telegram](https://t.me/hammzabellouch) | [LinkedIn](https://www.linkedin.com/in/hamzabellouch)
