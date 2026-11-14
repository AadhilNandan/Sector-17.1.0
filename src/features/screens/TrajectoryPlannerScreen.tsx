/**
 * SECTOR 17 — Trajectory Planner Screen
 * Connected directly to the authoritative astrodynamics and navigation simulation runtime.
 *
 * Allows the flight director to:
 * 1. Inspect current Keplerian orbital elements and flight phase.
 * 2. Compare the theoretical minimum-energy Hohmann baseline with the operational high-energy AETHON trajectory.
 * 3. Inspect, validate (PASS/WARNING/FAIL), and execute authoritative navigation maneuvers.
 * 4. Observe resulting orbital state changes and propellant consumption.
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '../../components/ui/GameHeader';
import { SceneContainer } from '../../components/ui/SceneContainer';
import { GamePanel } from '../../components/ui/GamePanel';
import { GameButton } from '../../components/ui/GameButton';
import { TrajectoryDiagramScene } from '../../components/scenes/TrajectoryDiagramScene';
import { useNavigation, useSimulationSnapshot } from '../../runtime';
import { sounds } from '../../utils/soundEffects';
import {
  Navigation,
  Play,
  Pause,
  AlertTriangle,
  Flame,
  Compass,
  ArrowRight,
  ShieldCheck,
  Info,
} from 'lucide-react';
import type { TransferType, ManeuverPlan } from '../../simulation/navigation/types';

export const TrajectoryPlannerScreen: React.FC = () => {
  const navigate = useNavigate();
  const snap = useSimulationSnapshot();
  const {
    currentPhase,
    currentOrbit,
    heliocentricTrajectory,
    availableManeuvers,
    lastValidationReport,
    validateManeuver,
    executeManeuver,
  } = useNavigation();

  const [isSimulatingTrajectory, setIsSimulatingTrajectory] = useState(true);
  const [selectedTrajectoryType, setSelectedTrajectoryType] = useState<TransferType>('REALISTIC_DIRECT');
  const [selectedManeuverId, setSelectedManeuverId] = useState<string>('mnv-joi-01');
  const [validationResult, setValidationResult] = useState(lastValidationReport);
  const [isExecuting, setIsExecuting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const selectedManeuver: ManeuverPlan | undefined = availableManeuvers.find(
    (m) => m.id === selectedManeuverId
  );

  const handleToggleSimulation = () => {
    sounds.playClick();
    setIsSimulatingTrajectory((prev) => !prev);
  };

  const handleValidate = () => {
    sounds.playClick(1200);
    if (!selectedManeuverId) return;
    const report = validateManeuver(selectedManeuverId);
    setValidationResult(report);
  };

  const handleExecute = async () => {
    if (!selectedManeuverId) return;
    setIsExecuting(true);
    sounds.playThruster();
    try {
      const result = await executeManeuver(selectedManeuverId);
      if (result.success) {
        setStatusMessage(
          `Maneuver "${result.maneuverType}" executed successfully! Burned ${result.propellantConsumedKg.toFixed(1)} kg propellant.`
        );
      } else {
        setStatusMessage(`Maneuver execution aborted: ${result.failureReason}`);
      }
      setValidationResult(result.validationReport);
    } catch (err: any) {
      setStatusMessage(`Execution error: ${err?.message ?? String(err)}`);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleProceedToOperations = () => {
    sounds.playClick();
    navigate('/operations');
  };

  // Trajectory metrics
  const deltaVKmps = heliocentricTrajectory
    ? (heliocentricTrajectory.totalDeltaVMps / 1000).toFixed(2)
    : '14.44';
  const flightTimeDays = heliocentricTrajectory
    ? heliocentricTrajectory.transferTimeDays.toFixed(0)
    : '1180';
  const propellantRemaining = snap.propellantRemainingKg;
  const propellantCapacity = snap.propellantCapacityKg || 2450;
  const propellantPercent = Math.round((propellantRemaining / propellantCapacity) * 100);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070B] flex flex-col">
      {/* 1. Game Header */}
      <GameHeader
        title="TRAJECTORY PLANNER & ASTRODYNAMICS"
        subtitle="Earth-to-Europa Interplanetary Transfer Orbital Mechanics"
        icon={<Navigation size={18} className="text-[#35C6F4]" />}
        backTo="/workshop"
        backLabel="WORKSHOP"
        rightElement={
          <div className="flex items-center gap-3">
            <div className="px-3 py-1 rounded bg-white/5 border border-white/10 font-mono text-xs text-[#35C6F4]">
              PHASE: <span className="font-bold text-white">{currentPhase}</span>
            </div>
            <button
              type="button"
              onClick={handleProceedToOperations}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#35C6F4]/15 hover:bg-[#35C6F4]/25 border border-[#35C6F4]/30 text-[#35C6F4] font-mono text-xs font-bold uppercase transition-all"
            >
              <span>Operations</span>
              <ArrowRight size={13} />
            </button>
          </div>
        }
      />

      {/* 2. Main Viewport Container */}
      <div className="relative flex-1 w-full h-full overflow-hidden flex flex-col md:flex-row">
        {/* Left Side / Background: Interactive 2D Trajectory Diagram Scene */}
        <div className="relative flex-1 h-full overflow-hidden">
          <SceneContainer>
            <TrajectoryDiagramScene isSimulating={isSimulatingTrajectory} />
          </SceneContainer>

          {/* Floating Current Orbit Telemetry HUD (Bottom Left) */}
          <div className="absolute left-6 bottom-6 z-20 max-w-sm">
            <div className="p-4 rounded-xl bg-black/80 backdrop-blur-md border border-white/15 text-xs font-mono text-[#A5B1C2] space-y-2 shadow-2xl">
              <div className="flex items-center justify-between text-white font-bold border-b border-white/10 pb-1.5">
                <span className="flex items-center gap-1.5 text-[#35C6F4]">
                  <Compass size={14} /> ACTIVE ORBIT STATE
                </span>
                <span className="text-[10px] uppercase text-[#F5A623]">{currentOrbit?.centralBody}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
                <div>Periapsis: <span className="text-white font-bold">{((currentOrbit?.periapsisRadiusMetres ?? 0) / 1e6).toFixed(1)} Mm</span></div>
                <div>Apoapsis: <span className="text-white font-bold">{((currentOrbit?.apoapsisRadiusMetres ?? 0) / 1e6).toFixed(1)} Mm</span></div>
                <div>Semi-Major Axis: <span className="text-white font-bold">{((currentOrbit?.semiMajorAxisMetres ?? 0) / 1e6).toFixed(1)} Mm</span></div>
                <div>Eccentricity: <span className="text-white font-bold">{currentOrbit?.eccentricity.toFixed(4)}</span></div>
                <div>Period: <span className="text-[#35C6F4] font-bold">{(((currentOrbit?.orbitalPeriodSeconds ?? 0) / 86400)).toFixed(1)} d</span></div>
                <div>Velocity: <span className="text-[#31C48D] font-bold">{((currentOrbit?.currentVelocityMps ?? 0) / 1e3).toFixed(2)} km/s</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Control Panels */}
        <div className="w-full md:w-[420px] h-full overflow-y-auto p-4 md:p-6 bg-[#080B10]/95 border-l border-white/10 z-20 space-y-4">
          {/* Transfer Summary Panel */}
          <GamePanel
            title="Transfer Trajectory Model"
            subtitle="Astrodynamics solution comparison"
            className="border-white/15"
          >
            {/* Trajectory Model Selector Toggle */}
            <div className="grid grid-cols-2 gap-2 mb-4 p-1 bg-black/40 rounded-lg border border-white/10 text-xs font-mono">
              <button
                type="button"
                onClick={() => setSelectedTrajectoryType('REALISTIC_DIRECT')}
                className={`py-1.5 px-2 rounded font-medium transition-all ${
                  selectedTrajectoryType === 'REALISTIC_DIRECT'
                    ? 'bg-[#35C6F4]/20 text-[#35C6F4] border border-[#35C6F4]/40 font-bold'
                    : 'text-[#A5B1C2] hover:text-white'
                }`}
              >
                AETHON Direct
              </button>
              <button
                type="button"
                onClick={() => setSelectedTrajectoryType('HOHMANN_BASELINE')}
                className={`py-1.5 px-2 rounded font-medium transition-all ${
                  selectedTrajectoryType === 'HOHMANN_BASELINE'
                    ? 'bg-[#F5A623]/20 text-[#F5A623] border border-[#F5A623]/40 font-bold'
                    : 'text-[#A5B1C2] hover:text-white'
                }`}
              >
                Hohmann (Baseline)
              </button>
            </div>

            {selectedTrajectoryType === 'HOHMANN_BASELINE' && (
              <div className="mb-3 p-2 rounded bg-[#F5A623]/10 border border-[#F5A623]/30 text-[11px] font-mono text-[#F5A623] flex items-start gap-1.5">
                <Info size={14} className="shrink-0 mt-0.5" />
                <span>
                  THEORETICAL BENCHMARK: The Hohmann transfer represents the mathematical minimum two-body Delta-V. Not the actual operational AETHON flight plan.
                </span>
              </div>
            )}

            <div className="space-y-2.5 font-mono text-xs mb-4">
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <span className="text-[#A5B1C2]">Transfer Total ΔV</span>
                <span className="text-white font-bold">{deltaVKmps} km/s</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <span className="text-[#A5B1C2]">Transit Duration</span>
                <span className="text-[#35C6F4] font-bold">{flightTimeDays} Days</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <span className="text-[#A5B1C2]">C3 Launch Energy</span>
                <span className="text-white font-bold">{heliocentricTrajectory?.c3LaunchEnergyKm2ps2.toFixed(1)} km²/s²</span>
              </div>

              {/* Usable Propellant Gauge */}
              <div className="py-2 border-b border-white/10 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#A5B1C2] flex items-center gap-1">
                    <Flame size={12} className="text-[#31C48D]" /> AETHON Propellant
                  </span>
                  <span className="text-[#31C48D] font-bold">
                    {propellantRemaining.toFixed(1)} / {propellantCapacity} kg ({propellantPercent}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-[#31C48D] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, propellantPercent))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Path Animation Toggle */}
            <GameButton
              variant="glass"
              size="sm"
              fullWidth
              onClick={handleToggleSimulation}
              icon={
                isSimulatingTrajectory ? (
                  <Pause size={13} className="text-[#35C6F4]" />
                ) : (
                  <Play size={13} className="text-[#35C6F4]" />
                )
              }
              className="h-9 border-white/20 text-xs mb-2"
            >
              {isSimulatingTrajectory ? 'Pause Orbital Motion' : 'Resume Orbital Motion'}
            </GameButton>
          </GamePanel>

          {/* Maneuver Planning & Execution Panel */}
          <GamePanel
            title="Maneuver Execution Console"
            subtitle="Authoritative propulsion delta-V burn dispatch"
            className="border-white/15"
          >
            {/* Maneuver Selector Dropdown */}
            <div className="space-y-1.5 mb-3 font-mono text-xs">
              <label className="text-[#A5B1C2] text-[11px] uppercase tracking-wider block">
                Select Planned Maneuver:
              </label>
              <select
                value={selectedManeuverId}
                onChange={(e) => {
                  setSelectedManeuverId(e.target.value);
                  setValidationResult(undefined);
                  setStatusMessage(null);
                }}
                className="w-full bg-black/60 border border-white/20 rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-[#35C6F4]"
              >
                {availableManeuvers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.deltaVMps.toFixed(0)} m/s){m.isExecuted ? ' [EXECUTED]' : ''}
                  </option>
                ))}
              </select>
            </div>

            {selectedManeuver && (
              <div className="p-3 rounded-lg bg-black/40 border border-white/10 space-y-2 font-mono text-xs mb-4">
                <div className="text-[11px] text-[#A5B1C2]">{selectedManeuver.description}</div>
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/10 text-[11px]">
                  <div>Target ΔV: <span className="text-white font-bold">{selectedManeuver.deltaVMps.toFixed(1)} m/s</span></div>
                  <div>Est. Propellant: <span className="text-[#F5A623] font-bold">{selectedManeuver.estimatedPropellantKg.toFixed(1)} kg</span></div>
                  <div>Burn Time: <span className="text-white font-bold">{selectedManeuver.estimatedBurnDurationSeconds.toFixed(1)} s</span></div>
                  <div>Status: <span className={selectedManeuver.isExecuted ? 'text-[#31C48D] font-bold' : 'text-[#35C6F4]'}>
                    {selectedManeuver.isExecuted ? 'EXECUTED' : 'PENDING'}
                  </span></div>
                </div>
              </div>
            )}

            {/* Validation Feedback Banner */}
            {validationResult && (
              <div
                className={`p-3 rounded-lg border font-mono text-xs mb-4 space-y-1 ${
                  validationResult.status === 'PASS'
                    ? 'bg-[#31C48D]/15 border-[#31C48D]/40 text-[#31C48D]'
                    : validationResult.status === 'WARNING'
                    ? 'bg-[#F5A623]/15 border-[#F5A623]/40 text-[#F5A623]'
                    : 'bg-[#FF5555]/15 border-[#FF5555]/40 text-[#FF5555]'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  {validationResult.status === 'PASS' ? (
                    <ShieldCheck size={14} />
                  ) : (
                    <AlertTriangle size={14} />
                  )}
                  <span>VALIDATION: {validationResult.status}</span>
                </div>
                <div className="text-[11px] opacity-90">
                  {validationResult.reasons.map((r, i) => (
                    <div key={i}>• {r}</div>
                  ))}
                </div>
              </div>
            )}

            {statusMessage && (
              <div className="p-2.5 rounded bg-white/5 border border-white/15 text-[11px] font-mono text-white mb-3">
                {statusMessage}
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <GameButton
                variant="glass"
                size="sm"
                onClick={handleValidate}
                disabled={!selectedManeuver || selectedManeuver.isExecuted}
                className="h-10 text-xs font-mono font-medium"
              >
                Validate Maneuver
              </GameButton>

              <GameButton
                variant="amber"
                size="sm"
                onClick={handleExecute}
                disabled={
                  !selectedManeuver ||
                  selectedManeuver.isExecuted ||
                  isExecuting ||
                  (validationResult && !validationResult.isFeasible)
                }
                className="h-10 text-xs font-mono font-bold tracking-wider"
              >
                {isExecuting ? 'Executing Burn...' : 'Execute Burn'}
              </GameButton>
            </div>
          </GamePanel>
        </div>
      </div>
    </div>
  );
};
