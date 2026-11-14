/**
 * SECTOR 17 — Astrodynamics & Physics Constants
 * All physical and astronomical constants are defined in standard SI units
 * based on IAU, CODATA, and NASA JPL standards.
 */

/**
 * Standard acceleration of gravity on Earth (exact ISO definition)
 * Units: m/s²
 */
export const G0 = 9.80665;

/**
 * 1 Astronomical Unit (AU) in metres (exact IAU 2012 resolution B2)
 * Units: m
 */
export const ASTRONOMICAL_UNIT_METRES = 149_597_870_700;

/**
 * Speed of light in vacuum (exact SI definition)
 * Units: m/s
 */
export const SPEED_OF_LIGHT = 299_792_458;

/**
 * Heliocentric gravitational parameter (GM of the Sun, IAU standard)
 * Units: m³/s²
 */
export const MU_SUN = 1.32712440018e20;

/**
 * Geocentric gravitational parameter (GM of the Earth, WGS-84 / NASA JPL)
 * Units: m³/s²
 */
export const MU_EARTH = 3.986004418e14;

/**
 * Jovian gravitational parameter (GM of the Jupiter system, NASA JPL)
 * Units: m³/s²
 */
export const MU_JUPITER = 1.26686534e17;

/**
 * Europan gravitational parameter (GM of Europa, Galileo mission data)
 * Units: m³/s²
 */
export const MU_EUROPA = 3.20273e12;

/**
 * Mean orbital radius of Earth around the Sun (1 AU)
 * Units: m
 */
export const EARTH_ORBITAL_RADIUS_M = 1.0 * ASTRONOMICAL_UNIT_METRES;

/**
 * Nominal mean orbital radius of Jupiter around the Sun (5.2 AU)
 * Units: m
 */
export const JUPITER_ORBITAL_RADIUS_M = 5.2 * ASTRONOMICAL_UNIT_METRES;

/**
 * Time Conversion Constants
 */
export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
export const SECONDS_PER_DAY = 86400;
export const DAYS_PER_JULIAN_YEAR = 365.25;
export const SECONDS_PER_JULIAN_YEAR = DAYS_PER_JULIAN_YEAR * SECONDS_PER_DAY; // 31,557,600 s
