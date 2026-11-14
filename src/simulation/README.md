# SECTOR 17 — Simulation Physics Engine
## Phase 1: Core Astrodynamics & Rocket Equation Module

The `src/simulation/` package provides a standalone, framework-independent mathematical foundation for simulating space mission trajectories, velocity budgets, and rocket propulsion systems.

All modules are written in pure TypeScript, have zero React or DOM dependencies, and operate strictly in standard SI units internally.

---

## 1. Mathematical Equations & Formulations

### A. Tsiolkovsky Rocket Equation
Computes the velocity increment ($\Delta V$) achievable by a rocket stage in vacuum without gravity or aerodynamic drag:

$$\Delta V = I_{sp} \cdot g_0 \cdot \ln\left(\frac{m_0}{m_f}\right) = c \cdot \ln\left(\frac{m_0}{m_f}\right)$$

Where:
- $m_0$: Initial total wet mass (dry structure + payload + propellant) $[\text{kg}]$
- $m_f$: Final burnout dry mass $[\text{kg}]$
- $I_{sp}$: Specific impulse $[\text{s}]$
- $g_0$: Standard acceleration of gravity on Earth ($9.80665 \text{ m/s}^2$)
- $c = I_{sp} \cdot g_0$: Effective exhaust velocity $[\text{m/s}]$

#### Inverted Relations:
- **Mass Ratio:**
  $$R = \frac{m_0}{m_f} = e^{\frac{\Delta V}{I_{sp} \cdot g_0}}$$
- **Required Propellant Mass:**
  $$m_{\text{prop}} = m_{\text{dry}} \cdot \left(e^{\frac{\Delta V}{I_{sp} \cdot g_0}} - 1\right)$$
- **Propellant Mass Fraction:**
  $$\zeta = \frac{m_{\text{prop}}}{m_0} = 1 - \frac{1}{R}$$

---

### B. Vis-Viva Equation
Computes instantaneous orbital speed of an object moving under a central gravitational field:

$$v = \sqrt{\mu \cdot \left(\frac{2}{r} - \frac{1}{a}\right)}$$

Where:
- $v$: Orbital speed $[\text{m/s}]$
- $\mu = G \cdot M$: Standard gravitational parameter of the central body $[\text{m}^3/\text{s}^2]$ ($\mu_\odot = 1.32712440018 \times 10^{20} \text{ m}^3/\text{s}^2$ for the Sun)
- $r$: Current radial distance from the central body center of mass $[\text{m}]$
- $a$: Semi-major axis of the orbit $[\text{m}]$ ($a > 0$ for elliptical orbits, $a < 0$ for hyperbolic)

---

### C. Idealized Two-Body Hohmann Transfer
Computes the elliptical transfer orbit between two concentric, coplanar circular orbits:

- **Transfer Orbit Semi-Major Axis:**
  $$a_{\text{trans}} = \frac{r_1 + r_2}{2}$$
- **One-Way Transfer Duration:**
  $$T_{\text{trans}} = \frac{P}{2} = \pi \sqrt{\frac{a_{\text{trans}}^3}{\mu}}$$
- **Circular Orbital Velocities:**
  $$v_{c1} = \sqrt{\frac{\mu}{r_1}}, \quad v_{c2} = \sqrt{\frac{\mu}{r_2}}$$
- **Perihelion & Aphelion Transfer Velocities:**
  $$v_{t1} = \sqrt{\mu \left(\frac{2}{r_1} - \frac{1}{a_{\text{trans}}}\right)}, \quad v_{t2} = \sqrt{\mu \left(\frac{2}{r_2} - \frac{1}{a_{\text{trans}}}\right)}$$
- **Impulsive Delta-V Burns:**
  $$\Delta V_1 = |v_{t1} - v_{c1}|, \quad \Delta V_2 = |v_{c2} - v_{t2}|, \quad \Delta V_{\text{total}} = \Delta V_1 + \Delta V_2$$

---

### D. Hyperbolic Excess Velocity ($v_\infty$) & Characteristic Energy ($C_3$)
Relates hyperbolic departure or arrival asymptotes to launch injection energy:

$$C_3 = v_\infty^2, \quad v_\infty = \sqrt{C_3}$$

Where $C_3$ is expressed in $\text{m}^2/\text{s}^2$ (SI) or $\text{km}^2/\text{s}^2$ (standard aerospace notation).

---

## 2. API Reference & Available Functions

### `physics/rocketEquation.ts`
- `calculateEffectiveExhaustVelocity(ispSeconds: number): number`
- `calculateMassRatio(deltaVMps: number, ispSeconds: number): number`
- `calculatePropellantMass(dryMassKg: number, deltaVMps: number, ispSeconds: number): number`
- `calculateFinalMass(initialMassKg: number, propellantMassKg: number): number`
- `calculateDeltaV(initialMassKg: number, finalMassKg: number, ispSeconds: number): number`
- `calculatePropellantFraction(propellantMassKg: number, initialMassKg: number): number`
- `calculateRocketPerformance(dryMassKg: number, deltaVMps: number, ispSeconds: number): RocketPerformanceResult`

### `physics/orbitalMechanics.ts`
- `auToMetres(au: number): number`
- `metresToAu(metres: number): number`
- `secondsToDays(seconds: number): number`
- `daysToYears(days: number): number`
- `kmPerSecToMetersPerSec(kmPerSec: number): number`
- `metersPerSecToKmPerSec(metersPerSec: number): number`
- `calculateVisVivaVelocity(r: number, a: number, mu?: number): number`
- `calculateC3FromVInfinity(vInfinityMps: number): number`
- `calculateVInfinityFromC3(c3M2ps2: number): number`
- `km2ps2ToM2ps2(c3Km2ps2: number): number`
- `m2ps2ToKm2ps2(c3M2ps2: number): number`
- `calculateHohmannTransfer(params: HohmannTransferParams): HohmannTransferResult`

---

## 3. Assumptions and Known Limitations

### Rocket Propulsion Assumptions
1. **Single-Stage Vacuum Burns:** Calculations model a single stage with constant specific impulse. Multi-stage separation and staging drop-offs are not included in the basic equations.
2. **Impulsive Burn Approximation:** Assumes maneuvers occur instantaneously without gravity gradient losses ($\Delta V_{\text{grav}} = 0$).
3. **Vacuum Operation:** No aerodynamic drag losses are modeled ($\Delta V_{\text{drag}} = 0$).
4. **100% Usable Propellant:** Assumes complete fuel burn without unburnable ullage or residual reserves unless explicitly budgeted.

### Astrodynamics Assumptions
1. **Two-Body Point Mass Gravity:** Only the central body's gravitational field is modeled. N-body gravitational perturbations from other planets, non-spherical planetary mass distributions ($J_2$), and solar radiation pressure are omitted.
2. **Coplanar Circular Orbits:** Assumes departure and arrival planetary orbits are perfectly circular and lie in the same orbital plane (zero inclination $i = 0$ and zero eccentricity $e = 0$).
3. **Heliocentric Transfer Benchmarks:** The Hohmann transfer computes orbital velocity between heliocentric orbits, and does not include planetary gravity assist trajectories (e.g., Mars-Earth Gravity Assists [MEGA] used by Europa Clipper).

> **IMPORTANT DISTINCTION:** The Hohmann transfer provides the **theoretical minimum-energy benchmark** for interplanetary flight. Real operational outer solar system missions (such as NASA's Europa Clipper, Galileo, or Cassini) use multi-gravity assists and deep-space maneuvers, yielding transfer times of **3 to 6 years**, rather than direct Hohmann transfers.

---

## 4. Validated Reference Examples

### Example 1: Earth-to-Jupiter Hohmann Transfer
- **Inputs:**
  - Initial radius ($r_1$): $1.0\text{ AU} = 149,597,870,700\text{ m}$
  - Final radius ($r_2$): $5.2\text{ AU} = 777,908,927,640\text{ m}$
  - Central gravitational parameter ($\mu_\odot$): $1.32712440018 \times 10^{20}\text{ m}^3/\text{s}^2$
- **Calculated Results:**
  - Transfer semi-major axis ($a$): $3.10\text{ AU} = 463,753,399,170\text{ m}$
  - One-way transfer duration: $86,124,275.5\text{ seconds}$
  - Transfer time in days: **$996.81\text{ days}$** ($\approx 2.73\text{ Julian years}$)
  - Earth circular speed ($v_{c1}$): $29,784.7\text{ m/s}$ ($29.78\text{ km/s}$)
  - Jupiter circular speed ($v_{c2}$): $13,061.5\text{ m/s}$ ($13.06\text{ km/s}$)
  - Heliocentric departure impulse ($\Delta V_1$): $8,791.0\text{ m/s}$ ($8.79\text{ km/s}$)
  - Heliocentric arrival circularization ($\Delta V_2$): $5,643.0\text{ m/s}$ ($5.64\text{ km/s}$)
  - Total heliocentric transfer $\Delta V$: $14,434.1\text{ m/s}$ ($14.43\text{ km/s}$)

---

### Example 2: Spacecraft On-Board Propulsion Budget (SECTOR 17 Reference Case)
- **Inputs:**
  - Dry mass ($m_{\text{dry}}$): $2,340\text{ kg}$
  - Target on-board $\Delta V$: $3,900\text{ m/s}$
  - Engine specific impulse ($I_{sp}$): $325\text{ seconds}$ (Hypergolic bipropellant MMH/NTO)
- **Calculated Results:**
  - Effective exhaust velocity ($c = I_{sp} \cdot g_0$): $3,187.16125\text{ m/s}$
  - Mass ratio ($m_0 / m_f$): **$3.399587$**
  - Required propellant mass ($m_{\text{prop}}$): **$5,615.035\text{ kg}$**
  - Total initial wet mass ($m_0$): **$7,955.035\text{ kg}$**
  - Propellant mass fraction ($\zeta$): **$70.58\%$** ($0.70585$)
  - Check: Achievable $\Delta V = 325 \cdot 9.80665 \cdot \ln(7955.035 / 2340) = 3,900.00\text{ m/s}$ (Exact match).
