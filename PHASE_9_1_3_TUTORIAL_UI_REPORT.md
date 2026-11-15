# SECTOR 17 — PHASE 9.1.3 REPORT
## TUTORIAL OVERLAY, SPOTLIGHT & INTERACTIVE UI IMPLEMENTATION

**Project:** SECTOR 17 — NASA Space Apps Challenge 2026  
**Mission:** EXPEDITION-V — THE EUROPA SURVEY  
**Spacecraft:** AETHON  
**Repository:** `C:\Users\Aadhil\SECTOR 17`  
**Branch:** `feature/simulation-core`  
**Status:** COMPLETE & VERIFIED

---

## 1. EXECUTIVE SUMMARY

Phase 9.1.3 delivered the visual, interactive interface layer for the SECTOR 17 interactive tutorial system. Building directly upon the architecture, state machines, persistence engines, and 15-chapter Mission Handbook data established in Phase 9.1.2, this phase implemented an aerospace-grade HUD overlay and instructional training system.

The tutorial interface acts strictly as an instructional guide over the live simulation. In adherence to architectural constraints, it **never** triggers mission actions or advances spacecraft state on behalf of the player. All user controls highlighted by the tutorial spotlight remain genuinely interactive through a 4-panel viewport scrim architecture.

### Key Milestones Achieved:
1. **Four-Panel Cutout Spotlight (`TutorialSpotlight.tsx`):** Computes bounding rects for dynamic DOM targets, creating a dark charcoal scrim around the target while leaving the target region completely free of overlay DOM nodes (`pointer-events: none` on framing brackets). Users can natively click, hover, and operate highlighted spacecraft controls.
2. **Dynamic Directive Dialog (`TutorialDialog.tsx`):** Floating aerospace card with expandable technical briefings, action requirements badges, skip/exit controls, and a reactive `NEXT STEP` button that remains locked until the user performs the required spacecraft action.
3. **Step & Module Progress Bar (`TutorialProgressBar.tsx`):** Compact HUD progress tracker displaying active module indicator, completed/total steps, and visual segment ticks.
4. **Master Overlay Controller (`TutorialOverlay.tsx`):** Coordinates spotlight positioning, auto-scroll centering, resize/scroll listeners, route synchronicity, and verification engine bindings. Renders `null` when the tutorial is inactive.
5. **Floating HUD Button & Menu (`TutorialHUDButton.tsx`):** Fixed bottom-right persistent HUD trigger `[ ? TUTORIAL / HANDBOOK ]` with quick popover menu, resume/pause states, and hotkeys (`?`, `h`/`H`, `Escape`).
6. **15-Chapter Mission Handbook Modal (`MissionHandbookModal.tsx`):** Interactive modal reader featuring category filtering, instant live search across titles/content/citations, LaTeX formula blocks, and NASA technical provenance badges.
7. **Router Layout Integration (`RootTutorialLayout.tsx`):** Embedded as a pathless root layout in `src/router/index.tsx`, allowing `TutorialProvider` to seamlessly consume both `SimulationProvider` and React Router's `useLocation()` without re-rendering screens or disrupting route guards.
8. **100% Test Pass Rate & Zero Regressions:** 3 new UI test suites added (18 tests). Full suite: **62 test files, 705 tests passed**, 0 failures. Production build completed cleanly in under 1 second.

---

## 2. ARCHITECTURE & COMPONENT IMPLEMENTATION

```
┌────────────────────────────────────────────────────────────────────────┐
│ App.tsx: <SimulationProvider>                                         │
│   └─ RouterProvider: <RootTutorialLayout>                             │
│        ├─ <TutorialProvider>                                          │
│        │    ├─ <Outlet /> (Active Screen: MainMenu / Workshop / etc.) │
│        │    ├─ <TutorialOverlay />                                    │
│        │    │    ├─ <TutorialSpotlight />                             │
│        │    │    │    └─ 4-Panel Scrim + Glowing Corner Reticles      │
│        │    │    └─ <TutorialDialog />                                │
│        │    │         ├─ Directive / Instruction                      │
│        │    │         ├─ <TutorialProgressBar />                      │
│        │    │         ├─ Collapsible Deep Technical Context           │
│        │    │         └─ Action Verification Status & Action Controls │
│        │    ├─ <TutorialHUDButton /> (Persistent Launcher & Popover)  │
│        │    └─ <MissionHandbookModal /> (Searchable 15-Chapter Reader)│
└────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Four-Panel Non-Blocking Spotlight (`TutorialSpotlight.tsx`)
- **Location:** `src/features/tutorial/components/TutorialSpotlight.tsx`
- **Challenge:** Traditional single-element backdrop overlays with `box-shadow` or SVG cutouts frequently intercept clicks, disabling buttons or dropdowns behind them.
- **Solution:** Four solid translucent backdrop divs (`top`, `bottom`, `left`, `right`) frame the target rect, leaving the target region as open DOM space. Glowing cyan/amber corner brackets (`pointer-events: none`) render over the perimeter without capturing pointer events.
- **Dynamic Tracking:** Listens to `window.addEventListener('resize')` and `window.addEventListener('scroll', { capture: true })` with `requestAnimationFrame` debouncing to keep the reticle locked to moving elements.

### 2.2 Floating Directive Dialog (`TutorialDialog.tsx`)
- **Location:** `src/features/tutorial/components/TutorialDialog.tsx`
- **Smart Placement:** Automatically calculates screen coordinates based on target rect position (placing dialog below, above, or centered depending on viewport bounds).
- **Instructional Typography:** Warm ivory `#F0EDE6` card, dark charcoal backdrop `#0A0D12`, IBM Plex Mono badges and telemetry text, Barlow Condensed headers.
- **Action Gating:** When `step.actionRequired` is `true`, the `NEXT STEP` button is disabled with an amber `[ ACTION REQUIRED ]` badge until the step verification engine confirms the required user action has occurred in the simulation runtime.
- **Technical Context:** Collapsible `[ + TECHNICAL CONTEXT ]` drawer providing NASA scientific background, equations, and engineering rationale for the step.

### 2.3 Progress Indicator (`TutorialProgressBar.tsx`)
- **Location:** `src/features/tutorial/components/TutorialProgressBar.tsx`
- **Features:** Segmented visual ticks representing each step in the active module. Shows current module number, module title, and step fraction (e.g. `STEP 3/6`).

### 2.4 Ambient Overlay Coordinator (`TutorialOverlay.tsx`)
- **Location:** `src/features/tutorial/components/TutorialOverlay.tsx`
- **Features:** Mounts conditionally only when `isActive && currentStep`. Finds the DOM element matching `currentStep.targetElementSelector` (or `[data-tutorial-id="..."]`). Handles smooth auto-scrolling into view (`scrollIntoView({ behavior: 'smooth', block: 'center' })`).

### 2.5 HUD Floating Button & Menu (`TutorialHUDButton.tsx`)
- **Location:** `src/features/tutorial/components/TutorialHUDButton.tsx`
- **HUD Trigger:** Fixed to bottom-right (`z-index: 45`). Clicking toggles a quick popover menu allowing the user to:
  - Start or resume training
  - Pause active tutorial
  - Open the Mission Handbook directly
  - Reset tutorial progress
- **Hotkeys:**
  - `?` or `Shift+/`: Toggles the tutorial popover menu.
  - `h` or `H`: Opens the Mission Handbook directly from anywhere.
  - `Escape`: Closes open popovers or modals.

### 2.6 Mission Handbook Reader Modal (`MissionHandbookModal.tsx`)
- **Location:** `src/features/tutorial/components/handbook/MissionHandbookModal.tsx`
- **Features:**
  - Categorized sidebar: Systems Engineering, Trajectory & Flight Dynamics, Mission Operations & DSN, Europa Science & Biosignatures.
  - Live instant search across article titles, summaries, sections, and NASA references.
  - Markdown-style reader with KaTeX/monospace equation blocks, numbered step procedures, and citations (NASA SP-8000 series, JPL D-22123, Europa Clipper EIS/MASPEX).
  - Fully accessible with `aria-modal="true"`, focus trap, and keyboard shortcuts.

### 2.7 Router Integration (`RootTutorialLayout.tsx`)
- **Location:** `src/router/RootTutorialLayout.tsx` & `src/router/index.tsx`
- **Design Pattern:** Nested pathless route wrapping all primary routes:
  ```tsx
  {
    element: <RootTutorialLayout />,
    children: [
      { path: '/', element: <MainMenuScreen /> },
      { path: '/missions', element: <MissionSelectionScreen /> },
      { path: '/workshop', element: <SpacecraftWorkshopScreen /> },
      { path: '/trajectory', element: <TrajectoryPlannerScreen /> },
      { path: '/operations', element: <MissionOperationsScreen /> },
      { path: '/debrief', element: <MissionDebriefScreen /> },
      ...
    ]
  }
  ```
- **Benefit:** `TutorialProvider` resides inside the React Router context (enabling route listener hooks) while simultaneously enveloping the entire application, eliminating the need to modify individual screen components or disrupt campaign guards.

---

## 3. VERIFICATION & TEST SUITE METRICS

### Test Suite Growth:
- **Baseline (Phase 9.1.2):** 59 test files, 687 tests passed.
- **New Tests Added (Phase 9.1.3):** 3 test files, 18 tests added.
  1. `tests/tutorialSpotlightAndDialog.test.tsx` (6 tests)
     - Target detection and reticle calculation
     - 4-panel scrim non-blocking pointer events (`pointer-events: none`)
     - Fallback centering when target element is absent
     - Technical context toggle expansion
     - Next button disabled state during pending action verification
     - Progress bar step/module calculation
  2. `tests/tutorialOverlayAndHUD.test.tsx` (5 tests)
     - Renders null when tutorial is inactive
     - Renders spotlight and dialog when tutorial starts
     - Keyboard shortcut `?` toggles HUD menu popover
     - Keyboard shortcut `h` opens Mission Handbook directly
     - `Escape` key dismisses open menus
  3. `tests/missionHandbookModal.test.tsx` (7 tests)
     - Modal rendering and chapter navigation
     - Category switching and chapter selection
     - Full-text search filtering across content and titles
     - Technical provenance and NASA reference rendering
     - External chapter selection via `openHandbook(articleId)`
     - Close button and backdrop dismiss behavior
     - Keyboard navigation and hotkey responsiveness
- **Total Verification Results:**
  - **Test Files:** **62 passed (62)**
  - **Tests:** **705 passed (705)**
  - **Failures:** **0**
  - **Execution Time:** ~8.67s

### Production Build Verification:
- **Command:** `npm run build` (`tsc -b && vite build`)
- **Status:** Succeeded with zero TypeScript or Vite errors.
- **Build Output:**
  - `dist/index.html`: 1.32 kB
  - `dist/assets/index-DaiS2pS_.css`: 107.62 kB
  - `dist/assets/index-BHKFlAXX.js`: 1,561.53 kB
  - **Build Time:** 946ms

---

## 4. STRICT SCOPE COMPLIANCE AUDIT

| Constraint | Status | Verification Detail |
| :--- | :---: | :--- |
| **No Modification to Physics / Simulation** | COMPLIANT | `SimulationRuntime`, orbital mechanics, power, mass, and thermal models remain untouched. |
| **No Modification to Campaign Progression** | COMPLIANT | `campaignStateMachine.ts`, `CampaignContext.tsx`, and state guards remain intact. |
| **No Action Execution on Behalf of User** | COMPLIANT | The tutorial UI displays instructions and waits for verified user actions. It has no dispatch mechanisms to trigger simulation events. |
| **Non-Blocking Spotlight Target** | COMPLIANT | Verified in `tests/tutorialSpotlightAndDialog.test.tsx`: 4-panel cutout + `pointer-events: none` on brackets ensures target remains 100% interactive. |
| **No Screen Tagging in Phase 9.1.3** | COMPLIANT | No `data-tutorial-id` attributes were added to existing game screens. This is strictly reserved for Phase 9.1.4. |
| **Design Consistency** | COMPLIANT | Warm ivory `#F0EDE6`, dark charcoal `#0A0D12`, cyan accents `#00E5FF`, IBM Plex Mono telemetry fonts match the SECTOR 17 aerospace aesthetic. |

---

## 5. SUMMARY OF FILES CREATED & MODIFIED

### Created:
1. `src/features/tutorial/components/TutorialSpotlight.tsx`
2. `src/features/tutorial/components/TutorialDialog.tsx`
3. `src/features/tutorial/components/TutorialProgressBar.tsx`
4. `src/features/tutorial/components/TutorialOverlay.tsx`
5. `src/features/tutorial/components/TutorialHUDButton.tsx`
6. `src/features/tutorial/components/handbook/MissionHandbookModal.tsx`
7. `src/router/RootTutorialLayout.tsx`
8. `tests/tutorialSpotlightAndDialog.test.tsx`
9. `tests/tutorialOverlayAndHUD.test.tsx`
10. `tests/missionHandbookModal.test.tsx`
11. `PHASE_9_1_3_TUTORIAL_UI_REPORT.md`

### Modified:
1. `src/features/tutorial/index.ts` (exported all UI components, handbook modal, and HUD button)
2. `src/router/index.tsx` (wrapped route tree inside pathless `RootTutorialLayout`)

---

## 6. NEXT PHASE READINESS

The visual training layer and Mission Handbook reader are fully functional, responsive, accessible, and verified. 

The repository is now ready for **Phase 9.1.4: Screen DOM Tagging & End-to-End Campaign Flow Integration**, where the authoritative `data-tutorial-id` attributes will be added to the five primary campaign screens to complete the end-to-end interactive tutorial loop.
