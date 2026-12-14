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
