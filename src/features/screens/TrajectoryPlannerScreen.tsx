import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '../../components/ui/GameHeader';
import { SceneContainer } from '../../components/ui/SceneContainer';
import { GamePanel } from '../../components/ui/GamePanel';
import { GameButton } from '../../components/ui/GameButton';
import { TrajectoryDiagramScene } from '../../components/scenes/TrajectoryDiagramScene';
import { useExpedition } from '../../context/ExpeditionContext';
import { sounds } from '../../utils/soundEffects';
import { Navigation, Play, Pause, CheckCircle } from 'lucide-react';

export const TrajectoryPlannerScreen: React.FC = () => {
  const navigate = useNavigate();
  const {
    trajectory,
    isSimulatingTrajectory,
    toggleTrajectorySimulation,
    confirmTrajectory,
  } = useExpedition();

  const handleToggleSimulation = () => {
    if (!isSimulatingTrajectory) {
      sounds.playThruster();
    } else {
      sounds.playClick();
    }
    toggleTrajectorySimulation();
  };

  const handleConfirm = () => {
    sounds.playClick();
    confirmTrajectory();
    navigate('/operations');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070B] flex flex-col">
      {/* Game Header */}
      <GameHeader
        title="TRAJECTORY PLANNER"
        subtitle="Earth-to-Europa Interplanetary Transfer Orbital Mechanics"
        icon={<Navigation size={18} />}
        backTo="/workshop"
        backLabel="WORKSHOP"
      />

      {/* Main Viewport Container */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* Interactive 2D Trajectory Diagram Scene */}
        <SceneContainer>
          <TrajectoryDiagramScene isSimulating={isSimulatingTrajectory} />
        </SceneContainer>

        {/* Floating Transfer Summary Panel (Right side, matching reference) */}
        <div className="absolute right-6 md:right-12 top-8 z-20 w-80 sm:w-96">
          <GamePanel
            title="Transfer Summary"
            subtitle="Hohmann orbital insertion solution"
            className="border-white/15"
          >
            <div className="space-y-3 font-mono text-xs mb-6">
              {/* Delta-V */}
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span className="text-[#A5B1C2]">ΔV (Total)</span>
                <span className="text-white font-bold text-sm">{trajectory.deltaV} km/s</span>
              </div>

              {/* Flight Time */}
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span className="text-[#A5B1C2]">Flight Time</span>
                <span className="text-[#35C6F4] font-bold text-sm">
                  {trajectory.flightTimeDays} Days
                </span>
              </div>

              {/* Fuel Use */}
              <div className="py-2 border-b border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[#A5B1C2]">Fuel Use</span>
                  <span className="text-[#31C48D] font-bold">{trajectory.fuelUsePercent}%</span>
                </div>
                {/* Green Fuel Progress Bar like in screenshot */}
                <div className="w-full h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-[#31C48D]"
                    style={{ width: `${trajectory.fuelUsePercent}%` }}
                  />
                </div>
              </div>

              {/* Additional Contextual Flight Data */}
              <div className="text-[10px] text-[#A5B1C2] pt-1 space-y-1">
                <div>INJECTION BURN: {trajectory.departureBurnTime}</div>
                <div>INSERTION ARRIVAL: {trajectory.orbitalInsertionDate}</div>
                <div>VECTOR BEARING: {trajectory.targetBearing}</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              {/* Simulate Path toggle button */}
              <GameButton
                variant="glass"
                size="md"
                fullWidth
                onClick={handleToggleSimulation}
                icon={
                  isSimulatingTrajectory ? (
                    <Pause size={14} className="text-[#35C6F4]" />
                  ) : (
                    <Play size={14} className="text-[#35C6F4]" />
                  )
                }
                className="h-11 border-white/20 text-xs tracking-wider font-medium"
              >
                {isSimulatingTrajectory ? 'Pause Simulation' : 'Simulate Path'}
              </GameButton>

              {/* Confirm Trajectory button */}
              <GameButton
                variant="amber"
                size="md"
                fullWidth
                onClick={handleConfirm}
                icon={<CheckCircle size={15} />}
                className="h-11 font-bold text-xs tracking-widest shadow-lg"
              >
                Confirm Trajectory
              </GameButton>
            </div>
          </GamePanel>
        </div>
      </div>
    </div>
  );
};
