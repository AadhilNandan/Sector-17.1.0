# SECTOR 17 — PHASE 7.4.1 AUDIT REPORT
## TRAJECTORY PLANNER: PRE-IMPLEMENTATION VISUAL, SPATIAL & ENGINEERING AUDIT
### Jovian Transfer & Europa Approach Operations

**Audit Milestone:** Phase 7.4.1 — Visual & Spatial Architecture Audit  
**Repository:** `C:\Users\Aadhil\SECTOR 17`  
**Target Screen:** `/trajectory` (`TrajectoryPlannerScreen.tsx`)  
**Status:** AUDIT COMPLETE (Read-Only Investigation; no changes applied)

---

### 1. Executive Summary & Problem Statement

An engineering audit was performed on the Trajectory Planner workstation in response to visual instability observed across camera rotation, zooming, and viewport resizing:
1. **Planetary Distortion & Scale Instability:** In wide zoom states, Jupiter shrinks to an indistinct sphere; in close zoom states, Jupiter and Europa expand excessively, clipping the top and right viewport edges and obscuring trajectory arcs.
2. **Overlay Detachment:** 2D DOM annotations (`YOU ARE HERE`, `TMI BURN`, `JOI BURN`, `EOC BURN`, `TARGET: EUROPA`, `CLOSEST APPROACH: 420 km`, and `COMMUNICATION WINDOW`) are anchored via static CSS percentage coordinates (`left-[36%]`, `top-[54%]`, etc.). When the 3D camera orbits or zooms, the underlying 3D planets and spacecraft move while the labels remain static, causing severe overlap and spatial disconnection.
3. **Orbital Depth & Frustum Disconnect:** The Three.js `PerspectiveCamera` (FOV 40°) applies steep perspective parallax across objects separated along the Z-axis (`z = -4.0` for Jupiter vs `z = -1.5` for Europa vs `z = 0.4` for AETHON). Azimuthal rotation causes planetary bodies to sweep past each other in unnatural perspective arcs rather than maintaining the curated reference composition.
4. **Telemetry Inconsistency:** Header MET displays authoritative mission time (`snap.formattedMET`, e.g., `T+ 000d 00:00:00`), whereas the bottom timeline is hardcoded to `MET DAY 180 to 195` with `YOU ARE HERE` fixed at Day 184, creating a temporal contradiction during prelaunch and cruise stages.

---

### 2. Architecture Overview

```
src/features/screens/TrajectoryPlannerScreen.tsx (Orchestrator)
 ├── TrajectoryHeader.tsx               (Scale Toggle, Title, Header MET, NASA Reference Trigger)
 ├── OrbitalViewport3D.tsx              (Three.js WebGL Scene + Static HTML Overlay Layer)
 │    ├── Scene & Lighting              (Sun directional light + ambient + rim)
 │    ├── Jupiter & Europa Meshes       (Procedural Canvas Textures, SphereGeometry)
 │    ├── Trajectory Lines              (CatmullRomCurve3, solid & dashed Line objects)
 │    ├── Aethon Mini-Marker            (Group: bus, wings, velocity arrow)
 │    ├── GimbalCompass.tsx             (Dynamic HUD compass driven by camera azimuth/elevation)
 │    └── HTML Annotation Layer        (Static CSS percentage-anchored DIV callouts)
 ├── ManeuverListPanel.tsx              (Right panel: Maneuver list, Δv adjustment sliders, actions)
 ├── MissionTimelineBar.tsx             (Bottom timeline track, milestone markers, telemetry subline)
 └── NasaReferencesModal.tsx            (NASA Eyes, JPL Horizons, NAIF SPICE, GMAT citations)
```

---

### 3. Visual & Spatial Positioning Audit

Comparison between the approved design reference (`media_1794735145172_7a600cd1.jpg`) and the current runtime implementation:

| Visual Element | Target Specification | Current Implementation | Status | Observed Defect |
|---|---|---|---|---|
| **Jupiter** | Upper-middle / upper-right background | World pos `(4.5, 4.2, -4)`, radius `5.8` / `7.0` | **DEFECTIVE** | At default zoom, overlaps `JOI` and `COMM WINDOW`; at close zoom, clips off viewport top/right. |
| **Europa** | Lower-right relative to Jupiter | World pos `(7.2, -0.8, -1.5)`, radius `2.4` / `1.6` | **DEFECTIVE** | Disproportionately large; distance to Jupiter (`6.2` units) is smaller than Jupiter's radius (`7.0` units). |
| **AETHON Spacecraft** | Left/lower-middle on transfer arc | World pos `(-3.5, -0.6, 0.4)` | **PARTIAL** | 3D marker is small; bracket label floats independently as a 2D HTML overlay. |
| **Orbital Transfer Paths** | Continuous sweeping curves connecting insertion to Europa capture | `CatmullRomCurve3` with static world points | **PARTIAL** | Perspective parallax causes curves to clip inside planetary meshes on camera orbit. |
| **`TMI BURN`** | Upper-left trajectory section | HTML `left-[32%] top-[20%]` | **DEFECTIVE** | Fixed 2D CSS percentage; decouples from 3D trajectory node when camera rotates. |
| **`JOI BURN`** | Perijove insertion node near Jupiter | HTML `left-[44%] top-[19%]` | **DEFECTIVE** | Overlapped by Jupiter's upper limb when orbiting or zooming. |
| **`EOC BURN`** | Approaching Europa orbit insertion | HTML `left-[20%] top-[46%]` | **DEFECTIVE** | Static badge; slides across black space when panning/zooming. |
| **`YOU ARE HERE` Reticle** | Directly centered on AETHON mesh | HTML `left-[36%] top-[54%]` | **DEFECTIVE** | Drifts away from the 3D AETHON model whenever the camera rotates. |
| **`COMMUNICATION WINDOW`** | Fan beam between AETHON and Jovian target | Three.js line fan + HTML badge `left-[45%] top-[31%]` | **DEFECTIVE** | 3D fan lines move with scene, but text badge stays fixed at `45%/31%`. |
| **`RADIATION EXPOSURE`** | Anchored to Jovian/Europan magnetosphere rings | HTML `left-[54%] top-[48%]` | **DEFECTIVE** | Fixed screen position; does not track radiation belt geometry. |
| **Target Europa Telemetry** | Clean spacing adjacent to Europa | HTML `right-[24%] top-[45%]` | **DEFECTIVE** | Occluded by Europa mesh when camera zooms in or orbits left. |
| **`CLOSEST APPROACH`** | Tagged on Europa approach curve node | HTML `right-[28%] top-[64%]` | **DEFECTIVE** | Fixed position; drifts from the actual closest-approach curve vertex. |
| **Gimbal Compass** | Top-left HUD corner | Fixed `top-4 left-6` via `GimbalCompass.tsx` | **NOMINAL** | Accurately reflects camera azimuth/elevation in real time. |
| **Bottom Timeline** | Full width at bottom | Fixed footer via `MissionTimelineBar.tsx` | **INCONSISTENT** | Day range hardcoded (180–195) regardless of actual campaign stage MET. |

---

### 4. Root Cause Analysis

#### Root Cause 1: 2D Screen-Space Overlay vs. 3D World-Space Decoupling (Critical)
- **Manifestation:** Labels overlap planets, drift away from trajectory nodes, and appear detached.
- **Source Code:** `OrbitalViewport3D.tsx:611–689`
- **Mechanism:** The labels are rendered as plain HTML `<div>` elements with hardcoded Tailwind CSS percentages (`absolute left-[36%] top-[54%]`, etc.). Meanwhile, the celestial bodies and trajectory nodes exist in Three.js 3D world coordinates. Because no coordinate transformation (`Vector3.project(camera)`) maps 3D world coordinates to screen pixels each frame, any camera orbit or zoom immediately breaks the alignment.

#### Root Cause 2: Extreme Perspective Camera Parallax & Zoom Clamping
- **Manifestation:** Planetary bodies become excessively large or small; composition breaks on rotation.
- **Source Code:** `OrbitalViewport3D.tsx:213, 461–472, 549`
- **Mechanism:**
  1. `camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000)` has a narrow field of view with an unconstrained zoom range (`targetZoom` between `10` and `60`).
  2. At `zoom = 10`, the camera is placed less than 5 units from Jupiter (radius `5.8` or `7.0`), causing Jupiter to fill >150% of the viewport and clip boundaries.
  3. The camera orbits around `targetLook = (panX, panY, -1.0)`. Because Jupiter (`z = -4.0`), Europa (`z = -1.5`), and AETHON (`z = 0.4`) have significant Z-depth disparity, rotating the camera causes extreme perspective parallax where Europa swings across Jupiter's disc.

#### Root Cause 3: Geometrically Inconsistent Celestial Scaling & Spatial Proportions
- **Manifestation:** Europa appears as a massive companion rather than an ice moon; Jupiter and Europa are spatially crowded.
- **Source Code:** `OrbitalViewport3D.tsx:272, 280, 289, 297`
- **Mechanism:**
  - Jupiter is at `(4.5, 4.2, -4)` with radius `5.8` (`schematic`) or `7.0` (`true`).
  - Europa is at `(7.2, -0.8, -1.5)` with radius `2.4` (`schematic`) or `1.6` (`true`).
  - The 3D Euclidean distance between their centers is $\sqrt{(7.2 - 4.5)^2 + (-0.8 - 4.2)^2 + (-1.5 - (-4))^2} \approx 6.2$ units.
  - In `true` mode, Jupiter's radius (`7.0`) is greater than the distance between Jupiter and Europa (`6.2`), which is physically impossible (Europa's actual orbit is 9.6 Jupiter radii away). Even in `schematic` mode, Europa's radius is 41% of Jupiter's radius (physically it is only 2.2%).

#### Root Cause 4: Telemetry & Temporal Asynchrony
- **Manifestation:** Header MET shows `T+ 000d 00:00:00` while timeline shows `Day 184` and `AETHON ARRIVAL (Day 180)` completed.
- **Source Code:** `TrajectoryPlannerScreen.tsx:191–193`, `MissionTimelineBar.tsx:30–38`
- **Mechanism:**
  - `TrajectoryPlannerScreen.tsx` passes a hardcoded `currentDay={184}` to `MissionTimelineBar`.
  - In earlier campaign stages (`ENGINEERING_VALIDATION`), `snap.metSeconds` is `0`, meaning the mission has not launched.
  - The timeline should either display dynamic stages matching the active flight phase (e.g., Earth Departure vs. Jovian Tour) or explicitly indicate that the Jovian approach view represents the planned reference trajectory.

---

### 5. Detailed Engineering & Visual Problem Inventory

#### A. Viewport & Camera Architecture
1. **Unbounded Orbit Orbit-Center:** The camera orbits around `(0, 0, -1)` instead of the composition's barycenter, leading to asymmetric clipping on yaw rotations.
2. **Missing Frustum Bounds:** Zooming is not bounded to a compositionally safe envelope; minimum zoom distance (`10`) is too close to Jupiter's bounding sphere (`7.0`).
3. **Absence of 3D-to-2D Projection Pipeline:** No projection math converts node vectors (`Vector3`) to screen coordinates (`CSS pixels`), leaving HUD badges stranded.

#### B. Planetary Visual Hierarchy
1. **Depth Sorting & Transparency:** Radiation rings (`RingGeometry`) render with `depthTest = true`, clipping through planetary geometry when viewed edge-on.
2. **Atmospheric Lighting Inconsistency:** Sun light vector `(30, 15, 20)` illuminates Jupiter from the upper-right, but Europa's specular highlight reflects differently due to flat point positioning.

#### C. Maneuver List & Astrodynamics
1. **Delta-V Slider Disconnect:** In `ManeuverListPanel.tsx`, the `PROGRADE/RETROGRADE` slider adds artificial delta-v client-side (`adjustedDeltaV`) without evaluating Keplerian orbital changes in `NavigationManager`.
2. **Pre-Executed Status in Fallback Data:** Default fallback maneuver catalog flags `mnv-joi-01` as `isExecuted: true`, even if the player has not yet executed the burn.

---

### 6. Recommended Correction Plan (For Future Implementation)

#### Step 1: Implement Dynamic World-to-Screen Projection Pipeline (`OrbitalViewport3D.tsx`)
- Maintain a collection of 3D anchor points:
  - `jupiterAnchor: Vector3(4.5, 4.2, -4.0)`
  - `europaAnchor: Vector3(7.2, -0.8, -1.5)`
  - `aethonAnchor: Vector3(-3.5, -0.6, 0.4)`
  - `joiAnchor: Vector3(-0.5, 3.2, -1.8)`
  - `closestApproachAnchor: Vector3(6.2, -2.4, -0.8)`
- In the animation loop, call `anchor.clone().project(camera)` to calculate exact pixel coordinates `(x, y) = ((proj.x * 0.5 + 0.5) * width, ((-proj.y * 0.5 + 0.5) * height))`.
- Position HUD labels via dynamic `transform: translate3d(...)`, ensuring annotations stay locked to their respective 3D bodies during pan, orbit, and zoom.

#### Step 2: Establish Compositional Frustum & Constrained Orbit Camera
- Change camera framing:
  - Center of orbit: `(1.5, 1.0, -1.5)` (the optical centroid between AETHON, Jupiter, and Europa).
  - Zoom range clamping: `minZoom = 18.0`, `maxZoom = 38.0`, `defaultZoom = 26.0`.
  - Pitch clamping: `minElevation = 10°`, `maxElevation = 45°` to prevent disorienting edge-on or top-down flips.
  - Yaw clamping: `azimuth = 25°` to `75°` in locked mode, with `FREE ORBIT` allowing 360° with projected label tracking.

#### Step 3: Calibrate Planetary Geometry & Spatial Scale
- **Schematic Mode:**
  - Jupiter radius: `4.5` (scaled down from `5.8`).
  - Europa radius: `1.4` (scaled down from `2.4`).
  - Europa position: `(7.8, -1.8, -1.0)` (increases visual separation to ~8.0 units, preventing limb overlap).
- **True Scale Mode:**
  - Accurately document the 44.8:1 ratio, placing Europa at its scaled orbital distance while providing an optical target reticle so Europa remains selectable.

#### Step 4: Synchronize Mission Telemetry & Timeline MET
- In `TrajectoryPlannerScreen.tsx`, derive `currentDay` from `snap.metSeconds / 86400`.
- If `currentDay < 180` (e.g. prelaunch/cruise), display the Jovian Approach as `PLANNED TRAJECTORY // TARGET PHASE: JOVIAN TOUR (MET DAY 180–195)`, resolving temporal ambiguity.
- Reconcile `availableManeuvers` so burn execution state matches simulation snapshot.

---

### 7. Files Requiring Modification (Phase 7.4.2 Implementation Scope)

1. `src/features/trajectory-planner/components/OrbitalViewport3D.tsx`
   - Implement `useRef` for screen-projected HUD badge coordinates.
   - Refactor camera orbit bounds, pivot center, and zoom limits.
   - Adjust Jupiter/Europa radii and separation vectors.
2. `src/features/screens/TrajectoryPlannerScreen.tsx`
   - Connect timeline MET to authoritative `snap.metSeconds`.
   - Reconcile fallback maneuvers with simulation execution status.
3. `src/features/trajectory-planner/components/MissionTimelineBar.tsx`
   - Support dynamic phase labeling for pre-arrival vs. arrival timeline ranges.
4. `src/features/trajectory-planner/components/ManeuverListPanel.tsx`
   - Connect prograde/normal fine-tuning to authoritative burn parameter validation.
5. `tests/trajectoryPlannerWorkstation.test.tsx`
   - Update tests to verify dynamic projected coordinate anchoring and zoom clamping.

---

### 8. Regression Risks & Verification Strategy

| Risk | Mitigation |
|---|---|
| **Headless Test Failure:** WebGL projection math (`project(camera)`) might throw in `happy-dom`. | Provide graceful fallback in `isWebGLAvailable() === false` returning fixed schematic coordinates for testing. |
| **Performance Overhead:** Re-projecting 8 vectors on every frame could cause layout thrashing. | Use React state updates throttled to animation frames or mutate transform refs directly via `requestAnimationFrame`. |
| **Simulation Mutability:** Modifying maneuver adjustment sliders might accidentally mutate frozen state. | Ensure all fine-tuning adjustments produce immutable parameter copies. |

---

### 9. Conclusion & Next Action

The audit confirms that the visual problems are **not** merely a zoom level issue, but the direct result of:
1. Complete decoupling between 2D HTML percentage overlays and 3D Three.js world space.
2. Over-scaled celestial spheres placed closer together than Jupiter's physical radius.
3. Unconstrained perspective camera orbit around an arbitrary pivot point.

**Awaiting user authorization to proceed with Phase 7.4.2 implementation.**
