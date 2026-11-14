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

---

## Phase 2: Spacecraft Engineering Validation Core

The `src/simulation/engineering/` package provides rigorous aerospace engineering evaluation modules for spacecraft mass budgeting, electrical power balance, single-node thermal equilibrium, and multi-subsystem mission feasibility validation.

All modules are written in pure TypeScript, operate strictly in standard SI units (kg, Watts, Kelvin, metres, seconds), and have zero React, DOM, or browser dependencies.

---

## 5. Phase 2 Mathematical Formulations

### A. Spacecraft Mass Budget & Accounting
Spacecraft mass is divided into mutually exclusive, strictly non-overlapping categories to eliminate double-counting:

$$m_{\text{dry}} = m_{\text{bus}} + m_{\text{propDry}} + m_{\text{inst}} + m_{\text{comm}} + m_{\text{power}} + m_{\text{thermal}} + m_{\text{lander}} + m_{\text{rover}} + m_{\text{other}}$$

$$m_{\text{wet}} = m_{\text{dry}} + m_{\text{propellant}}$$

#### Science Payload & Fractions:
In planetary and deep-space science mission design, payload mass comprises scientific instruments, landers, and rovers:
$$m_{\text{payload}} = m_{\text{inst}} + m_{\text{lander}} + m_{\text{rover}}$$

$$\text{Payload Fraction (Wet)} = \frac{m_{\text{payload}}}{m_{\text{wet}}}, \quad \text{Payload Fraction (Dry)} = \frac{m_{\text{payload}}}{m_{\text{dry}}}$$

$$\text{Propellant Fraction} = \zeta = \frac{m_{\text{propellant}}}{m_{\text{wet}}}$$

#### Launch Vehicle Mass Margin:
Against a configured launch vehicle payload capacity limit $m_{\text{launch\_limit}}$:
$$\Delta m_{\text{margin}} = m_{\text{launch\_limit}} - m_{\text{wet}}$$

$$\text{Mass Margin \%} = \frac{\Delta m_{\text{margin}}}{m_{\text{launch\_limit}}} \times 100\%$$

- **Status Assessment:**
  - If $m_{\text{launch\_limit}}$ is undefined: Status is `'UNKNOWN'` (incomplete launch capacity assessment).
  - If $m_{\text{wet}} > m_{\text{launch\_limit}}$: Status is `'EXCEEDED'` (Hard physical limit violation).
  - If $\text{Mass Margin \%} < \text{Threshold}$ (default 10%): Status is `'WARNING'`.
  - Else: Status is `'NOMINAL'`.

---

### B. Electrical Power Budget Engine

#### 1. Solar Array Generation (Inverse-Square Law)
Solar electrical power output scales with the inverse-square of heliocentric distance $r$ from the Sun:

$$P_{\text{solar}}(r) = P_0(1\text{ AU}) \cdot \left(\frac{1\text{ AU}}{r}\right)^2 \cdot \eta_{\text{degradation}} \cdot \eta_{\text{pointing}} \cdot \eta_{\text{operational}}$$

Where:
- $P_0(1\text{ AU})$: Rated electrical power output at 1 Astronomical Unit $[\text{W}]$
- $r$: Heliocentric distance $[\text{AU}]$ ($r > 0$)
- $\eta_{\text{degradation}} \in [0, 1]$: Radiation exposure and micrometeorite cell degradation factor
- $\eta_{\text{pointing}} \in [0, 1]$: Array orientation and sun-tracking cosine efficiency
- $\eta_{\text{operational}} \in [0, 1]$: Thermal derating and operational efficiency

> **Important Distinction:** Solar irradiance ($S_0 \approx 1361 \text{ W/m}^2$) must never be confused with electrical power output ($P$ in Watts), which accounts for total surface area and photovoltaic conversion efficiency.

#### 2. Radioisotope Power Source Generation (RTG / MMRTG)
Radioisotope thermoelectric generators provide continuous power independent of solar distance:

$$P_{\text{RTG}} = P_{\text{rated}} \cdot \eta_{\text{degradation}}$$

Where $P_{\text{rated}}$ is the explicitly specified electrical output in Watts, and $\eta_{\text{degradation}}$ accounts for isotopic radioactive decay (e.g., Pu-238 half-life of 87.7 years) and thermocouple degradation.

> **Engineering Rule:** If an RTG lacks an explicitly verified power output rating, generation is marked as **unknown / incomplete**. Theoretical estimates are never silently invented.

#### 3. Power Consumption & Net Power Balance
Total electrical consumption sums all active subsystem loads:
$$P_{\text{consumption}} = \sum P_{\text{load}, i} = P_{\text{bus}} + P_{\text{comm}} + P_{\text{inst}} + P_{\text{thermal}} + P_{\text{data}} + P_{\text{prop}} + P_{\text{lander}} + P_{\text{rover}} + P_{\text{other}}$$

$$P_{\text{net}} = P_{\text{generation}} - P_{\text{consumption}}$$

$$\text{Power Margin} = P_{\text{net}} \quad [\text{W}]$$

$$\text{Power Reserve \%} = \frac{P_{\text{net}}}{P_{\text{consumption}}} \times 100\% \quad (P_{\text{consumption}} > 0)$$

$$\text{Power Deficit} = \max(0, P_{\text{consumption}} - P_{\text{generation}}) \quad [\text{W}]$$

#### 4. Electric Propulsion Feasibility Constraint
An electric thruster (e.g. gridded ion or Hall thruster) cannot be evaluated from specific impulse ($I_{sp}$) alone. Its electrical input power (Watts) must be explicitly supplied. If missing, electric propulsion feasibility is marked as incomplete.

---

### C. Single-Node Thermal Equilibrium Model

The thermal engine implements a single-node isothermal lumped thermal model in radiative equilibrium with deep space.

#### 1. Solar Thermal Absorption:
$$S(r) = S_0 \cdot \left(\frac{1}{r}\right)^2$$
$$P_{\text{solar\_abs}} = \alpha \cdot A_{\text{projected}} \cdot S(r)$$

Where:
- $S_0 = 1361.0 \text{ W/m}^2$: Solar irradiance constant at 1 AU
- $\alpha \in (0, 1]$: Surface solar absorptivity
- $A_{\text{projected}} > 0$: Cross-sectional area exposed to direct solar flux $[\text{m}^2]$

#### 2. Thermal Energy Input:
$$P_{\text{in}} = P_{\text{solar\_abs}} + Q_{\text{internal}}$$

Where $Q_{\text{internal}}$ is internal electrical waste heat dissipation $[\text{W}]$, assuming electrical power consumed by avionics is dissipated thermally inside the spacecraft node.

#### 3. Stefan-Boltzmann Thermal Radiation:
$$P_{\text{radiated}}(T) = \epsilon \cdot \sigma \cdot A_{\text{radiating}} \cdot (T^4 - T_{\text{space}}^4)$$

Where:
- $\epsilon \in (0, 1]$: Surface infrared emissivity
- $\sigma = 5.670374419 \times 10^{-8} \text{ W}/(\text{m}^2\cdot\text{K}^4)$: Stefan-Boltzmann constant (CODATA 2018)
- $A_{\text{radiating}} > 0$: Total effective radiating surface area $[\text{m}^2]$
- $T$: Spacecraft equilibrium surface temperature $[\text{K}]$
- $T_{\text{space}} = 2.7255 \text{ K}$: Deep space cosmic background temperature

#### 4. Equilibrium Temperature Solver:
Energy conservation at radiative equilibrium requires $f(T) = 0$:

$$f(T) = \epsilon \cdot \sigma \cdot A_{\text{radiating}} \cdot (T^4 - T_{\text{space}}^4) - P_{\text{in}} = 0$$

Solved iteratively using Newton-Raphson:
$$f'(T) = 4 \cdot \epsilon \cdot \sigma \cdot A_{\text{radiating}} \cdot T^3$$

$$T_{k+1} = T_k - \frac{f(T_k)}{f'(T_k)}$$

The solver iterates from an initial guess ($T_0 = 300\text{ K}$) until $|T_{k+1} - T_k| < 10^{-5}\text{ K}$ or reaches 100 iterations, with analytical verification via the closed-form solution:

$$T_{\text{analytical}} = \left( T_{\text{space}}^4 + \frac{P_{\text{in}}}{\epsilon \cdot \sigma \cdot A_{\text{radiating}}} \right)^{1/4}$$

Conversion to Celsius:
$$T_{^\circ\text{C}} = T_{\text{K}} - 273.15$$

---

### D. Spacecraft Engineering Validation Hierarchy

The validation engine synthesizes mass, power, thermal, and completeness into a multi-tiered aerospace gate:

| Status | Definition | Criteria |
| :--- | :--- | :--- |
| **`PASS`** | Flight-Ready Design | All physical constraints met, positive margins, complete specification data. |
| **`WARNING`** | Operational Concern | Technically feasible, but mass margin or power reserve is below configured thresholds. |
| **`FAIL`** | Engineering Violation | Launch mass limit exceeded, power deficit ($P_{\text{net}} < 0$), or thermal limits breached. |
| **`INCOMPLETE`** | Insufficient Data | Required engineering data missing (e.g. unrated source, missing instrument power, undefined thruster input power). **Never promoted to PASS.** |

---

## 6. Phase 2 API Reference

### `engineering/massBudget.ts`
- `validateMassValue(massKg: number, label: string): number`
- `createEmptyMassBreakdown(): Record<MassCategory, number>`
- `calculateMassBudget(input: MassBudgetInput): MassBudgetResult`

### `engineering/powerBudget.ts`
- `validateEfficiencyFactor(factor: number, label: string): number`
- `calculateSolarArrayGeneration(config: SolarArrayConfig): number`
- `calculateRadioisotopeGeneration(config: RadioisotopeSourceConfig): number`
- `createEmptyLoadBreakdown(): Record<PowerLoadCategory, number>`
- `calculatePowerBudget(input: PowerBudgetInput): PowerBudgetResult`

### `engineering/thermalModel.ts`
- `calculateSolarFlux(distanceAu: number): number`
- `calculateRadiatedPower(surfaceEmissivity: number, radiatingAreaM2: number, temperatureKelvin: number, spaceTemperatureKelvin?: number): number`
- `calculateThermalEquilibrium(input: ThermalModelInput): ThermalModelResult`

### `engineering/spacecraftValidator.ts`
- `validateSpacecraft(input: SpacecraftValidationInput): SpacecraftValidationReport`

---

## 7. Assumptions & Engineering Limitations

### Mass Budget Limitations:
1. **Lumped Mass Accounting:** Mass is calculated by major structural and subsystem categories. Center-of-mass travel, moments of inertia, and payload adapter fittings (PAF) are omitted in this phase.
2. **Launch Vehicle Limits:** Launch limits represent generic payload capacity to translunar/interplanetary injection; specific launch vehicle energy curves ($C_3$ vs. payload mass) are modeled separately.

### Power Budget Limitations:
1. **Steady-State Power:** Power calculations model continuous steady-state cruising conditions. Transient peak power demands (e.g., transmitter RF bursts, engine gimbal actuators, battery charging cycles) are not modeled.
2. **Simplified Solar Degradation:** Photovoltaic cell degradation is modeled via an aggregate efficiency factor rather than a detailed Jovian radiation fluence model.

### Thermal Model Limitations:
1. **Single Lumped Node:** Assumes uniform surface temperature across the entire spacecraft body. Real spacecraft engineering employs complex multi-node finite difference networks (e.g., Thermal Desktop, SINDA) with conduction across bus bays and multi-layer insulation (MLI).
2. **Thermal Dissipation:** Assumes 100% of consumed electrical power is dissipated as internal waste heat inside the central node.

---

## 8. Illustrative Worked Example (Demonstration Values)

> **NOTE:** The parameters below are **illustrative demonstration values** designed to demonstrate the simulation calculations and do not represent proprietary or official NASA flight specifications.

### Spacecraft Configuration:
- **Mass Breakdown:**
  - Structure Bus: $1,200\text{ kg}$
  - Propulsion Dry: $400\text{ kg}$
  - Propellant: $1,500\text{ kg}$
  - Science Instruments: $300\text{ kg}$
  - Communication Dish: $200\text{ kg}$
  - Power System: $300\text{ kg}$
  - Thermal Control: $200\text{ kg}$
  - Launch Vehicle Capacity Limit: $6,000\text{ kg}$
- **Electrical Power System:**
  - Radioisotope Generator Output: $3,000\text{ W}$ ($3.0\text{ kW}$)
  - Bus Consumption: $300\text{ W}$
  - Communication Consumption: $500\text{ W}$
  - Instrument Suite Consumption: $800\text{ W}$
  - Thermal Heaters: $200\text{ W}$
- **Thermal Properties:**
  - Solar Absorptivity ($\alpha$): $0.30$
  - Projected Area: $2.0\text{ m}^2$
  - Surface Emissivity ($\epsilon$): $0.80$
  - Radiating Area: $8.0\text{ m}^2$
  - Distance: $1.0\text{ AU}$
  - Internal Heat Dissipation: $500\text{ W}$
  - Operational Limits: $-40^\circ\text{C}$ ($233.15\text{ K}$) to $+60^\circ\text{C}$ ($333.15\text{ K}$)

### Calculated Validation Results:
- **Mass Results:**
  - Total Dry Mass: $1200 + 400 + 300 + 200 + 300 + 200 = \mathbf{2,600\text{ kg}}$
  - Total Wet Mass: $2600 + 1500 = \mathbf{4,100\text{ kg}}$
  - Payload Mass: $\mathbf{300\text{ kg}}$
  - Available Launch Margin: $6000 - 4100 = \mathbf{1,900\text{ kg}}$ ($\mathbf{31.67\%}$)
  - Mass Status: **`NOMINAL`**
- **Power Results:**
  - Total Generation: $\mathbf{3,000\text{ W}}$
  - Total Consumption: $300 + 500 + 800 + 200 = \mathbf{1,800\text{ W}}$
  - Net Available Power: $3000 - 1800 = \mathbf{1,200\text{ W}}$
  - Power Reserve Percentage: $\frac{1200}{1800} \times 100\% = \mathbf{66.67\%}$ ($> 20\%$ threshold)
  - Power Status: **`NOMINAL`**
- **Thermal Results:**
  - Solar Absorbed: $0.30 \times 2.0 \times 1361 = 816.6\text{ W}$
  - Total Heat In: $816.6 + 500 = 1316.6\text{ W}$
  - Radiating Coeff: $0.80 \times 5.67037\times 10^{-8} \times 8.0 = 3.62904\times 10^{-7}\text{ W/K}^4$
  - Equilibrium Temperature: $T = (1316.6 / 3.62904\times 10^{-7})^{0.25} = \mathbf{245.48\text{ K}}$ ($\mathbf{-27.67^\circ\text{C}}$)
  - Operating Limit Check: $-40^\circ\text{C} \le -27.67^\circ\text{C} \le +60^\circ\text{C}$
  - Thermal Status: **`NOMINAL`**
- **Integrated Spacecraft Validation Verdict:** **`PASS`**

---

## Phase 3: Mission Operations Engine

The `src/simulation/operations/` package provides a deterministic, testable, framework-independent simulation engine for progressing spacecraft operations through simulated time, managing chronological operational events, and dispatching handlers with strict error containment.

The engine has zero dependencies on React, browser timers (`setTimeout`, `Date.now()`), or DOM APIs.

---

## 9. Mission Clock & Time Representation

### A. Core Architecture
- **Time Representation:** Standard SI seconds (non-negative, finite numbers).
- **Mission Elapsed Time (MET):** Continuous elapsed duration in seconds since mission epoch ($t = 0$).
- **Simulation Timestamp:** Absolute simulation timestamp in seconds:
  $$\text{Current Timestamp} = \text{Epoch Timestamp} + \text{MET}$$
- **Aerospace MET String Formatting:** Formats seconds into standard mission format:
  $$\text{"T+ DDDd HH:MM:SS"}$$
  Example: $3,673,815\text{ s} \implies \text{"T+ 042d 12:30:15"}$.

### B. Controlled Time Advancement
- Time can be advanced by arbitrary discrete durations: seconds, minutes, hours, or days.
- **State Guard:** When the clock is in the `paused` state (`isRunning = false`), time advancement calls return $0\text{ s}$ advanced without altering simulation time, unless an explicit internal override (`forceWhilePaused: true`) is specified.
- **Reset:** Restores MET to $0\text{ s}$, pauses progression, and resets step counters to their documented baseline.

---

## 10. Event Scheduling & Deterministic Ordering

### A. Event Structure (`MissionEvent<T>`)
Each scheduled mission event contains:
- `id`: Unique string identifier (duplicates are rejected upon scheduling).
- `type`: String event type (e.g. `'COMM_WINDOW_OPEN'`, `'PROPULSION_BURN'`, `'SCIENCE_SCAN'`).
- `scheduledTimeSeconds`: Target MET in seconds when the event should execute.
- `payload`: Protected, frozen event payload data.
- `priority`: Integer priority (default: `100`, higher number = higher execution priority).
- `sequenceNumber`: Monotonically increasing integer assigned upon scheduling for FIFO tie-breaking.
- `status`: Execution state (`'PENDING' | 'EXECUTED' | 'CANCELLED' | 'FAILED'`).
- `createdAtSeconds`: Simulation MET when the event was scheduled.

### B. Deterministic Ordering Rule
When multiple events are due for execution, they are sorted deterministically according to four criteria:
1. **Scheduled Time (Ascending):** Earlier events execute before later events.
2. **Priority (Descending):** At identical timestamps, higher-priority events execute first.
3. **Sequence Number (Ascending):** For identical timestamp and priority, events execute in exact FIFO insertion order.
4. **Event ID (Alphabetical Ascending):** Definitive alphabetical tie-breaker ensuring 100% identical execution across all platforms.

### C. Validation & Cancellation
- **Past-Time Guard:** Scheduling an event for an MET earlier than current simulation time throws a `RangeError`.
- **Duplicate ID Guard:** Registering an event with an existing ID throws an explicit `Error`.
- **Cancellation:** Pending events can be cancelled via `cancel(eventId)`. Cancelled events are marked with `'CANCELLED'` and are strictly excluded from execution.

---

## 11. Mission Event Engine & Execution Dispatch

### A. Execution Dispatch Loop
When `advanceAndProcess(durationSeconds)` is called:
1. Checks pause state.
2. Computes target MET: $t_{\text{target}} = t_{\text{current}} + \Delta t$.
3. Extracts all due pending events satisfying $t_{\text{scheduled}} \le t_{\text{target}}$, sorted by the deterministic ordering rule.
4. Advances the simulation clock to $t_{\text{target}}$.
5. Dispatches events to their registered handlers:
   - Handlers receive the event and a read-only `MissionExecutionContext` (`metSeconds`, `currentTimestampSeconds`, `stepCount`).
   - Succeeded events transition to `'EXECUTED'`.
   - Results are logged into the immutable execution history.
   - Prevents duplicate execution.

### B. Error Containment Boundary
If a registered event handler throws an unhandled exception:
- The error is intercepted within a try/catch boundary.
- The event's status transitions to `'FAILED'`.
- The failure message is captured in `EventExecutionResult`.
- **The scheduler is NOT corrupted.** Subsequent due events continue processing normally.

---

## 12. Phase 3.1 Hardening & Reliability Guarantees

### A. Re-Entrancy Protection
To prevent recursion hazards, state desynchronization, and unpredictable simulation clock jumps:
- `MissionEventEngine` maintains an explicit advancement lock (`isAdvancing`).
- If an event handler invokes `advanceAndProcess()`, `advanceMinutes()`, `advanceHours()`, or `advanceDays()`, the engine immediately throws a descriptive `Error`:
  `"MissionEventEngine: Re-entrant time advancement call detected. advanceAndProcess cannot be invoked recursively from within an event handler."`
- The lock is acquired inside `advanceAndProcess` and guaranteed to be released in a `finally` block, ensuring subsequent simulation steps continue normally even if a handler throws.
- Normal event registration and scheduling (`scheduleEvent`) from within handlers remain fully permitted and unrestricted.

### B. Deep Payload Immutability & Type Protection
Payload immutability is enforced via recursive cloning and freezing (`deepCloneAndFreeze`):
- **Deep Immutability:** Nested plain objects and arrays are recursively cloned and frozen with `Object.freeze()`. Mutations in strict mode throw errors, preventing any handler from corrupting payload state for subsequent observers.
- **Caller Isolation:** The caller's original object reference is never mutated or frozen.
- **Type Whitelist:** Supports all JSON-compatible primitives (`number`, `string`, `boolean`, `null`, `undefined`, `bigint`), plain arrays, and plain objects (`prototype === Object.prototype` or `null`).
- **Strict Type Validation:** Rejects functions, symbols, and non-plain object instances (e.g. `Date`, `Map`, `Set`, `RegExp`, custom class instances) with `TypeError`.
- **Circular Reference Detection:** Employs a `WeakSet` traversal guard to detect and reject circular references with `TypeError`.

### C. Same-Timestamp Chained Scheduling & Step Execution Limit
When an operational event dynamically schedules secondary events at the current simulation timestamp:
- The advancement engine operates an iterative loop: after executing a batch of due events, it checks whether any newly scheduled events have `scheduledTimeSeconds <= currentTimeSeconds`.
- Chained events due at the current timestamp execute in the same simulation step in deterministic priority/FIFO order.
- **Runaway Loop Protection:** To safeguard against infinite loops (e.g., mutually recursive event scheduling), the loop halts when total processed events reach `DEFAULT_MAX_EVENTS_PER_STEP` ($1,000$).
- If the limit is reached, `stepLimitReached` is flagged as `true` in `TimeStepExecutionReport`, and remaining events are preserved in the scheduler with status `'PENDING'` (never cancelled or discarded).

### D. Safe Memory Pruning (History Retention)
Long simulations accumulate large numbers of executed and cancelled records. Explicit, safe pruning methods prevent unbounded memory consumption:
- `EventScheduler.pruneEvents(options?: PruneEventsOptions): number`
- `MissionEventEngine.pruneHistory(options?: PruneHistoryOptions): PruneHistoryResult`
- **Strict Safety Invariant:** Pending events (`status === 'PENDING'`) are **never pruned**, regardless of timestamp filters. Only completed (`'EXECUTED'`), aborted (`'CANCELLED'`), or `'FAILED'` events can be pruned.
- Supports granular filtering by `olderThanMETSeconds`, `removeExecuted`, `removeCancelled`, `removeFailed`, and `pruneExecutionHistory`.

---

## 13. Phase 3 & 3.1 API Reference

### `constants.ts`
- `DEFAULT_MAX_EVENTS_PER_STEP = 1000`: Default maximum events executed within a single advancement step.

### `operations/missionClock.ts`
- `validateTimeIncrement(deltaSeconds: number, label?: string): number`
- `daysToSeconds(days: number): number`
- `hoursToSeconds(hours: number): number`
- `minutesToSeconds(minutes: number): number`
- `metToComponents(metSeconds: number): METComponents`
- `formatMET(metSeconds: number): string`
- `createInitialMissionClockState(epochTimestampSeconds?: number, startRunning?: boolean): MissionClockState`
- `advanceClockState(state: MissionClockState, deltaSeconds: number, forceAdvance?: boolean): MissionClockState`
- `pauseClockState(state: MissionClockState): MissionClockState`
- `resumeClockState(state: MissionClockState): MissionClockState`
- `resetClockState(state: MissionClockState): MissionClockState`
- `class MissionClock`

### `operations/timeController.ts`
- `class TimeController`
  - `advance(durationSeconds: number, options?: AdvanceOptions): TimeStepResult`
  - `advanceMinutes(minutes: number, options?: AdvanceOptions): TimeStepResult`
  - `advanceHours(hours: number, options?: AdvanceOptions): TimeStepResult`
  - `advanceDays(days: number, options?: AdvanceOptions): TimeStepResult`
  - `pause(): void`, `resume(): void`, `reset(): void`
  - `getClockState(): Readonly<MissionClockState>`
  - `getMETSeconds(): number`, `getFormattedMET(): string`
  - `isRunning(): boolean`, `isPaused(): boolean`

### `operations/eventScheduler.ts`
- `compareEvents(a: MissionEvent, b: MissionEvent): number`
- `deepCloneAndFreeze<T>(payload: T, seen?: WeakSet<object>): T`
- `class EventScheduler`
  - `schedule<T>(input: EventScheduleInput<T>, currentMETSeconds?: number): MissionEvent<T>`
  - `cancel(eventId: string): boolean`
  - `getEvent(eventId: string): MissionEvent | undefined`
  - `getAllEvents(): MissionEvent[]`
  - `getPendingEvents(): MissionEvent[]`
  - `extractDueEvents(targetMETSeconds: number): MissionEvent[]`
  - `pruneEvents(options?: PruneEventsOptions): number`
  - `clear(): void`

### `operations/missionEventEngine.ts`
- `class MissionEventEngine`
  - `registerHandler<T, R>(eventType: string, handler: MissionEventHandler<T, R>): void`
  - `unregisterHandler(eventType: string): boolean`
  - `scheduleEvent<T>(input: EventScheduleInput<T>): MissionEvent<T>`
  - `cancelEvent(eventId: string): boolean`
  - `advanceAndProcess(durationSeconds: number, options?: AdvanceAndProcessOptions): TimeStepExecutionReport`
  - `advanceMinutes(minutes: number, options?: AdvanceAndProcessOptions): TimeStepExecutionReport`
  - `advanceHours(hours: number, options?: AdvanceAndProcessOptions): TimeStepExecutionReport`
  - `advanceDays(days: number, options?: AdvanceAndProcessOptions): TimeStepExecutionReport`
  - `getExecutionHistory(): ReadonlyArray<EventExecutionResult>`
  - `pruneHistory(options?: PruneHistoryOptions): PruneHistoryResult`
  - `getMaxEventsPerStep(): number`, `setMaxEventsPerStep(limit: number): void`
  - `isAdvanceLocked(): boolean`
  - `pause(): void`, `resume(): void`, `reset(): void`

---

## 14. Public API Usage Example

```typescript
import { MissionEventEngine } from './simulation';

// Initialize mission operations engine (running at t = 0)
const engine = new MissionEventEngine(0, true);

// 1. Register operational event handlers
engine.registerHandler('COMM_WINDOW', (event, context) => {
  console.log(`[${context.metSeconds}s] Comm window opened with DSN at ${event.payload.bitrate}`);
  return { status: 'LOCKED' };
});

engine.registerHandler('COURSE_CORRECTION', (event, context) => {
  console.log(`[${context.metSeconds}s] Executing TCM burn: ${event.payload.deltaV} m/s`);
});

// 2. Schedule operational milestones
engine.scheduleEvent({
  id: 'tcm-1',
  type: 'COURSE_CORRECTION',
  scheduledTimeSeconds: 86400, // 1 day post-launch
  payload: { deltaV: 12.5 },
  priority: 200,
});

engine.scheduleEvent({
  id: 'dsn-pass-1',
  type: 'COMM_WINDOW',
  scheduledTimeSeconds: 86400, // Identical timestamp; lower priority executes after TCM
  payload: { bitrate: '25 Mbps' },
  priority: 100,
});

// 3. Advance simulation time by 2 days (172,800 seconds)
const report = engine.advanceDays(2);

console.log(engine.getFormattedMET()); // "T+ 002d 00:00:00"
console.log(`Processed ${report.eventsProcessedCount} events.`);
// Output:
// Processed 2 events (both tcm-1 and dsn-pass-1 executed in exact priority order).
```

---

## 15. Implemented Scope vs. Future Campaign Features

| Capability | Phase 3 (Implemented) | Future Phases (Deferred) |
| :--- | :--- | :--- |
| **Simulation Time Progression** | Deterministic MissionClock & TimeController | Dynamic UI time speed selector slider (Phase 4/UI) |
| **Event Dispatch** | Priority/FIFO chronological EventScheduler | Campaign scripted narrative events (Phase 5) |
| **Telemetry & Communications** | Extensible event handler contracts | Deep Space Network ground station modeling (Phase 4) |
| **Propulsion & Trajectory** | Pure math engines (Phases 1 & 2) + Event triggers | Operational orbital insertion & Jovian tour flybys (Phase 4) |
| **Science & Surface Recon** | Extensible payloads | Instrument calibration & rover bathymetry scans (Phase 5) |
