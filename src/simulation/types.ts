/**
 * SECTOR 17 — Simulation Type Definitions
 * Strict types for astrodynamics, rocketry, and mission engineering.
 * All units are SI internally.
 */

/**
 * Parameters for calculating an idealized two-body Hohmann transfer
 */
export interface HohmannTransferParams {
  /** Initial circular orbit radius in metres (e.g. Earth orbit radius) */
  r1: number;
  /** Final circular orbit radius in metres (e.g. Jupiter orbit radius) */
  r2: number;
  /** Standard gravitational parameter of central body in m³/s² (defaults to Sun: MU_SUN) */
  mu?: number;
}

/**
 * Detailed output from a two-body Hohmann transfer computation
 */
export interface HohmannTransferResult {
  /** Transfer ellipse semi-major axis in metres: a = (r1 + r2) / 2 */
  semiMajorAxisMetres: number;
  /** One-way transfer duration in seconds */
  transferTimeSeconds: number;
  /** One-way transfer duration in standard days (86,400 s/day) */
  transferTimeDays: number;
  /** One-way transfer duration in Julian years (365.25 days/year) */
  transferTimeYears: number;
  /** Velocity on transfer orbit at perihelion (r1) in m/s */
  initialTransferVelocityMps: number;
  /** Velocity on transfer orbit at aphelion (r2) in m/s */
  finalTransferVelocityMps: number;
  /** Circular orbital velocity at initial radius (r1) in m/s */
  initialCircularVelocityMps: number;
  /** Circular orbital velocity at final radius (r2) in m/s */
  finalCircularVelocityMps: number;
  /** First impulse Delta-V required at r1 in m/s: |v_t1 - v_c1| */
  departureDeltaVMps: number;
  /** Second impulse Delta-V required at r2 in m/s: |v_c2 - v_t2| */
  arrivalDeltaVMps: number;
  /** Total two-burn transfer Delta-V in m/s: departureDeltaV + arrivalDeltaV */
  totalDeltaVMps: number;
}

/**
 * Complete mass breakdown and performance results from the Tsiolkovsky Rocket Equation
 */
export interface RocketPerformanceResult {
  /** Initial wet mass (dry mass + propellant) in kilograms */
  initialMassKg: number;
  /** Final dry mass in kilograms */
  dryMassKg: number;
  /** Usable propellant mass in kilograms */
  propellantMassKg: number;
  /** Structural mass ratio: m0 / mf */
  massRatio: number;
  /** Propellant mass fraction: m_prop / m0 (0.0 to 1.0) */
  propellantFraction: number;
  /** Achievable ideal Delta-V in metres per second */
  deltaVMps: number;
  /** Effective exhaust velocity in metres per second: Isp * g0 */
  effectiveExhaustVelocityMps: number;
}
