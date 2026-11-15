# SECTOR 17 — PHASE 9.1.2
## TUTORIAL CORE ARCHITECTURE & DATA REGISTRY IMPLEMENTATION REPORT

**Project:** SECTOR 17 — NASA Space Apps Challenge 2026  
**Mission:** EXPEDITION-V — THE EUROPA SURVEY  
**Spacecraft:** Jovian Deep-Space Reconnaissance Carrier AETHON (`AETHON-EXP-V`)  
**Repository:** `C:\Users\Aadhil\SECTOR 17`  
**Branch:** `feature/simulation-core`  
**Phase Status:** Fully Implemented, Tested & Verified (687/687 Tests Passing across 59 Suites)

---

## 1. EXECUTIVE SUMMARY

In Phase 9.1.2, the core architecture and data registries for the SECTOR 17 interactive tutorial system were implemented, strictly adhering to the architectural blueprint established in `PHASE_9_1_1_TUTORIAL_ARCHITECTURE.md`.

This phase establishes the foundational contracts, state management, safe isolated browser persistence, real-time action verification engine, five complete training module definitions (27 planned steps), and the complete 15-chapter Mission Handbook.

In compliance with the stop condition, **no visual overlays, spotlights, floating dialogs, HUD pills, or page-level DOM modifications were introduced in this phase**.

---

## 2. FILES CREATED & MODIFIED

### Files Created in `src/features/tutorial/`:
1. `src/features/tutorial/types.ts`: Strongly typed interfaces for modules, steps, verification conditions, state persistence, and handbook articles.
2. `src/features/tutorial/services/tutorialPersistence.ts`: Safe browser persistence service with schema validation, memory fallback, and phantom step ID sanitization.
3. `src/features/tutorial/services/stepVerificationEngine.ts`: Read-only verification engine enforcing baseline MET and event count checks to prevent stale-event false positives.
4. `src/features/tutorial/data/modules/module01_missionBriefing.ts`: 4 steps covering Main Menu and Mission Selection archives.
5. `src/features/tutorial/data/modules/module02_spacecraftDesign.ts`: 7 steps covering 3D workshop layout, cameras, inverse-square solar falloff, instruments, and launch vehicle margins.
6. `src/features/tutorial/data/modules/module03_trajectoryPlanning.ts`: 6 steps covering 3D Jovian orbital paths, schematic vs true scale, maneuver burns, validation, timeline scrubbing, and launch authorization.
7. `src/features/tutorial/data/modules/module04_flightOperations.ts`: 6 steps covering real-time telemetry, MET clock stepping/warp, DSN carrier recovery, science processing, and probe deployment.
8. `src/features/tutorial/data/modules/module05_missionDebrief.ts`: 4 steps covering the archival report, dynamic evidence synthesis, trajectory replay, and permanent archival sealing.
9. `src/features/tutorial/data/stepRegistry.ts`: Authoritative central registry managing all 5 modules and 27 steps with lookup indexes and self-validating integrity checks.
10. `src/features/tutorial/data/handbookArticles.ts`: All 15 technical chapters with real equations, variable breakdowns, and NASA/JPL Horizons and NAIF citations.
11. `src/features/tutorial/context/TutorialContext.tsx`: React Context, `TutorialProvider`, and `useTutorial()` hook.
12. `src/features/tutorial/index.ts`: Public module export index.

### Test Suites Created in `tests/`:
13. `tests/tutorialPersistence.test.ts`: 8 unit tests verifying save/restore, corrupt JSON handling, invalid schema rejection, and in-memory fallback.
14. `tests/tutorialVerification.test.ts`: 7 unit tests verifying all verification types, including the critical stale-event baseline rejection.
15. `tests/tutorialRegistryAndHandbook.test.ts`: 7 unit tests verifying 5 modules, 27 steps, 15 handbook chapters, and cross-reference integrity.
16. `tests/tutorialContext.test.tsx`: 8 integration tests verifying start, pause, resume, step advancement, restart, inspect mode, and handbook controls.

*Total New Source Files:* 12  
*Total New Test Files:* 4  
*Existing Codebase Files Modified:* 0 (zero existing simulation or screen files modified).

---

## 3. PROVIDER PLACEMENT RECOMMENDATION

### Architectural Problem Analyzed:
`TutorialProvider` requires access to:
1. `useSimulationSnapshot()` (requires being inside `<SimulationProvider>`).
2. Current route information (e.g. `useLocation()`).

Under React Router v6 `createBrowserRouter`, calling `useLocation()` outside `<RouterProvider>` throws:
`TypeError: useLocation() may be used only in the context of a <Router> component.`

### Recommended Integration Architecture for Phase 9.1.3:
In `src/App.tsx`, we have:
```tsx
<SimulationProvider campaignId="EXPEDITION-V" config={{ initialState: 'INITIALIZED' }}>
  <ExpeditionProvider>
    <RouterProvider router={router} />
  </ExpeditionProvider>
</SimulationProvider>
```

Two clean, non-breaking integration patterns were established:

1. **Option A (Clean Root Layout in Router - Recommended):**  
   Create an ambient `RootLayout` in `src/router/index.tsx`:
   ```tsx
   {
     element: <RootTutorialLayout />,
     children: [
       { path: '/', element: <MainMenuScreen /> },
       { path: '/missions', element: <CampaignRouteGuard><MissionSelectionScreen /></CampaignRouteGuard> },
       // ... other routes
     ]
   }
   ```
   Where `RootTutorialLayout` renders:
   ```tsx
   export const RootTutorialLayout: React.FC = () => (
     <TutorialProvider>
       <Outlet />
       <TutorialOverlay />
     </TutorialProvider>
   );
   ```
   In this position, `TutorialProvider` has simultaneous access to `<SimulationProvider>` (from `App.tsx`) and `<Router>` context (from `RouterProvider`).

2. **Option B (Route Observer / Prop Injection):**  
   `TutorialProvider` accepts an optional `currentRoute?: string` prop. When wrapped outside the router, a lightweight listener updates `currentRoute` whenever router state changes.

*Conclusion:* Option A is the cleanest idiomatic React Router pattern and will be implemented when mounting visual components in Phase 9.1.3.

---

## 4. TUTORIAL STATE & PERSISTENCE MODEL

### State Interface (`TutorialState`):
- `mode`: `'INACTIVE' | 'GUIDED' | 'INSPECT' | 'HANDBOOK'`
- `isActive`: Boolean indicating whether guided walkthrough is running.
- `currentModuleId`: Current module ID (e.g. `MODULE_02_ENGINEERING`).
- `currentStepId`: Current step ID (e.g. `tut-02-power-subsystem`).
- `isPaused`: Boolean.
- `completedStepIds`: Array of unique completed step IDs.
- `completedModuleIds`: Array of completed module IDs.
- `overallCompletion`: Boolean set true upon completing the 27th step.
- `handbookOpen`: Boolean.
- `activeHandbookArticleId`: Active article string ID.
- `inspectModeActive`: Boolean.
- `stepBaselineMET`: Mission Elapsed Time captured at step start.
- `stepBaselineEventCount`: Number of events in `recentEvents` at step start.
- `interactionSignals`: Key-value map of UI interaction signals (e.g. `camera_preset_changed`).

### Persistence Behavior (`tutorialPersistence.ts`):
- **Storage Key:** `sector17_tutorial_progress_v1`
- **Isolation:** Completely separated from campaign saves (`sector17_campaign_save_EXPEDITION-V`).
- **Resilience:**
  - Safely falls back to in-memory storage if `window.localStorage` is unavailable or blocked.
  - Catches corrupted JSON and returns `null` rather than crashing.
  - Sanitizes stored step IDs against the active `StepRegistry`, preventing outdated or phantom steps from corrupting progress.
  - `reset()` clears tutorial storage without affecting active simulation state.

---

## 5. ACTION VERIFICATION ENGINE & CRITICAL STALE-EVENT PREVENTION

### Supported Verification Conditions:
1. `USER_ACKNOWLEDGEMENT`: Used for instructional briefing steps; verified when the user explicitly clicks Next / OK.
2. `ROUTE_MATCH`: Verifies `currentRoute === condition.expectedRoute`.
3. `CAMPAIGN_STAGE`: Verifies `snapshot.campaign.currentStageId` matches expected stage (or later stages if `allowLaterStages: true`).
4. `SNAPSHOT_BOOLEAN`: Verifies boolean flags such as `isLaunchAuthorized === true`, `isReadinessCertified === true`, or `briefingAcknowledged === true`.
5. `SNAPSHOT_VALUE`: Verifies numeric or string telemetry with `equals`, `gte`, `lte`, or `includes` comparators.
6. `CONFIGURATION_STATUS`: Verifies `snapshot.validationReport.overallStatus` is within allowed statuses (`PASS` or `WARNING`).
7. `DOM_INTERACTION_SIGNAL`: Checks lightweight interaction signals emitted when users click specific tabs, camera presets, or modal buttons.
8. `EVENT_AFTER_BASELINE`: Enforces that an event matching `eventType` was recorded **after** the current step began, based on:
   - `executedAtSeconds >= stepBaselineMET`, OR
   - Event index in `recentEvents` $\ge$ `stepBaselineEventCount`.

*Verification Guarantee:* Old historical events stored in the flight computer cannot prematurely verify a new tutorial step.

---

## 6. DATA REGISTRIES AUDIT

### 6.1 Step Registry Summary:
- **Module 01 (Mission Briefing):** 4 steps (`/` and `/missions`)
- **Module 02 (Spacecraft Engineering):** 7 steps (`/workshop`)
- **Module 03 (Trajectory Planning):** 6 steps (`/trajectory`)
- **Module 04 (Flight Operations):** 6 steps (`/operations`)
- **Module 05 (Mission Debrief):** 4 steps (`/debrief`)
- **Total Registered Steps:** **27 steps** (100% accounted for, 0 duplicates, 0 missing targets).

### 6.2 Mission Handbook Summary:
All 15 technical chapters implemented in `handbookArticles.ts`:
- Chapter 01: Mission Briefing & The Europa Survey (`VERIFIED_PHYSICS`)
- Chapter 02: Spacecraft Architecture: AETHON & Europa Clipper Heritage (`SIMPLIFIED_MODEL`)
- Chapter 03: Mass Budgets, Launch Limits & Structural Factors (`VERIFIED_PHYSICS`)
- Chapter 04: Electrical Power Subsystem (EPS) & The Inverse-Square Law (`VERIFIED_PHYSICS`)
- Chapter 05: Thermal Control Subsystem (TCS) & Cosmic Cold (`SIMPLIFIED_MODEL`)
- Chapter 06: Propulsion & The Tsiolkovsky Rocket Equation (`VERIFIED_PHYSICS`)
- Chapter 07: Jovian Astrodynamics & NAIF SPICE Coordinate Frames (`VERIFIED_PHYSICS`)
- Chapter 08: Interplanetary Trajectory & Maneuver Sequencing (`VERIFIED_PHYSICS`)
- Chapter 09: Flight Operations, Time Management & Telemetry (`SIMPLIFIED_MODEL`)
- Chapter 10: Deep Space Network (DSN) Communications & RF Links (`VERIFIED_PHYSICS`)
- Chapter 11: Scientific Instrument: REASON Ice-Penetrating Radar (`VERIFIED_PHYSICS`)
- Chapter 12: Scientific Instrument: MASPEX Mass Spectrometer (`VERIFIED_PHYSICS`)
- Chapter 13: Ground Probe Deployment: PROMETHEUS-IV (`GAMEPLAY_ABSTRACTION`)
- Chapter 14: Mission Evaluation & Concept Maturity Levels (CML) (`SIMPLIFIED_MODEL`)
- Chapter 15: Aerospace Glossary & NASA Public Domain Attribution (`VERIFIED_PHYSICS`)

---

## 7. TEST SUITE RESULTS & BASELINE VERIFICATION

Four new dedicated test suites were implemented and executed:
- `tests/tutorialPersistence.test.ts`: 8 tests passed (13ms)
- `tests/tutorialVerification.test.ts`: 7 tests passed (4ms)
- `tests/tutorialRegistryAndHandbook.test.ts`: 7 tests passed (19ms)
- `tests/tutorialContext.test.tsx`: 8 tests passed (42ms)

### Full Test Suite Comparison:
- **Pre-Implementation Baseline:** 657 passing tests across 55 test suites.
- **Post-Implementation Total:** **687 passing tests across 59 test suites** (30 new tests added, 0 failures, 0 regressions).
- **Production Build:** `npm run build` succeeds cleanly in **1.55s** (`dist/assets/index-fDbt1tW2.js` 1,472.06 kB).

---

## 8. KNOWN LIMITATIONS & PHASE 9.1.3 PREPARATION

1. **Visual UI Pending:** Visual components (`TutorialOverlay`, `TutorialSpotlight`, `TutorialDialog`, `TutorialHUDButton`, and `MissionHandbookModal`) were intentionally omitted per Phase 9.1.2 scope and are queued for implementation in Phase 9.1.3.
2. **Page-Specific DOM Attributes:** Components currently lack `data-tutorial-id` attributes on DOM nodes. The step definitions utilize stable identifiers that will be hooked into screen markup during Phase 9.1.4.

---

## 9. EXACT INTEGRATION REQUIREMENTS FOR PHASE 9.1.3

In Phase 9.1.3, the visual interface layer will be implemented:
1. `src/features/tutorial/components/TutorialSpotlight.tsx`: SVG mask cutout with technical corner reticles and pulsing cyan border (`#7FB7D4`).
2. `src/features/tutorial/components/TutorialDialog.tsx`: Aerospace directive card with intelligent screen-quadrant positioning.
3. `src/features/tutorial/components/TutorialOverlay.tsx`: Ambient overlay container managing pointer events.
4. `src/features/tutorial/components/TutorialProgressBar.tsx`: Compact step ribbon.
5. `src/features/tutorial/components/TutorialHUDButton.tsx`: Persistent top-right `[ ? TUTORIAL / HANDBOOK ]` toggle.
6. `src/features/tutorial/components/handbook/MissionHandbookModal.tsx`: Searchable 15-chapter handbook reader modal.

---
*Report certified in Phase 9.1.2 (Tutorial Core Architecture & Data Registry).*  
*SECTOR 17 is an independent student project developed for NASA Space Apps Challenge 2026. NASA does not endorse SECTOR 17.*
