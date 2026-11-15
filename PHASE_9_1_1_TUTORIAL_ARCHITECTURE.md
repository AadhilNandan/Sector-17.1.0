# SECTOR 17 — PHASE 9.1.1
## COMPLETE INTERACTIVE TUTORIAL SYSTEM — ARCHITECTURE & IMPLEMENTATION DESIGN

**Project:** SECTOR 17 — NASA Space Apps Challenge 2026  
**Mission:** EXPEDITION-V — THE EUROPA SURVEY  
**Spacecraft:** Jovian Deep-Space Reconnaissance Carrier AETHON (`AETHON-EXP-V`)  
**Repository:** `C:\Users\Aadhil\SECTOR 17`  
**Branch:** `feature/simulation-core`  
**Status:** Architecture & Implementation Blueprint (Analysis & Design Phase)

---

## 1. EXISTING ARCHITECTURE FINDINGS & CODEBASE AUDIT

Before architecting the tutorial system, an exhaustive audit of the actual production codebase was conducted to verify simulation contracts, state reactivity, event lifecycles, and component hierarchies.

### 1.1 State Reactivity & Context Layer
- **`SimulationContext` (`src/runtime/SimulationContext.tsx`):**
  - Manages the authoritative `SimulationRuntime` instance using `useSyncExternalStore`.
  - Exposes fine-grained hooks:
    - `useSimulationRuntime()`: Returns direct command interface to `SimulationRuntime`.
    - `useSimulationSnapshot(selector?)`: Returns reactive immutable snapshot (`SimulationSnapshot`), supporting selective memoization.
    - `useSimulationTime()`: Provides `{ metSeconds, formattedMET, isPaused, pause, resume, setTimeWarp, advanceTime }`.
    - `useCampaign()`: Provides `{ currentStage, stageHistory, campaignStatus, isBlocked, blockers, canProgress, canAccessRoute, advanceToStage, saveCampaign, manager }`.
    - `useNavigation()`: Provides `{ state, availableManeuvers, currentTrajectory, lastValidationReport, validateManeuver, executeManeuver }`.
- **`ExpeditionContext` (`src/context/ExpeditionContext.tsx`):**
  - Holds active mission configuration (`activeMissionId`), equipped parts dictionary (`spacecraft.parts`), and launch vehicle selection (`spacecraft.launchVehicle`).
- **`RouterProvider` (`src/router/index.tsx`):**
  - Standard React Router v6. All campaign screens are wrapped inside `CampaignRouteGuard`, which blocks routes if prerequisites in `CampaignManager` are unsatisfied.

### 1.2 Verification Capabilities in Existing Code
1. **Event Dispatch & Logging:**
   - `runtime.getEventEngine().emitImmediateEvent({ id, type, scheduledTimeSeconds, payload })` records events into `snapshot.recentEvents`.
   - Event types recorded in operations include: `LANDER_DEPLOYMENT_CONFIRMED`, `SCIENCE_OBSERVATION_PROCESSED`, `COMM_LINK_REESTABLISHED`, `MISSION_DEBRIEF_ARCHIVED`.
2. **Campaign State Verification:**
   - `snapshot.campaign.currentStageId` reflects the authoritative 18-stage sequence (`CAMPAIGN_INTRO` -> `MISSION_SELECTION` -> `SPACECRAFT_DESIGN` -> `ENGINEERING_VALIDATION` -> `MISSION_READINESS` -> `LAUNCH_AUTHORIZATION` -> `LAUNCH` -> ... -> `MISSION_DEBRIEF` -> `CAMPAIGN_COMPLETED`).
   - `snapshot.campaign.completedStageIds` tracks completed stages.
3. **Engineering Validation Verification:**
   - `snapshot.validationReport` (or `evaluateSpacecraftConfiguration(spacecraft)`) produces `{ overallStatus: 'PASS' | 'WARNING' | 'FAIL' | 'INCOMPLETE', massMarginKg, powerMarginPercent, deltaVMps }`.
4. **Trajectory & Readiness Verification:**
   - `snapshot.isReadinessCertified`: Boolean set when `runtime.certifyMissionReadiness()` succeeds.
   - `snapshot.isLaunchAuthorized`: Boolean set when `runtime.authorizeLaunch()` succeeds.
   - `snapshot.navigation.executedManeuvers`: Array of completed burn plans.
5. **DOM Targeting Landscape:**
   - Audit found minimal explicit `data-testid` or `id` attributes in existing UI components.
   - Most buttons and panels rely on semantic text labels (e.g. `[ CONFIGURE SPACECRAFT ]`, `[ PROCEED TO TRAJECTORY REVIEW ]`, `[ CERTIFY MISSION READINESS ]`, `[ GROUND ! DROP ]`).
   - *Design Implication:* The tutorial system must support flexible targeting:
     - Primary: Non-invasive `data-tutorial-id` attributes on primary containers/buttons.
     - Secondary: Semantic CSS/ARIA selectors (e.g. `button:has-text(...)`, `[role="tab"]`, `[aria-label="..."]`).
     - Fallback: Viewport center anchor with descriptive directional pointers if an element is scrolled out of view or rendering asynchronously.

### 1.3 Discrepancies Between Phase 9.0 Report and Current Source
- **No functional discrepancies found.** The linear path (Main Menu -> Archive -> Workshop -> Trajectory -> Operations -> Debrief) verified in Phase 9.0 is 100% consistent with current code.
- **Surface & Anomaly Screens:** Confirmed that `/surface` and `/anomaly` exist in code but are bypassed by `MissionOperationsScreen` (which dispatches lander deployment and science processing inline). The tutorial architecture will reflect this verified campaign flow.

---

## 2. THE THREE INTEGRATED LEARNING SYSTEMS

The SECTOR 17 onboarding architecture integrates three distinct systems into a unified user experience:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        SECTOR 17 USER INTERFACE                        │
│                                                                        │
│   ┌─────────────────────┐  ┌────────────────────┐  ┌───────────────┐   │
│   │ 1. GUIDED MISSION   │  │ 2. CONTEXTUAL HELP │  │ 3. HANDBOOK   │   │
│   │ Step-by-step active │  │ On-demand hover &  │  │ Searchable    │   │
│   │ walkthrough with    │  │ focus tooltips on  │  │ aerospace ref │   │
│   │ live verification   │  │ engineering panels │  │ manual        │   │
│   └──────────┬──────────┘  └─────────┬──────────┘  └───────┬───────┘   │
│              │                       │                     │           │
│              └───────────────────────┼─────────────────────┘           │
│                                      ▼                                 │
│                      ┌───────────────────────────────┐                 │
│                      │      TutorialProvider         │                 │
│                      │  - Central State & Progress   │                 │
│                      │  - Verification Engine        │                 │
│                      │  - Persistence Service        │                 │
│                      └───────────────────────────────┘                 │
└────────────────────────────────────────────────────────────────────────┘
```

### System 1: Guided Mission (Interactive Walkthrough)
- **Target Audience:** First-time players and challenge evaluators.
- **Workflow:** An unobtrusive overlay appears over the active campaign screen with high-priority communications from "Flight Operations Directorate".
- **Operation:**
  1. Communicates the aerospace objective and flight rule.
  2. Highlights the exact control or viewport element with a pulsing technical reticle.
  3. Explains the engineering consequence of the action.
  4. Waits for the user to execute the action.
  5. The verification engine checks authoritative runtime state (or DOM event).
  6. Emits success audio cue, marks step complete, and routes/progresses to the next step.

### System 2: Contextual Assistance (Tactical Inspect Mode)
- **Target Audience:** Users seeking clarification on complex telemetry, acronyms, or warning indicators without restarting a guided step.
- **Operation:**
  - A subtle keyboard shortcut (`H` or `?`) or clicking the `[ ? HELP ]` HUD toggle activates "Inspection Mode".
  - Hovering over or clicking any telemetry card (e.g. Bus Voltage, Apoapsis, Mass Margin, Delta-V, DSN Canberra 70M) displays an aerospace briefing card explaining:
    - What the metric measures.
    - Nominal operating range vs critical failure thresholds.
    - How to resolve an active warning (e.g. power reserve < 15%).

### System 3: Mission Handbook (Comprehensive Reference Manual)
- **Target Audience:** Self-paced learners, STEM educators, and judges evaluating technical fidelity.
- **Operation:**
  - Accessible at any time via a dedicated button or modal without disrupting the active flight state.
  - Divided into 15 categorized technical articles formatted as official aerospace documentation.
  - Features real NASA citations (JPL Horizons, NAIF SPICE, Europa Clipper instrument papers) alongside explicit callouts distinguishing real physics from gameplay abstractions.

---

## 3. COMPONENT HIERARCHY & REUSABLE ARCHITECTURE

The tutorial system will be housed under `src/features/tutorial/`:

```
src/features/tutorial/
├── types.ts                                # Core interfaces, enums & state contracts
├── context/
│   └── TutorialContext.tsx                 # TutorialProvider & useTutorial hook
├── services/
│   ├── tutorialPersistence.ts              # Independent localStorage persistence
│   └── stepVerificationEngine.ts          # Action & state validation logic
├── components/
│   ├── TutorialOverlay.tsx                 # Root ambient overlay container
│   ├── TutorialSpotlight.tsx               # SVG mask spotlight cutout with reticle
│   ├── TutorialDialog.tsx                  # Floating aerospace directive card
│   ├── TutorialProgressBar.tsx             # Module & step progress ribbon
│   ├── TutorialHUDButton.tsx               # Persistent top-right [ ? TUTORIAL ] trigger
│   ├── ContextualHelpOverlay.tsx           # Telemetry inspect mode overlay
│   └── handbook/
│       ├── MissionHandbookModal.tsx        # Aerospace manual reader
│       └── HandbookArticleViewer.tsx       # Markdown/KaTeX article renderer
├── data/
│   ├── stepRegistry.ts                     # Master registry combining all 5 modules
│   ├── modules/
│   │   ├── module01_missionBriefing.ts     # Pages: / and /missions
│   │   ├── module02_spacecraftDesign.ts    # Page: /workshop
│   │   ├── module03_trajectoryPlanning.ts  # Page: /trajectory
│   │   ├── module04_flightOperations.ts    # Page: /operations
│   │   └── module05_missionDebrief.ts      # Page: /debrief
│   └── handbookArticles.ts                 # 15 technical engineering articles
└── index.ts                                # Public module API
```

### Component Breakdown & Responsibilities

| Component | Responsibility | Performance & Lifecycle |
| :--- | :--- | :--- |
| `TutorialProvider` | Top-level context wrapping the router. Subscribes to `useSimulationSnapshot()` and `useLocation()`. Evaluates verification conditions on state changes. | Uses `useRef` + state to prevent unnecessary re-renders. |
| `TutorialOverlay` | Fixed full-screen container (`pointer-events-none`). Houses `TutorialSpotlight` and `TutorialDialog`. Only active dialog buttons accept pointer events. | Zero layout shifts on the underlying page. |
| `TutorialSpotlight` | Computes target element's bounding rect (`getBoundingClientRect()`). Renders an SVG cutout mask with semi-transparent backdrop (`rgba(4, 6, 10, 0.65)`) and a pulsing technical border (`#7FB7D4`). | Uses `ResizeObserver` and scroll listener with `requestAnimationFrame` debouncing. |
| `TutorialDialog` | Draggable or auto-positioned technical card. Displays Flight Director directive, target action prompt, step counter (`STEP 3 / 8`), and controls (`Back`, `Next`, `Pause`, `Skip`, `Handbook`). | Automatically docks to whichever screen quadrant does not overlap the target element. |
| `TutorialHUDButton` | Minimalist floating HUD pill (`bg-[#0D1116]/80 text-[#7FB7D4] border border-[#2B3642]`) rendered in the top-right corner across all screens. | Accessible via keyboard (`Tab` + `Enter` or hotkey `?`). |
| `MissionHandbookModal` | Tabbed modal showcasing 15 reference chapters, search input, and NASA citations. | Unmounts when closed; zero continuous CPU/memory overhead. |

---

## 4. DATA MODEL & STEP SCHEMA

### 4.1 TypeScript Interfaces (`src/features/tutorial/types.ts`)

```typescript
export type TutorialModuleId =
  | 'MODULE_01_BRIEFING'
  | 'MODULE_02_ENGINEERING'
  | 'MODULE_03_TRAJECTORY'
  | 'MODULE_04_OPERATIONS'
  | 'MODULE_05_DEBRIEF';

export type TutorialMode = 'GUIDED' | 'INSPECT' | 'HANDBOOK' | 'INACTIVE';

export interface VerificationContext {
  snapshot: SimulationSnapshot;
  runtime: SimulationRuntime;
  currentRoute: string;
  domElementFound: boolean;
}

export type VerificationResult = {
  verified: boolean;
  reason?: string;
  autoAdvance?: boolean;
};

export interface TutorialStep {
  id: string;
  moduleId: TutorialModuleId;
  order: number;
  title: string;
  flightDirectorVoice: string; // Thematic aerospace instruction
  technicalContext: string;    // Real engineering / science background
  targetSelector: string;      // CSS selector or [data-tutorial-id]
  targetPosition?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  expectedAction: 'CLICK' | 'INPUT' | 'HOVER' | 'STATE_CHANGE' | 'READ';
  route: string;
  
  // Authoritative action verification function
  verify: (ctx: VerificationContext) => VerificationResult;
  
  // Feedback upon verified completion
  successMessage: string;
  
  // Recovery guidance if user makes a mistake
  recoveryHint?: string;
  
  // Whether to automatically transition to next step once verified
  autoAdvanceOnVerify: boolean;
  
  // Permitted to skip this specific step
  canSkip?: boolean;
}

export interface TutorialState {
  isActive: boolean;
  currentModuleId: TutorialModuleId;
  currentStepId: string;
  isPaused: boolean;
  completedStepIds: string[];
  completedModuleIds: TutorialModuleId[];
  inspectModeActive: boolean;
  handbookOpen: boolean;
  activeHandbookArticleId?: string;
}

export interface HandbookArticle {
  id: string;
  title: string;
  category: 'MISSION' | 'ASTRODYNAMICS' | 'ENGINEERING' | 'OPERATIONS' | 'SCIENCE';
  summary: string;
  content: string; // Markdown formatted
  nasaReference?: {
    title: string;
    url?: string;
    organization: string;
  };
  provenance: 'VERIFIED_PHYSICS' | 'SIMPLIFIED_MODEL' | 'GAMEPLAY_ABSTRACTION';
}
```

---

## 5. COMPLETE FIVE TRAINING MODULE OUTLINES

### Module 01: Mission Briefing & Target Selection
- **Pages:** `/` and `/missions`
- **Total Steps:** 4 steps
- **Detailed Step Sequence:**
  1. **`step-01-welcome` (`/`):**
     - *Instruction:* Welcome to SECTOR 17. Review the mission directive in the top header (`SECTOR 17 // ARCHIVAL DIRECTIVE`).
     - *Target:* `[data-tutorial-id="header-directive"]` or `header`
     - *Action:* Read briefing. Click `[ NEXT ]`.
     - *Verification:* Always passes upon clicking Next.
  2. **`step-01-new-expedition` (`/`):**
     - *Instruction:* Initiate the active survey by acknowledging the command directive and beginning Expedition-V.
     - *Target:* `button:has-text("NEW EXPEDITION")`
     - *Action:* Click `NEW EXPEDITION`.
     - *Verification:* `snapshot.campaign.currentStageId === 'MISSION_SELECTION'` and route `/missions`.
  3. **`step-01-inspect-dossiers` (`/missions`):**
     - *Instruction:* Inspect historical records. Click on `EXPEDITION-III` (Ganymede) and `EXPEDITION-IV` (Callisto) to review past failures, then select active dossier `EXPEDITION-V`.
     - *Target:* `[data-tutorial-id="dossier-card-expedition-5"]`
     - *Action:* Select Expedition-V dossier card.
     - *Verification:* Active selected card is `expedition-5`.
  4. **`step-01-configure-spacecraft` (`/missions`):**
     - *Instruction:* Confirm target Europa and proceed to the spacecraft assembly bay.
     - *Target:* `button:has-text("CONFIGURE SPACECRAFT")`
     - *Action:* Click `[ CONFIGURE SPACECRAFT ]`.
     - *Verification:* Route is `/workshop` and campaign stage is `SPACECRAFT_DESIGN`.

---

### Module 02: Spacecraft Engineering & Resource Margins
- **Page:** `/workshop`
- **Total Steps:** 7 steps
- **Detailed Step Sequence:**
  1. **`step-02-workshop-overview` (`/workshop`):**
     - *Instruction:* Welcome to the engineering bay. Inspect the 3-column layout: Component Catalogue (left), 3D Viewport (center), Resource Budgets (right).
     - *Target:* `[data-tutorial-id="workshop-bay-layout"]`
     - *Action:* Click `[ NEXT ]`.
     - *Verification:* User acknowledgment.
  2. **`step-02-camera-controls` (`/workshop`):**
     - *Instruction:* Examine AETHON's structural anatomy. Use the camera preset buttons (`3/4 ISO`, `FRONT`, `SIDE`, `REAR`) or drag mouse to inspect the vehicle.
     - *Target:* `[data-tutorial-id="camera-presets-bar"]`
     - *Action:* Click any camera preset button.
     - *Verification:* Camera preset interaction triggered.
  3. **`step-02-power-tradeoff` (`/workshop`):**
     - *Instruction:* The Inverse-Square Law: At Jupiter (5.2 AU), solar irradiance drops by a factor of 27. Compare Triple-Junction Solar Wings (720W at 5.2 AU) vs. Plutonium-238 eMMRTG (2.6 kW constant).
     - *Target:* `[data-tutorial-id="tab-power"]`
     - *Action:* Click `POWER` tab and inspect power options.
     - *Verification:* Active category is `power`.
  4. **`step-02-instruments-selection` (`/workshop`):**
     - *Instruction:* Equip primary scientific sensors: Ice-Penetrating Radar (`REASON`/`IPR-3`) for subsurface sounding and `MASPEX` for mass spectrometry.
     - *Target:* `[data-tutorial-id="tab-instruments"]`
     - *Action:* Inspect instruments catalogue.
     - *Verification:* Active category is `instruments`.
  5. **`step-02-launch-vehicle` (`/workshop`):**
     - *Instruction:* Match launch vehicle capacity to spacecraft wet mass ($m_{\text{dry}} + m_{\text{prop}}$). Verify your payload margin remains positive.
     - *Target:* `[data-tutorial-id="launch-vehicle-selector"]`
     - *Action:* Select a compatible launch vehicle (e.g. Falcon Heavy Exp or Atlas V 551).
     - *Verification:* `spacecraft.launchVehicle.maxPayloadKg >= calculateWetMass()`.
  6. **`step-02-validation-status` (`/workshop`):**
     - *Instruction:* Review constraint checkers in the right panel: Mass margin (must be $\ge 0$), Power reserve (warning if $< 15\%$), and Budget ($\le 100\%$).
     - *Target:* `[data-tutorial-id="resource-budgets-panel"]`
     - *Action:* Ensure status is `PASS` or `WARNING`.
     - *Verification:* `evaluateSpacecraftConfiguration().overallStatus !== 'FAIL'`.
  7. **`step-02-lock-configuration` (`/workshop`):**
     - *Instruction:* Lock in your engineering design and proceed to orbital trajectory review.
     - *Target:* `button:has-text("PROCEED TO TRAJECTORY REVIEW")`
     - *Action:* Click `[ PROCEED TO TRAJECTORY REVIEW ]`.
     - *Verification:* Route is `/trajectory` and stage is `ENGINEERING_VALIDATION` or `MISSION_READINESS`.

---

### Module 03: Trajectory Planning & Astrodynamics
- **Page:** `/trajectory`
- **Total Steps:** 6 steps
- **Detailed Step Sequence:**
  1. **`step-03-astrodynamics-overview` (`/trajectory`):**
     - *Instruction:* Welcome to the Astrodynamics Workstation. AETHON is on an elliptical Jovian capture trajectory. The center viewport renders 3D Jupiter and Europa.
     - *Target:* `[data-tutorial-id="orbital-viewport-3d"]`
     - *Action:* Click `[ NEXT ]`.
     - *Verification:* User acknowledgment.
  2. **`step-03-scale-toggle` (`/trajectory`):**
     - *Instruction:* Astronomical scale challenge: Europa orbits 670,900 km from Jupiter. Toggle between `[ SCHEMATIC ]` (compressed for operational clarity) and `[ TRUE 1:1 ]` (astronomical scale).
     - *Target:* `[data-tutorial-id="scale-mode-toggle"]`
     - *Action:* Toggle scale mode.
     - *Verification:* `scaleMode` toggled between `schematic` and `true`.
  3. **`step-03-maneuver-inspection` (`/trajectory`):**
     - *Instruction:* Review the 4 mission burns: `01. JOI BURN` (Jovian capture: 840 m/s), `02. TRAJECTORY ADJ.` (45 m/s), `03. EOI BURN` (Europa insertion: 320 m/s), and `04. DESCENT BURN` (180 m/s). Select `03. EOI BURN`.
     - *Target:* `[data-tutorial-id="maneuver-item-mnv-flyby-01"]`
     - *Action:* Click `03. EOI BURN (PLANNED)`.
     - *Verification:* Selected maneuver ID is `mnv-flyby-01`.
  4. **`step-03-maneuver-validation` (`/trajectory`):**
     - *Instruction:* Validate propellant reserves and orbital corridor limits. Click `[ VALIDATE TRAJECTORY ]`.
     - *Target:* `button:has-text("VALIDATE")`
     - *Action:* Click `[ VALIDATE TRAJECTORY ]`.
     - *Verification:* Validation report is generated (`validationResult !== undefined`).
  5. **`step-03-timeline-scrubbing` (`/trajectory`):**
     - *Instruction:* Scrub the bottom mission timeline from Day 180 to Day 195 to preview spacecraft trajectory progression through Jovian arrival and Europa encounter.
     - *Target:* `[data-tutorial-id="mission-timeline-bar"]`
     - *Action:* Interact with timeline scrubber or play/pause button.
     - *Verification:* Interaction recorded.
  6. **`step-03-certify-launch` (`/trajectory`):**
     - *Instruction:* Execute Mission Readiness Review certification and authorize launch to begin flight operations.
     - *Target:* `button:has-text("CERTIFY")` or `button:has-text("AUTHORIZE")`
     - *Action:* Click `[ CERTIFY MISSION READINESS ]` / `[ AUTHORIZE LAUNCH & PROCEED ]`.
     - *Verification:* `snapshot.isLaunchAuthorized === true` and route is `/operations`.

---

### Module 04: Flight Operations & Payload Execution
- **Page:** `/operations`
- **Total Steps:** 6 steps
- **Detailed Step Sequence:**
  1. **`step-04-operations-overview` (`/operations`):**
     - *Instruction:* AETHON is active in Jovian space. Monitor left telemetry (Power/Thermal), center 3D viewport, right telemetry (Propulsion/Navigation), and bottom flight controls.
     - *Target:* `[data-tutorial-id="operations-viewport"]`
     - *Action:* Click `[ NEXT ]`.
     - *Verification:* User acknowledgment.
  2. **`step-04-time-controls` (`/operations`):**
     - *Instruction:* Time management: Deep-space missions span years. Use the `+1h`, `+24h` buttons or warp multipliers (`1x`, `5x`, `10x`) to advance mission elapsed time.
     - *Target:* `[data-tutorial-id="met-clock-controls"]`
     - *Action:* Step time or adjust warp multiplier.
     - *Verification:* `snapshot.metSeconds` has advanced.
  3. **`step-04-communications-recovery` (`/operations`):**
     - *Instruction:* DSN carrier link status: Deep-space communication experiences planetary occultations. Open the Communications console and verify DSN Canberra 70M lock.
     - *Target:* `button:has-text("COMMUNICATIONS")`
     - *Action:* Open Communications modal and click `[ RECOVER LINK ]` if degraded.
     - *Verification:* Communications modal inspected or link verified nominal.
  4. **`step-04-science-processing` (`/operations`):**
     - *Instruction:* Raw telemetry vs. science products: Sensor pulses stored on solid-state storage must be calibrated and processed. Open `[ SCIENCE PROCESSING ]` and click `[ PROCESS OBSERVATION BATCH ]`.
     - *Target:* `button:has-text("SCIENCE PROCESSING")`
     - *Action:* Process observation batch.
     - *Verification:* `SCIENCE_OBSERVATION_PROCESSED` event exists in `snapshot.recentEvents`.
  5. **`step-04-deploy-probe` (`/operations`):**
     - *Instruction:* Surface reconnaissance: Deploy the `PROMETHEUS-IV` subsurface probe from the top status header.
     - *Target:* `button:has-text("GROUND [! DROP]")`
     - *Action:* Click `[ GROUND [! DROP] ]`.
     - *Verification:* `isLanderDeployed === true` or `LANDER_DEPLOYMENT_CONFIRMED` event recorded.
  6. **`step-04-finalize-expedition` (`/operations`):**
     - *Instruction:* When mission criteria are satisfied, conclude active operations and proceed to archival debrief.
     - *Target:* `button:has-text("FINALIZE EXPEDITION & DEBRIEF")`
     - *Action:* Open completion review and confirm debrief.
     - *Verification:* Route is `/debrief` and stage is `MISSION_DEBRIEF`.

---

### Module 05: Mission Debrief & Archival Closure
- **Page:** `/debrief`
- **Total Steps:** 4 steps
- **Detailed Step Sequence:**
  1. **`step-05-debrief-overview` (`/debrief`):**
     - *Instruction:* Welcome to the Archival Debrief. This parchment document preserves the official mission log, Concept Maturity assessment, and dynamic evidence.
     - *Target:* `[data-tutorial-id="debrief-parchment-report"]`
     - *Action:* Click `[ NEXT ]`.
     - *Verification:* User acknowledgment.
  2. **`step-05-evidence-synthesis` (`/debrief`):**
     - *Instruction:* Inspect the findings: Confirmed findings are dynamically generated based on actual science downlinked. If instruments were not operated, findings state `UNKNOWN / NOT RECORDED`.
     - *Target:* `[data-tutorial-id="debrief-science-returned"]`
     - *Action:* Review science returned section.
     - *Verification:* User acknowledgment.
  3. **`step-05-trajectory-replay` (`/debrief`):**
     - *Instruction:* Review the right panel: The 2D Trajectory Replay illustrates the flight path from Earth through Jupiter capture and Europa orbit, with the decision-chain timeline below.
     - *Target:* `[data-tutorial-id="debrief-trajectory-replay"]`
     - *Action:* Inspect replay visual.
     - *Verification:* User acknowledgment.
  4. **`step-05-archive-expedition` (`/debrief`):**
     - *Instruction:* Commit the final archival stamp. Click `[ ARCHIVE THIS EXPEDITION ]` to permanently close the flight record.
     - *Target:* `button:has-text("ARCHIVE THIS EXPEDITION")`
     - *Action:* Click `[ ARCHIVE THIS EXPEDITION ]`.
     - *Verification:* `isArchived === true` and `MISSION_DEBRIEF_ARCHIVED` event verified.

---

## 6. ROUTE AND CONTROL MAPPING

The following matrix maps every guided step to its route, DOM target selector, and authoritative verification condition:

| Step ID | Route | DOM Target Selector | Primary Verification Mechanism | Fallback / Recovery Guidance |
| :--- | :--- | :--- | :--- | :--- |
| `step-01-welcome` | `/` | `header` | Explicit user click on Next | None required |
| `step-01-new-expedition` | `/` | `button:has-text("NEW EXPEDITION")` | `campaign.currentStageId === 'MISSION_SELECTION'` | Click `NEW EXPEDITION` on main menu |
| `step-01-inspect-dossiers`| `/missions` | `[data-tutorial-id="dossier-card-expedition-5"]` | Active selected dossier is `expedition-5` | Click on the rightmost dossier card |
| `step-01-configure-spacecraft` | `/missions` | `button:has-text("CONFIGURE SPACECRAFT")` | `route === '/workshop'` | Click `[ CONFIGURE SPACECRAFT ]` in footer |
| `step-02-workshop-overview` | `/workshop` | `main` | User clicks Next | None required |
| `step-02-camera-controls` | `/workshop` | `[data-tutorial-id="camera-presets-bar"]` | Camera preset button clicked | Click `3/4 ISO`, `FRONT`, `SIDE`, or `REAR` |
| `step-02-power-tradeoff` | `/workshop` | `button:has-text("POWER")` | Category set to `power` | Click `POWER` tab in component catalogue |
| `step-02-instruments-selection` | `/workshop` | `button:has-text("INSTRUMENTS")` | Category set to `instruments` | Click `INSTRUMENTS` tab |
| `step-02-launch-vehicle` | `/workshop` | `[data-tutorial-id="launch-vehicle-selector"]` | `wetMass <= launchVehicle.maxPayloadKg` | Select Falcon Heavy Exp if over mass |
| `step-02-validation-status` | `/workshop` | `[data-tutorial-id="resource-budgets-panel"]` | `overallStatus !== 'FAIL'` | Replace heavy components to resolve failures |
| `step-02-lock-configuration` | `/workshop` | `button:has-text("PROCEED TO TRAJECTORY")` | `route === '/trajectory'` | Resolve warnings/failures and click proceed |
| `step-03-astrodynamics-overview` | `/trajectory` | `main` | User clicks Next | None required |
| `step-03-scale-toggle` | `/trajectory` | `[data-tutorial-id="scale-mode-toggle"]` | Scale mode toggled | Click `[ SCHEMATIC ]` or `[ TRUE 1:1 ]` |
| `step-03-maneuver-inspection` | `/trajectory` | `button:has-text("03. EOI BURN")` | Selected maneuver is `mnv-flyby-01` | Click the 3rd burn in the maneuver list |
| `step-03-maneuver-validation` | `/trajectory` | `button:has-text("VALIDATE")` | `validationResult !== undefined` | Click `[ VALIDATE TRAJECTORY ]` |
| `step-03-timeline-scrubbing` | `/trajectory` | `[data-tutorial-id="mission-timeline-bar"]` | Timeline interaction recorded | Scrub timeline scrubber or click Play |
| `step-03-certify-launch` | `/trajectory` | `button:has-text("CERTIFY")` / `AUTHORIZE` | `snapshot.isLaunchAuthorized === true` | Click `[ CERTIFY MISSION READINESS ]` |
| `step-04-operations-overview` | `/operations` | `main` | User clicks Next | None required |
| `step-04-time-controls` | `/operations` | `[data-tutorial-id="met-clock-controls"]` | `snapshot.metSeconds > baseline` | Click `+1h` or `+24h` to advance clock |
| `step-04-communications-recovery` | `/operations` | `button:has-text("COMMUNICATIONS")` | Comms modal opened or link nominal | Click `[ COMMUNICATIONS ]` in bottom panel |
| `step-04-science-processing` | `/operations` | `button:has-text("SCIENCE PROCESSING")` | `SCIENCE_OBSERVATION_PROCESSED` event | Click `[ PROCESS OBSERVATION BATCH ]` |
| `step-04-deploy-probe` | `/operations` | `button:has-text("GROUND [! DROP]")` | `isLanderDeployed === true` | Click `[ GROUND [! DROP] ]` in top header |
| `step-04-finalize-expedition` | `/operations` | `button:has-text("FINALIZE EXPEDITION")` | `route === '/debrief'` | Open completion review and confirm debrief |
| `step-05-debrief-overview` | `/debrief` | `[data-tutorial-id="debrief-parchment-report"]` | User clicks Next | None required |
| `step-05-evidence-synthesis` | `/debrief` | `[data-tutorial-id="debrief-science-returned"]` | User clicks Next | None required |
| `step-05-trajectory-replay` | `/debrief` | `[data-tutorial-id="debrief-trajectory-replay"]` | User clicks Next | None required |
| `step-05-archive-expedition` | `/debrief` | `button:has-text("ARCHIVE THIS EXPEDITION")` | `MISSION_DEBRIEF_ARCHIVED` event | Click `[ ARCHIVE THIS EXPEDITION ]` |

---

## 7. PERSISTENCE STRATEGY

### 7.1 Separation from Campaign Saves
To satisfy Critical Rule #4 and Rule #8, the tutorial persistence service operates **completely isolated** from the authoritative campaign persistence (`src/campaign/campaignPersistence.ts`):

- **Campaign Key:** `sector17_campaign_save_EXPEDITION-V` (contains FlightComputer state, subsystem health, event logs).
- **Tutorial Storage Key:** `sector17_tutorial_progress_v1` (contains only user tutorial progress).

### 7.2 Persistence Data Schema

```typescript
export interface TutorialStorageSchema {
  version: number;               // Schema version (currently 1)
  hasCompletedTutorial: boolean;  // Overall completion flag
  currentModuleId: TutorialModuleId;
  currentStepId: string;
  completedStepIds: string[];
  completedModuleIds: TutorialModuleId[];
  lastUpdatedTimestamp: number;
}
```

### 7.3 Resilience & Edge-Case Handling
1. **Corrupted Storage Recovery:** If parsing `localStorage.getItem('sector17_tutorial_progress_v1')` throws or fails schema validation, the service resets to default initial state without throwing.
2. **In-Memory Fallback:** If `window.localStorage` is restricted (e.g. headless tests or private browsing), an internal `Map<string, string>` fallback is used seamlessly.
3. **Independent Reset:** A dedicated method `tutorialPersistence.reset()` clears tutorial state while preserving active simulation progress.

---

## 8. VISUAL DESIGN SPECIFICATION

The tutorial user interface adheres strictly to SECTOR 17's established design tokens (`src/theme/tokens.ts`):

### 8.1 Visual Foundations & Palette
- **Backdrop Scrim:** Semi-transparent radial vignette `rgba(4, 6, 10, 0.72)` blurring background elements slightly (`backdrop-blur-[1.5px]`).
- **Spotlight Border:** Technical Cyan (`#7FB7D4`) with double thin outline:
  - Inner rule: `1.5px solid #7FB7D4`
  - Outer glow: `0 0 16px rgba(127, 183, 212, 0.35)`
  - Corner brackets: Authentic 4-corner targeting brackets (4px corner length).
- **Directive Card Container:**
  - Background: Deep Hull Black (`#0D1116`) with 95% opacity.
  - Border: Subtle aerospace rule (`#2B3642`) with technical cyan top edge (`#7FB7D4`).
  - Header Tag: Muted gold (`#B5733C`) or cyan (`#7FB7D4`) badge displaying `[ FLIGHT DIRECTIVE // STEP 2 OF 7 ]`.
  - Body Text: High-contrast parchment cream (`#E6E2D6`) in `font-sans` with code identifiers in `font-mono`.

### 8.2 Intelligent Positioning (Non-Obscuring)
The tutorial card must never cover the target control, 3D viewport center, or critical telemetry:
- Target in top half of screen $\rightarrow$ Card docks to bottom quadrant (`bottom: 32px`).
- Target in bottom half of screen $\rightarrow$ Card docks to top quadrant (`top: 32px`).
- Target in left panel $\rightarrow$ Card docks to right panel (`right: 32px`).
- Target in right panel $\rightarrow$ Card docks to left panel (`left: 32px`).
- Responsive fallback for viewports $< 768\text{px}$: Card docks fixed at bottom with compact 2-line text and collapsible technical notes.

---

## 9. ACCESSIBILITY STRATEGY (A11Y)

1. **Non-Blocking Ambient Mode:**
   - The tutorial overlay uses `pointer-events: none` everywhere except inside the target spotlight cutout and the instruction card itself. Users can click surrounding elements naturally.
2. **Keyboard Navigation:**
   - Keyboard hotkey `Escape`: Pauses guided tutorial or dismisses handbook modal.
   - Hotkey `?` or `H`: Toggles contextual help inspection mode.
   - Full `Tab` focus cycle inside the directive card (`Next`, `Back`, `Skip`, `Handbook`).
3. **Screen Readers (ARIA):**
   - The directive card is marked with `role="region"` and `aria-live="polite"`.
   - Steps announce: *"Flight Directive: [Title]. [Instruction]. Action required: [Expected Action]."*
4. **Reduced Motion Support:**
   - Detects `@media (prefers-reduced-motion: reduce)`.
   - Disables pulsing spotlight glow and replaces animated translations with instant cuts.

---

## 10. MISSION HANDBOOK: 15 TECHNICAL CHAPTERS

The Handbook (`MissionHandbookModal`) provides self-paced documentation accessible independently:

1. **Chapter 01: Mission Briefing (Europa Survey):** Scientific rationale for targeting Europa's subterranean ocean and Galileo/Voyager mission heritage.
2. **Chapter 02: Spacecraft Architecture (AETHON):** Structural truss design, electronics vault radiation shielding, and Europa Clipper design parallels.
3. **Chapter 03: Mass Budgets & Payload Limits:** Structural factor, payload margins, and launch vehicle injection ceilings.
4. **Chapter 04: Electrical Power Subsystem (EPS):** Inverse-square law solar irradiance falloff at 5.2 AU vs. Plutonium-238 eMMRTG radioisotope generation.
5. **Chapter 05: Thermal Control Subsystem (TCS):** Active ammonia loop heat pipes vs. multi-layer aerogel insulation in extreme Jovian cold.
6. **Chapter 06: Propulsion & The Rocket Equation:** Specific impulse ($I_{sp}$), propellant mass fractions, and Tsiolkovsky $\Delta v$ mechanics.
7. **Chapter 07: Jovian Astrodynamics & Coordinate Frames:** NAIF SPICE coordinate systems, Jovian gravity well ($\mu_{\text{Jupiter}}$), and Laplace resonance.
8. **Chapter 08: Interplanetary Trajectory & Maneuver Planning:** Mars-Earth-Gravity-Assist (MEGA), Jupiter Orbit Insertion (JOI), and Europa orbital capture corridors.
9. **Chapter 09: Flight Operations & Time Acceleration:** Real-time flight computers, telemetry packetization, and mission elapsed time (MET) stepping.
10. **Chapter 10: Deep Space Network (DSN) Communications:** 70m Goldstone, Madrid, and Canberra stations, Ka-band RF links, and occultation signal drops.
11. **Chapter 11: Scientific Instrument: REASON Ice Radar:** Dual-frequency 9 MHz and 60 MHz radar sounding through 30 km ice crust.
12. **Chapter 12: Scientific Instrument: MASPEX Mass Spectrometer:** Gas chromatography, volatile organic sampling, and parts-per-trillion sensitivity.
13. **Chapter 13: Ground Probe Deployment (PROMETHEUS-IV):** Terminal powered descent sequence and surface ice telemetry interface.
14. **Chapter 14: Mission Evaluation & Concept Maturity:** Concept Maturity Level (CML) frameworks and evidence-based readiness evaluation.
15. **Chapter 15: Glossary & NASA Citations:** Acronym decoder (JOI, EOI, MET, DSN, CML, TCS, EPS, Isp) and direct citations to NASA/JPL Horizons and NAIF.

---

## 11. TESTING STRATEGY

The existing test baseline of **657 passed tests across 55 suites** must remain completely intact. The tutorial system will be verified with dedicated test suites:

### Test Suites to Implement in Phase 9.1.3:
1. **`tests/tutorialStateAndPersistence.test.ts` (~12 tests):**
   - Verifies default initial state.
   - Verifies advancing steps and marking modules completed.
   - Verifies localStorage save and restore.
   - Verifies corrupted localStorage recovery.
   - Verifies independent tutorial reset without affecting campaign save data.
2. **`tests/tutorialVerificationEngine.test.ts` (~15 tests):**
   - Tests verification predicates across all 27 steps against live `SimulationSnapshot` instances.
   - Tests auto-advance conditions.
   - Tests recovery hint generation on failed verification.
3. **`tests/tutorialOverlayAndSpotlight.test.tsx` (~10 tests):**
   - Mounts `TutorialOverlay` inside mocked router.
   - Verifies spotlight bounding rect calculation.
   - Verifies non-obscuring positioning logic.
   - Verifies keyboard shortcuts (`Escape`, `Tab`, `?`).
4. **`tests/missionHandbook.test.tsx` (~8 tests):**
   - Verifies rendering of all 15 handbook chapters.
   - Tests search filtering across articles.
   - Verifies NASA citations and provenance badges.
5. **`tests/campaignTutorialIntegration.test.tsx` (~10 tests):**
   - End-to-end traversal of Module 01 through Module 05 while advancing actual campaign stages.
   - Verifies zero regressions in existing simulation runtime.

---

## 12. RISKS, UNRESOLVED QUESTIONS & MITIGATION STRATEGIES

| Risk / Question | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| **DOM Element Timing:** 3D canvases and modals mount asynchronously; target element may not exist at step start. | Spotlight could fail to locate target. | Verification engine uses a polling selector observer (`MutationObserver` + fallback viewport center reticle) if target element is momentarily unmounted. |
| **User Deviates from Guided Path:** User clicks back to Main Menu or navigates to an unexpected route mid-tutorial. | Tutorial step route mismatch. | `TutorialProvider` listens to `location.pathname`. If current route does not match step route, displays a gentle notice: *"Target control is on [Route]. Click here to return to step."* |
| **Power Reserve Warning Confusion:** User equips solar arrays, seeing 3.2% reserve with an active `WARNING`. | User assumes configuration is invalid and cannot progress. | Step 02-06 specifically clarifies that `WARNING` is acceptable for flight and guides the user to proceed. |
| **Mobile / Small Screen Responsiveness:** Desktop aerospace layout has limited screen space on mobile viewports. | Spotlight/dialog may cover content. | Dialog automatically switches to a compact bottom sheet on screens $< 768\text{px}$ with a collapsible notes drawer. |

---

## 13. EXACT IMPLEMENTATION SEQUENCE (PHASE 9.1.2 ONWARD)

Implementation should proceed in 4 strictly sequential phases:

```
┌──────────────────────────────────────────────────────────────────┐
│ Phase 9.1.2: Core Architecture & Data Registry                   │
│ - Create types.ts, tutorialPersistence.ts, stepRegistry.ts       │
│ - Create handbookArticles.ts (15 chapters)                       │
│ - Implement TutorialProvider & useTutorial hook                  │
└────────────────────────────────┬─────────────────────────────────┘
                                 │
                                 ▼
┌──────────────────────────────────────────────────────────────────┐
│ Phase 9.1.3: Overlay, Spotlight & Interactive UI Components      │
│ - Implement TutorialOverlay, TutorialSpotlight, TutorialDialog   │
│ - Implement TutorialProgressBar, TutorialHUDButton               │
│ - Implement MissionHandbookModal                                 │
└────────────────────────────────┬─────────────────────────────────┘
                                 │
                                 ▼
┌──────────────────────────────────────────────────────────────────┐
│ Phase 9.1.4: Screen Target Hooks & Verification Wiring           │
│ - Add non-invasive data-tutorial-id attributes to key screens    │
│ - Integrate TutorialOverlay into App.tsx                         │
│ - Wire live verification across all 5 modules                    │
└────────────────────────────────┬─────────────────────────────────┘
                                 │
                                 ▼
┌──────────────────────────────────────────────────────────────────┐
│ Phase 9.1.5: Verification, Testing & Polish                      │
│ - Write 5 dedicated test suites (~55 new tests)                  │
│ - Verify 0 regressions on baseline (657/657 tests)               │
│ - Verify production build and create Phase 9.1 delivery report   │
└──────────────────────────────────────────────────────────────────┘
```

---

## 14. FILES EXPECTED TO BE CREATED OR MODIFIED

### New Files to Create (14 files):
1. `src/features/tutorial/types.ts`
2. `src/features/tutorial/context/TutorialContext.tsx`
3. `src/features/tutorial/services/tutorialPersistence.ts`
4. `src/features/tutorial/services/stepVerificationEngine.ts`
5. `src/features/tutorial/components/TutorialOverlay.tsx`
6. `src/features/tutorial/components/TutorialSpotlight.tsx`
7. `src/features/tutorial/components/TutorialDialog.tsx`
8. `src/features/tutorial/components/TutorialProgressBar.tsx`
9. `src/features/tutorial/components/TutorialHUDButton.tsx`
10. `src/features/tutorial/components/handbook/MissionHandbookModal.tsx`
11. `src/features/tutorial/data/handbookArticles.ts`
12. `src/features/tutorial/data/stepRegistry.ts`
13. `src/features/tutorial/data/modules/module01_to_05.ts`
14. `src/features/tutorial/index.ts`

### Existing Files with Minimal, Non-Breaking Additions:
1. `src/App.tsx`: Wrap application in `<TutorialProvider>` and mount `<TutorialOverlay />`.
2. `src/features/screens/MainMenuScreen.tsx`: Add `data-tutorial-id` on header and menu buttons.
3. `src/features/screens/MissionSelectionScreen.tsx`: Add `data-tutorial-id` on cards and configure button.
4. `src/features/screens/SpacecraftWorkshopScreen.tsx`: Add `data-tutorial-id` on tabs, presets, and proceed button.
5. `src/features/screens/TrajectoryPlannerScreen.tsx`: Add `data-tutorial-id` on scale toggle, maneuvers, and authorize button.
6. `src/features/screens/MissionOperationsScreen.tsx`: Add `data-tutorial-id` on telemetry panels, DSN button, science button, and lander drop.
7. `src/features/screens/MissionDebriefScreen.tsx`: Add `data-tutorial-id` on report sections and archive button.

*Note: All data attribute additions are strictly passive and have zero effect on component styling, runtime logic, or existing test queries.*

---

## 15. CONCLUSION & RECOMMENDATION

The interactive tutorial architecture specified in this blueprint provides a complete, aerospace-grade onboarding curriculum without modifying simulation rules, disturbing campaign progression, or compromising existing test coverage.

**Recommendation:**  
Proceed with implementation starting at **Phase 9.1.2** (Core Architecture & Data Registry) upon user approval.

---
*Report certified in Phase 9.1.1 (Architecture & Implementation Design).*  
*SECTOR 17 is an independent student project developed for NASA Space Apps Challenge 2026. NASA does not endorse SECTOR 17.*
