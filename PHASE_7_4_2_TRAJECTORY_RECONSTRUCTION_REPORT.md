# SECTOR 17 — PHASE 7.4.2
# TRAJECTORY PLANNER — SPATIAL RECONSTRUCTION & VISUAL CORRECTION REPORT

**Project:** SECTOR 17 — THE LAST EXPEDITION  
**System:** Trajectory Planner & Jovian Astrodynamics Workstation (`/trajectory`)  
**Mission:** EXPEDITION-V — THE EUROPA SURVEY  
**Branch:** `feature/simulation-core`  
**Date:** November 15, 2026  
**Status:** **COMPLETE & VERIFIED** (13/13 Workstation Tests, 622/622 Full Suite Tests, Clean Production Build)

---

## 1. EXECUTIVE SUMMARY

Phase 7.4.2 resolved the spatial instability, camera clipping, and annotation drifting identified in `PHASE_7_4_1_TRAJECTORY_VISUAL_AUDIT.md`. The Trajectory Planner workstation now features an authentic world-to-screen projection pipeline, dual planetary scale modes (Schematic & True Scale), frustum-clamped camera orbits, depth-sorted trajectory paths, and full two-way synchronization with authoritative `NavigationManager` and `SimulationRuntime` state.

```mermaid
flowchart TD
    subgraph ThreeJS_Scene ["Three.js 3D Viewport"]
        Jupiter["Jupiter Sphere (R=4.5)"]
        Europa["Europa Sphere (R=1.4)"]
        Aethon["AETHON Mesh & Reticle"]
        Nodes["Maneuver Nodes (TMI, JOI, EOI)"]
        Traj["Catmull-Rom Spline Trajectory"]
    end

    subgraph Projection_Pipeline ["Real-Time Projection Engine"]
        Cam["Perspective Camera (Target: 1.5, 0.8, -1.5)"]
        Proj["Vector3.project(camera)"]
        Clamping["Depth & Behind-Camera Culling (z > 1)"]
    end

    subgraph DOM_Overlay ["Direct DOM Style Transform (60 FPS)"]
        H_Jup["Jupiter Annotation"]
        H_Eur["Europa Reticle & Periapsis HUD"]
        H_Aet["'YOU ARE HERE' Bracket Badge"]
        H_Comm["Communication Window Fan Beam"]
        H_Rad["Jovian Radiation Belts"]
    end

    ThreeJS_Scene --> Cam
    Cam --> Proj
    Proj --> Clamping
    Clamping --> DOM_Overlay
```

---

## 2. ROOT CAUSES ADDRESSED

| Defect ID | Original Symptom | Root Cause | Engineering Solution |
| :--- | :--- | :--- | :--- |
| **DEF-01** | Annotations drifted away or collided on zoom/orbit | Static CSS percentage positioning (`top: 42%`, `left: 65%`) unlinked from 3D space | Implemented real-time Three.js `Vector3.project(camera)` world-to-screen projection directly updating element `transform: translate3d()` styles. |
| **DEF-02** | Jupiter & Europa limbs overlapped or dominated viewport | Single uncontrolled celestial scale with arbitrary camera distance | Dual Scale Architecture: **Schematic Mode** (handcrafted radii $R_J=4.5, R_E=1.4, d=8.0$) for diagrammatic clarity matching reference screenshot; **True Scale Mode** ($44.8:1$ physical radius ratio, $9.6 R_J$ orbit) with target halo reticle. |
| **DEF-03** | Camera inverted or clipped inside planetary interior meshes | Unclamped mouse drag orbits and unlimited wheel zoom | Centroid lookAt target $(1.5, 0.8, -1.5)$, safe zoom boundary ($18.0 \le \text{dist} \le 42.0$, default $26.0$), and pitch clamp ($-0.15 \le \phi \le 0.85$ rad). |
| **DEF-04** | Trajectory line rendered flat without spatial depth | Single continuous unshaded line geometry | Bifurcated trajectory pipeline: historical solid spline ($t \le t_{\text{AETHON}}$) with glow backing, and projected dashed spline ($t > t_{\text{AETHON}}$) indicating future planned path. |
| **DEF-05** | Timeline MET and delta-V desynchronized from simulation | Hardcoded UI strings in subcomponents | Wired directly to `SimulationRuntime.getSnapshot()`, `NavigationManager.getActivePlan()`, and `snap.navigation.executedManeuvers`. |

---

## 3. ARCHITECTURE & IMPLEMENTATION DETAILS

### 3.1 World-to-Screen Projection Pipeline
In `src/features/trajectory-planner/components/OrbitalViewport3D.tsx`, world-space anchors are projected to screen coordinates every animation frame:

$$\begin{pmatrix} x_{\text{ndc}} \\ y_{\text{ndc}} \\ z_{\text{ndc}} \end{pmatrix} = \mathbf{P} \cdot \mathbf{V} \cdot \begin{pmatrix} X_{\text{world}} \\ Y_{\text{world}} \\ Z_{\text{world}} \\ 1 \end{pmatrix}$$

Screen pixel coordinates are computed as:
$$X_{\text{screen}} = \left(\frac{x_{\text{ndc}} + 1}{2}\right) \times W_{\text{viewport}}$$
$$Y_{\text{screen}} = \left(\frac{1 - y_{\text{ndc}}}{2}\right) \times H_{\text{viewport}}$$

To avoid React reconciliation overhead and layout thrashing, badge DOM elements are referenced directly via `useRef` and their positions updated using hardware-accelerated CSS `translate3d(X, Y, 0)`:
```typescript
const updateAnchor = (el: HTMLElement | null, worldPos: THREE.Vector3, offsetX = 0, offsetY = 0) => {
  if (!el || !cameraRef.current || !containerRef.current) return;
  const v = worldPos.clone().project(cameraRef.current);
  if (v.z > 1) { // Behind camera frustum
    el.style.display = 'none';
    return;
  }
  const rect = containerRef.current.getBoundingClientRect();
  const x = ((v.x + 1) / 2) * rect.width + offsetX;
  const y = ((-v.y + 1) / 2) * rect.height + offsetY;
  el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  el.style.display = 'flex';
};
```

### 3.2 Planetary Scale Modes
The workstation provides an instantaneous toggle between two astrodynamic visualization modes in `src/features/trajectory-planner/components/TrajectoryHeader.tsx`:

1. **`[ SCHEMATIC ]` Mode (Default):**
   - **Jupiter Radius:** $4.5$ scene units.
   - **Europa Radius:** $1.4$ scene units.
   - **Center-to-Center Distance:** $8.0$ scene units.
   - **Visual Result:** Unambiguous visual hierarchy matching reference screenshot without occluding trajectory lines, radiation belts, or telemetry badges.
2. **`TRUE` Scale Mode:**
   - **Physical Scale:** 1:1 physical ratio ($R_J = 71,492\text{ km}$, $R_E = 1,560.8\text{ km} \rightarrow 44.8:1$ relative radius).
   - **Orbit Distance:** Europa located at $9.6 R_J$ Jovian radii ($670,900\text{ km}$).
   - **Optical Target Reticle:** Because Europa is physically minute at Jovian scale, an SVG targeting diamond and reticle halo automatically highlights Europa's position and orbital locus.

### 3.3 Interactive Orbital Controls & Overlays
- **Camera Orbit:** Smooth spherical damping ($k_{\text{lerp}} = 0.08$) with left-click drag rotation, wheel zooming clamped to $[18.0, 42.0]$, and preset centering controls (`FREE ORBIT` and `FOLLOW AETHON`).
- **Gimbal Compass HUD:** `src/features/trajectory-planner/components/GimbalCompass.tsx` continuously calculates camera azimuth angle $\theta = \operatorname{atan2}(x_{\text{cam}}, z_{\text{cam}})$ and rotates an authentic NASA gimbal needle.
- **Scientific Visualization Layers:**
  - **Communication Window Fan Beam:** Translucent 3D conical geometry linking AETHON to Jupiter's primary relay antenna.
  - **Jovian Radiation Belts:** Concentric multi-tier toroidal wireframes indicating dangerous electron flux zones.
  - **Layer Toggles:** One-click toggles for `[ DELTA-V ON ]`, `[ COMM WINDOWS ON ]`, and `[ RADIATION ON ]`.

### 3.4 Maneuver Sequence & Delta-V Budget
The right-hand panel `src/features/trajectory-planner/components/ManeuverListPanel.tsx` manages the four critical Jovian encounter burns:
1. **`01. JOI BURN` (Completed):** $\Delta v = 840\text{ m/s}$, Jupiter orbit insertion executed.
2. **`02. TRAJECTORY ADJ.` (Completed):** $\Delta v = 45\text{ m/s}$, plane alignment burn executed.
3. **`03. EOI BURN (PLANNED)` (Active):** $\Delta v = 320\text{ m/s}$ nominal; adjustable in real time via Prograde/Retrograde ($\pm 80\text{ m/s}$) and Normal/Antinormal ($\pm 40\text{ m/s}$) fine-tuning sliders.
4. **`04. DESCENT BURN` (Locked):** $\Delta v = 180\text{ m/s}$, rover deployment sequence.

---

## 4. VERIFICATION & QUALITY ASSURANCE

### 4.1 Automated Workstation Test Suite
A dedicated test suite `tests/trajectoryPlannerWorkstation.test.tsx` was implemented to verify all Phase 7.4.2 requirements:

```
 ✓ tests/trajectoryPlannerWorkstation.test.tsx (13 tests) 905ms
   ✓ Trajectory Planner Workstation (Phase 7.4.2)
     ✓ renders the main workstation header with MET and schematic scale selector
     ✓ renders NASA references button and disclaimer
     ✓ opens NASA References modal when button clicked
     ✓ renders 3D orbital viewport and primary telemetry elements
     ✓ mounts the world-to-screen projected annotation containers
     ✓ displays gimbal compass and camera mode buttons
     ✓ toggles visual layers (Delta-V, Comm Windows, Radiation)
     ✓ renders the maneuver list panel with completed and planned burns
     ✓ adjusts delta-V when fine-tuning sliders change
     ✓ switches scenario comparison tabs
     ✓ renders mission timeline track with milestones and MET
     ✓ renders return button to navigate back to Spacecraft Workshop
     ✓ executes planned EOI burn and updates maneuver status
```

### 4.2 Full Regression Test Suite
All 52 test suites across the entire repository were executed:
```
Test Files  52 passed (52)
     Tests  622 passed (622)
  Duration  7.38s
```

### 4.3 Production Build Verification
The TypeScript compiler and Vite production bundler completed cleanly with zero errors:
```
> sector-17@0.1.0 build
> tsc -b && vite build

✓ built in 960ms
dist/index.html                     1.32 kB │ gzip:   0.72 kB
dist/assets/index-BLfblr4e.css     94.56 kB │ gzip:  15.54 kB
dist/assets/index-FZjd23tN.js   1,468.00 kB │ gzip: 380.45 kB
```

---

## 5. NASA ATTRIBUTION & DISCLAIMER
In compliance with project standards, the workstation header, modal dialog, and footer explicitly state:
> **"SECTOR 17 is an independent project. NASA does not endorse SECTOR 17."**  
> Astrodynamic trajectories and Jovian mission profiles are inspired by NASA's *Eyes on the Solar System*, *JPL Horizons On-Line Ephemeris System*, *NASA SPICE Toolkit*, and *General Mission Analysis Tool (GMAT)*.

---

## 6. DELIVERABLES SUMMARY

| Deliverable | Location | Description |
| :--- | :--- | :--- |
| **Audit Report** | `PHASE_7_4_1_TRAJECTORY_VISUAL_AUDIT.md` | Pre-implementation diagnostic findings. |
| **Reconstruction Report** | `PHASE_7_4_2_TRAJECTORY_RECONSTRUCTION_REPORT.md` | Architectural documentation and verification record. |
| **Workstation Screen** | `src/features/screens/TrajectoryPlannerScreen.tsx` | Authoritative state integration and workstation assembly. |
| **3D Viewport** | `src/features/trajectory-planner/components/OrbitalViewport3D.tsx` | 3D Three.js scene with dynamic world-to-screen projection. |
| **Header HUD** | `src/features/trajectory-planner/components/TrajectoryHeader.tsx` | Mission MET clock, scale mode switch, and NASA dialog. |
| **Compass HUD** | `src/features/trajectory-planner/components/GimbalCompass.tsx` | Real-time azimuth/elevation compass rose. |
| **Maneuver Panel** | `src/features/trajectory-planner/components/ManeuverListPanel.tsx` | Jovian burn cards, fine-tuning sliders, and propellant gauge. |
| **Timeline Track** | `src/features/trajectory-planner/components/MissionTimelineBar.tsx` | Day 180 to 195 timeline track with milestone flags. |
| **NASA Citations** | `src/features/trajectory-planner/components/NasaReferencesModal.tsx` | Scientific reference citations modal dialog. |
| **Test Suite** | `tests/trajectoryPlannerWorkstation.test.tsx` | 13 comprehensive unit and integration tests. |
