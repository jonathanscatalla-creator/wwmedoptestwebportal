# WWME Philippines Web Portal (Diocese of Parañaque) — Architecture V2 Handoff

## Core Stack & Boundaries
- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript 5 + Tailwind CSS 4 + Radix UI + Zustand 5.
- **Auth & Real-Time Data:** Firebase Auth + Cloud Firestore (`iconic-summit-9dtd0`, named DB `ai-studio-wwmedoptestwebpo-1a17df35-d0f9-44f5-aa35-1017a07af89a`) with RA 10173 PII isolation in `firestore.rules`.
- **Google Sheets Registration Sync:** Public `/apply` sign-ups and Pillar 1 batch pushes write exclusively to **WWME DOP Master Directory → `Form responses 1`** (22-col `A:V`) using `USER_ENTERED` (native Sheets dates + formula/phone sanitization) via Service Account (`GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`), with `/api/sheets/health` restricted to ZET & Pillar 1.
- **4-Mode Responsive Shell:** `ScreenAdaptationProvider` uses hardware screen dimensions and `screen.orientation.type` (ignoring dynamic `innerHeight` / `visualViewport` scroll jitter), paired with `min-h-svh`, `overflow-x-clip`, and `overflow-anchor: none` across **Desktop**, **Tablet Landscape**, **Tablet Portrait**, and **Phone Portrait**.
- **Brand & Pastoral Standards:** Montserrat typography, lowercase `h1`, WWME palette (`#CB333B`, `#F0B323`, `#00A3AD`, `#53565A`, `#FAF9F6`), `>= 44x44px` tap targets, `❤️` between couple names, and strict zero-persistence Sacred Space for 10/10 Dialogue.

## Recent Architecture Updates

### 2026-12-14 — Daily 10/10 Dialogue: Automatic Vocation Detection (Manual Toggle Removed)
- Replaced the manual **For Couples / Priests & Religious** segmented toggle with automatic vocation detection via `detectDefaultDialogueVocation(myProfile, activeRole)` in `src/lib/dialogue-questions.ts` across:
  1. The embedded **Daily 10/10 Dialogue Question** Bento widget (`src/components/portal/DailyDialogueGeneratorCard.tsx`) in all 4 screen modes (Desktop, Tablet Landscape, Tablet Portrait, Phone Portrait).
  2. The full **Daily 10/10 Dialogue (Sacred Space)** Radix UI modal (`src/components/portal/DialogueGeneratorModal.tsx`).
  3. The standalone `/dialogue` Sacred Space page (`src/app/dialogue/page.tsx`).
- **Detection logic:** Automatically selects the `religious` prompt pool when `activeRole === 'zet_priest'` (or any priest/clergy/religious test role) or when the active profile is `clergy_religious` (`entityType`, `religiousTitle`, or `religiousVocation`), and selects the `couple` prompt pool for couple profiles and `zet_couple` / couple test roles.
- **UI & Legibility:** Reclaimed vertical space in Phone/Tablet Portrait widgets so more of the daily prompt displays cleanly without early truncation (`line-clamp-5 sm:line-clamp-none`), and replaced the separate toggle row with a subtle, non-interactive `Sacred Space · For Couples` / `Sacred Space · For Priests & Religious` header indicator.
- **React 19 Safety:** Aspect filter selection derives `effectiveSelectedAspect` without synchronous `setState` inside `useEffect`, preserving zero-persistence Sacred Space boundaries.

### 2026-12-14 — Refined Weekend Admin Report Builder (Mobile Accordion + Desktop Split-Pane)
- Built `src/components/weekend/WeekendAdminReportBuilderModal.tsx` and `src/lib/weekend-admin-report-firestore.ts` around the real-world WWME Weekend reporting workflow:
  - **Primary Author & Collaborative Inputs:** Auto-identifies the assigned **Admin Presenting Couple** (`❤️` formatted via `formatCoupleName`) and supports attributed inputs from **Presenting Couple 2**, **Presenting Couple 3**, and the **Presenting Priest** (direct entry or logged on their behalf), tracked in a live **Team Input Status Bar**.
  - **Strict Financial Isolation:** Sponsorship counts (Step 1) and the Pillar 4 Financial Handoff summary (Step 4 & Live Preview) are visible strictly to `pillar_weekend`, `pillar_structure_finance`, `zet_couple`, and `zet_priest` — completely hidden from Presenting Couples and Presenting Priests (including the Admin Presenting Couple).
  - **Adaptive UX ("Capture on Mobile, Polish on Laptop"):**
    - **Phone Portrait & Tablet Portrait:** Non-blocking amber capture banner with `Copy Report Link` (`?weekendId=...&builder=1`), collapsible 4-step accordion (Step 1 expanded by default), 2-col stat chips, full-width `min-h-[110px]` textareas, and sticky bottom action bar.
    - **Desktop & Tablet Landscape:** 2-column split-pane (`grid-cols-12`: `col-span-7` 4-step editor + `col-span-5` Live Formatted Report Preview with `Print / Export PDF` via `@media print`).
  - **Firestore Multi-Stage Schema (`ai-studio-wwmedoptestwebpo-1a17df35-d0f9-44f5-aa35-1017a07af89a`):**
    - `weekendAdminReports/{weekendId}`: `status` (`'draft' | 'submitted_by_admin_couple' | 'archived'`), `adminCoupleId`, `teamInputs`, narrative fields, `updatedAt`, `updatedBy` (auto-saved via `onBlur` + debounced `setDoc` with `onSnapshot` live sync and localStorage fallback).
    - `pastWeekends/{weekendId}`: auto-populated summary when Pillar 1 / ZET clicks **Verify & Archive**.
    - `auditLogs/{id}`: immutable SHA-256 hash-chained archival entry (`buildAuditHashPayload` + `sha256Hex`).

### 2026-12-15 — Phone-Portrait Above-the-Fold Modal Compaction Standard
- **Standardized Slim Modal Chrome (`UniversalCardModal`, `MobileQuickGlanceModal`, `AdaptiveWidgetCard`, `StatCard`):**
  - Tightened Phone Portrait (`< 640px`) headers (`px-4 py-2.5`, `leading-tight`, `line-clamp-1` subtitles), body padding (`px-4 py-3`), and footers (`px-4 py-2.5`), while preserving `>= 44×44px` touch targets on close (`×`) and primary footer CTAs, `max-h-[90svh]`, and `z-[60]`/`z-[61]` layering above navigation bars.
  - Added `headerRight` and `hideSubtitleOnPhone` props to `UniversalCardModal` (`src/components/ui/UniversalCardModal.tsx`).
- **Daily 10/10 Dialogue (Sacred Space) Modal (`src/components/portal/DialogueGeneratorModal.tsx`):**
  - Placed the **Dialect selector** inline in the top-right header next to `×` (`h-8 px-2.5 text-xs`), omitted the redundant multi-line WEDS subtitle on Phone Portrait, compressed the 3-mode switcher (`365-Day Feast`, `90-Day Journey`, `Random`) into a single `h-8` segmented row, and slimmed `< Prev | Date | Next >` into a single `h-8` horizontal bar.
  - Moved `Copy`, `10m Timer`, and `Guidelines` (expandable WEDS + abbreviations) into a compact chip row inside the quote card so the **Daily Liturgical Companion** question is immediately visible above the fold on phone screens, paired with a sticky `Start Dialogue Session` footer CTA.

