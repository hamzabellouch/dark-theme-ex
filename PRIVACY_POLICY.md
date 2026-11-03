# Privacy Policy - Dark Theme

Last Updated: October 24, 2026


### 0. Rule 0: Disclaimer on Modified Builds, External Packages & Unofficial Forks:

- **Original Source Integrity:** This privacy policy, safety guarantees, and security features apply strictly and exclusively to the official, unmodified extension binaries and source code distributed directly through this official repository ([hamzabellouch/dark-theme-ex](https://github.com/hamzabellouch/dark-theme-ex)) and its verified official releases.
- **Zero Liability for Modified / External Builds:** We (the publisher and maintainer) assume **no responsibility or liability whatsoever** for any modified extensions, third-party forks, repackaged `.crx` / `.xpi` / `.zip` archives, unofficial distribution channels, or altered projects not originating directly from this official repository. Any installation or use of modified, tampered, or third-party builds is entirely at your own risk, and the publisher assumes no responsibility for any consequences, damages, security compromises, or data breaches that may occur.


### 1. Executive Summary & Overview:

Dark Theme is a lightweight, high-performance browser extension engineered to enable an eye-friendly dark mode across any website—featuring a smart **Native-First Theme Engine**, bidirectional dark/light switching, an Apple-inspired draggable settings modal, automatic operating system theme synchronization, and isolated Shadow DOM styling.

#### Core Privacy Commitment:
Dark Theme operates **100% locally on your device**. We do **not** collect, store, transmit, share, or sell any personal data, webpage content, browsing history, device identifiers, or URLs to external servers, analytics providers, or third parties.


### 2. Information Processed On-Device:

To deliver its core theme adaptation, media query synchronization, and floating settings interface, Dark Theme processes operations **strictly locally within your browser**:

- **Native Theme Detection & Framework Class Inspection:** When you visit a webpage, the extension queries the local root DOM and stylesheets to detect native dark mode support (such as Tailwind `.dark`, Bootstrap 5.3+ `data-bs-theme="dark"`, GitHub Primer, Mantine, DaisyUI, or `@media (prefers-color-scheme: dark)`). This analysis runs purely in memory on the client side.
- **In-Place Media Query Interception (`MAIN` World):** The extension intercepts `window.matchMedia('(prefers-color-scheme: ...)')` via a local client-side script (`page.js`) so modern web applications dynamically adopt the selected mode without reloading. No webpage variables or private user contexts are accessed.
- **Anti-Glare CSS Filtering & Media Restoration:** For websites without native dark modes, an anti-glare CSS inversion filter is applied to the root element. Images, videos, canvas elements, badges, avatars, and syntax-highlighted code blocks are counter-inverted locally to preserve their natural colors.
- **Local Domain Preference Storage:** Your selected theme mode (`'auto'`, `'on'`, `'off'`) and list of reset domains (`disabledSites`) are persisted locally via `chrome.storage.local`. No browsing history, page titles, or full URLs are ever saved.
- **Isolated Floating Settings Modal:** The on-screen Apple modal is rendered inside a decoupled Shadow Root (`#smart-dark-mode-modal-host`) to ensure complete visual isolation from the host website's styles.
- **Zero Cloud Processing & Immediate In-Memory Execution:** All style computations occur in local browser memory. No cached payloads or DOM snapshots remain after page navigation.
- **No Browsing Tracking:** The extension never monitors, records, logs, or analyzes your browsing activity, visited pages, or search history.


### 3. Permissions Used & Their Purposes:

Dark Theme adheres to the principle of least privilege and requests only the minimal permissions required for operation:

**A. Storage (`storage`)**
- **Purpose:** Saves your preferred global theme mode (`'auto'`, `'on'`, `'off'`) and per-domain preferences locally on your device so settings persist across browser sessions.

**B. Active Tab (`activeTab`)**
- **Purpose:** Grants temporary permission to communicate with the active webpage tab when you click the extension toolbar icon to open or toggle the draggable settings modal.

**C. Scripting (`scripting`)**
- **Purpose:** Injects content scripts and baseline stylesheet rules dynamically into pre-existing tabs if the extension is reloaded or updated during an active browsing session.

**D. Host Permissions (`<all_urls>`)**
- **Purpose:** Enables the extension to apply dark mode, detect native frameworks, and parse media queries across all websites you choose to browse.

**E. Browser Specific Settings (Firefox Gecko ID: `dark-theme@antigravity.extensions`)**
- **Purpose:** Required by Mozilla Firefox for extension identification, event script execution, and Manifest V3 compatibility (Firefox 120+).


### 4. Safety & Content Handling Policy:

Dark Theme complies strictly with modern browser security standards:

- **Strict Local Isolation:** The extension executes exclusively within the local browser runtime. No remote scripts (`eval`, remote script injection, or external CDN dependencies) are ever loaded or executed.
- **Non-Destructive DOM Mutation:** Modifies only presentation-level CSS classes, stylesheets, and standard data attributes (`data-theme`, `color-scheme`). The extension never modifies form inputs, passwords, authentication tokens, or payment details.
- **Secure Cross-Origin Stylesheet Fetching:** Cross-origin stylesheets required for media query parsing are fetched by the background worker using `{ credentials: 'omit' }` to ensure zero user cookies or session identifiers are transmitted.
- **Zero Data Exfiltration:** The extension possesses no background API endpoints, telemetry servers, or outbound network channels.


### 5. Data Sharing, Analytics & Advertising:

- **No Data Sharing:** Zero user data, webpage contents, or browsing information leaves your browser.
- **No Third-Party Analytics / Telemetry:** Dark Theme contains no tracking SDKs, Google Analytics, telemetry beacons, or behavioral monitoring tools.
- **No Advertisements:** Dark Theme does not inject, display, or monetize advertisements of any kind.


### 6. Data Retention & Lifecycle:

- **Zero Data Retention:** Because Dark Theme does not collect or log personal data, browsing history, or user activity, there is no user data retained on any external server or database.
- **Instant Local Deletion:** Clicking the **Reset (Refresh)** button on any website instantly removes that site's stored preference from `chrome.storage.local`.
- **Complete Removal:** Uninstalling or disabling Dark Theme instantly ceases all script execution and completely deletes all stored preferences and extension files.


### 7. Managing Permissions & User Rights:

You maintain full control over Dark Theme. You may disable or remove the extension at any time via your browser settings:

- **Chromium Browsers (Chrome, Edge, Brave, Opera, Vivaldi):** Navigate to `chrome://extensions/` (or `edge://extensions/`), locate **Dark Theme**, and toggle it off or click **Remove**.
- **Mozilla Firefox:** Navigate to `about:addons` > **Extensions**, locate **Dark Theme**, and choose **Disable** or **Remove**.


### 8. Contact & Support:

If you have any questions, suggestions, or concerns regarding this Privacy Policy or the security of Dark Theme, please contact:  
**Email:** hamzabellouchcontact@gmail.com  
**GitHub:** [https://github.com/hamzabellouch/dark-theme-ex](https://github.com/hamzabellouch/dark-theme-ex)


-------------------------------------------



# سياسة الخصوصية - Dark Theme

آخر تحديث: ٢٤ أكتوبر ٢٠٢٦


### ٠. القاعدة رقم ٠: إخلاء المسؤولية عن الإضافات المعدلة والحزم الخارجية والمشاريع المشتقة:

* **سلامة المصدر الأصلي:** تنطبق سياسة الخصوصية، وضمانات الأمان، والميزات المذكورة في هذه الوثيقة حصرياً وصراحةً على الإصدارات الرسمية غير المعدلة من الإضافة والشفرة المصدرية المنشورة مباشرة عبر هذا المستودع الأصلي المعتمد ([hamzabellouch/dark-theme-ex](https://github.com/hamzabellouch/dark-theme-ex)) وصفحة إصداراته الرسمية فقط.
* **عدم تحمل المسؤولية عن النسخ المعدلة أو الخارجية:** نحن (الناشر والمطور) **لا نتحمل أي مسؤولية قانونية أو أمنية أو تقنية** عن تثبيت أو استخدام أي إضافات معدلة، أو حزم خارجية (`.crx` / `.xpi` / `.zip`)، أو نسخ مُعاد تجميعها، أو مشاريع مشتقة ومعدلة لا تنتمي لهذا المستودع الأصلي. كل ما ينتج عن استخدام أو تثبيت نسخ خارجية أو معدلة (من فقدان بيانات، أو ثغرات أمنية، أو برمجيات خبيثة، أو أي أضرار ناجمة) يقع بالكامل على عاتق المستخدم وحده دون أدنى مسؤولية على الناشر.


### ١. الملخص التنفيذي والنظرة العامة:

إضافة Dark Theme هي إضافة متصفح احترافية، فائقة الأداء، صُممت لتوفير وضع مظلم مريح للعينين على أي موقع ويب—معتمدة على محرك ذكي يمنح الأولوية للثيمات الرسمية المدمجة في المواقع (**Native-First Theme Engine**)، مع إمكانية التبديل ثنائي الاتجاه، ونافذة إعدادات عائمة وقابلة للسحب مستوحاة من نظام Apple، وتزامن تلقائي فوري مع ثيم نظام التشغيل، وتصميم معزول تماماً عبر تقنية Shadow DOM.

#### الالتزام الأساسي بالخصوصية:
تعمل إضافة Dark Theme **بنسبة ١٠٠٪ محلياً داخل متصفحك**. نحن **لا نجمع**، ولا نخزن، ولا ننقل، ولا نشارك، ولا نبيع أي بيانات شخصية، أو محتوى صفحات، أو سجل تصفح، أو معرفات أجهزة، أو عناوين مواقع (URLs) إلى أي خوادم تحليلات خارجية أو أطراف ثالثة.


### ٢. المعلومات والعمليات التي تتم معالجتها محلياً:

لأداء وظيفتها الأساسية في تفعيل الوضع الليلي وتعديل التنسيقات وعرض نافذة الإعدادات، تقوم إضافة Dark Theme بالعمليات التالية **محلياً وحصرياً داخل متصفحك**:

* **اكتشاف الثيمات الأصلية وفحص فئات أطر العمل:** عند زيارة أي موقع، تفحص الإضافة محلياً شجرة الـ DOM وقواعد الـ CSS لاكتشاف ما إذا كان الموقع يدعم الوضع المظلم تلقائياً (مثل Tailwind `.dark`، و Bootstrap 5.3+ `data-bs-theme="dark"`، و GitHub Primer، و Mantine، و DaisyUI، و Wikipedia Night). تتم هذه العملية بالكامل داخل الذاكرة المؤقتة للمتصفح.
* **اعتراض استعلامات الوسائط محلياً (`MAIN` World):** تعترض الإضافة استعلامات `window.matchMedia('(prefers-color-scheme: ...)')` عبر سكربت عميل خفيف (`page.js`) حتى تتجاوب تطبيقات الويب الحديثة مع المظهر المحدد تلقائياً دون إعادة تحميل الصفحة.
* **فلتر الحماية البصرية واستعادة الألوان الطبيعية:** للمواقع التي لا تدعم الوضع الليلي الأصلي، يتم تطبيق فلتر مريح للعينين مع استعادة ألوان الصور، والفيديوهات، والشارات، والأيقونات الرمزية، وكتل الأكواد البرمجية المظللة حتى لا تظهر باهتة أو مشوهة.
* **تخزين محلي لتفضيلات المواقع فقط:** تحتفظ الإضافة فقط باختيارك للوضع المفضل (`'auto'` أو `'on'` أو `'off'`) وقائمة المواقع المستثناة (`disabledSites`) في التخزين المحلي `chrome.storage.local`. لا يتم حفظ أي روابط كاملة أو سجلات تصفح.
* **نافذة إعدادات عائمة ومعزولة (Shadow DOM):** يتم بناء نافذة الإعدادات العائمة داخل جذر Shadow Root مستقل (`#smart-dark-mode-modal-host`) لضمان عدم تداخل أكواد وتنسيقات المواقع مع واجهة الإضافة.
* **انعدام المعالجة السحابية والتفريغ الفوري:** تجري كافة العمليات داخل ذاكرة الجهاز المحلية (RAM)، ولا تبقى أي مراجع أو بيانات بعد مغادرة الصفحة.
* **عدم تتبع نشاط التصفح:** الإضافة لا ترصد، ولا تسجل، ولا تحلل المواقع التي تزورها أو أوقات استخدامك لها.


### ٣. الأذونات المستخدمة وأغراضها:

تلتزم Dark Theme بمبدأ الحد الأدنى من الصلاحيات ولا تطلب إلا الأذونات الضرورية لعملها:

**أ. التخزين المحلي (`storage`)**
* **الغرض:** حفظ اختيارك للثيم المفضل (`auto` أو `on` أو `off`) وتفضيلات كل موقع محلياً على جهازك لضمان ثبات اختيارك عبر جلسات التصفح.

**ب. التبويب النشط (`activeTab`)**
* **الغرض:** منح صلاحية مؤقتة للتواصل مع التبويب النشط عند النقر على أيقونة الإضافة لفتح أو إغلاق نافذة الإعدادات العائمة.

**ج. السكربتات البرمجية (`scripting`)**
* **الغرض:** حقن سكربتات المحتوى وقواعد التنسيق ديناميكياً داخل التبويبات المفتوحة مسبقاً في حال تم تحديث الإضافة أثناء التصفح.

**د. أذونات النطاقات المضيفة (`<all_urls>`)**
* **الغرض:** تمكين الإضافة من تطبيق الوضع الليلي وفحص الثيمات الأصلية على أي موقع ويب تقوم بتصفحه.

**هـ. إعدادات فايرفوكس الخاصة (Gecko ID: `dark-theme@antigravity.extensions`)**
* **الغرض:** مطلوب من قبل متصفح Mozilla Firefox لتعريف الإضافة وضمان توافقيتها مع مواصفات Manifest V3 (إصدار 120 فما فوق).


### ٤. سياسة الأمان والتعامل مع المحتوى:

تلتزم إضافة Dark Theme بالمعايير الصارمة لأمان المتصفحات:

* **العزل المحلي التام:** تعمل الإضافة حصرياً داخل بيئة المتصفح المحلية. لا يتم تنزيل أو تنفيذ أي سكربتات أو أكواد برمجية خارجية (`eval` أو روابط CDN خارجية).
* **تعديل آمن ومحدد للواجهة:** تعدل الإضافة فقط الفئات التنسيقية وسمات العرض (`data-theme` و `color-scheme`). لا تصل الإضافة ولا تتداخل إطلاقاً مع حقول الإدخال، أو كلمات المرور، أو رموز المصادقة، أو بيانات الدفع.
* **جلب آمن لملفات التنسيق الخارجية:** يتم جلب ملفات الـ CSS الخارجية لقراءة استعلامات الوسائط عبر خاصية `{ credentials: 'omit' }` لضمان عدم إرسال أي كوكيز أو جلسات للمستخدمين.
* **انعدام تسريب البيانات:** لا تحتوي الإضافة على أي خوادم أو قنوات اتصال خارجية، ولا تقوم بأي طلبات HTTP/HTTPS لخوادم تتبع خارجية.


### ٥. مشاركة البيانات والتحليلات والإعلانات:

* **عدم مشاركة البيانات:** لا تغادر أي بيانات أو معلومات تصفح جهازك على الإطلاق.
* **عدم وجود تحليلات أو تتبع من جهات خارجية:** لا تحتوي إضافة Dark Theme على أي مكتبات تتبع، أو Google Analytics، أو خدمات Telemetry، أو أدوات رصد سلوكي.
* **خالية تماماً من الإعلانات:** لا تعرض الإضافة أو تحقن أو تروّج لأي نوع من الإعلانات التجارية.


### ٦. الاحتفاظ بالبيانات ودورة حياتها:

* **عدم الاحتفاظ بالبيانات:** نظراً لأن إضافة Dark Theme لا تجمع ولا تسجل أي بيانات شخصية أو سجلات تصفح، فإنه لا توجد أي بيانات للمستخدم يتم الاحتفاظ بها على أي خوادم أو قواعد بيانات خارجية.
* **الحذف المحلي الفوري:** النقر على زر **إعادة التعيين (Refresh)** داخل أي موقع يحذف تفضيل ذلك الموقع فوراً من التخزين المحلي `chrome.storage.local`.
* **الحذف الكامل:** يؤدي تعطيل أو إلغاء تثبيت إضافة Dark Theme إلى إيقاف كافة السكربتات فوراً وحذف جميع الإعدادات والملفات المخزنة بشكل دائم.


### ٧. إدارة الأذونات وحقوق المستخدم:

تحتفظ بالتحكم الكامل في إضافة Dark Theme، ويمكنك تعطيلها أو إزالتها في أي وقت من خلال إعدادات المتصفح:

* **متصفحات كروميوم (Chrome، Edge، Brave، Opera، Vivaldi):** توجه إلى `chrome://extensions/` (أو `edge://extensions/`)، ثم ابحث عن **Dark Theme** وقم بإيقاف تفعيلها أو الضغط على **إزالة (Remove)**.
* **متصفح موزيلا فايرفوكس (Firefox):** توجه إلى `about:addons` ثم قسم **الملحقات (Extensions)**، وابحث عن **Dark Theme** واختر **تعطيل (Disable)** أو **إزالة (Remove)**.


### ٨. التواصل والدعم:

إذا كانت لديك أي أسئلة أو استفسارات أو ملاحظات بخصوص سياسة الخصوصية هذه أو أمان إضافة Dark Theme، يُرجى التواصل معنا عبر:  
**البريد الإلكتروني:** hamzabellouchcontact@gmail.com  
**مستودع GitHub:** [https://github.com/hamzabellouch/dark-theme-ex](https://github.com/hamzabellouch/dark-theme-ex)
