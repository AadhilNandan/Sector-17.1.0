import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '../../components/ui/GameHeader';
import { SceneContainer } from '../../components/ui/SceneContainer';
import { GamePanel } from '../../components/ui/GamePanel';
import { GameButton } from '../../components/ui/GameButton';
import { TransitCruiseScene } from '../../components/scenes/TransitCruiseScene';
import { useExpedition } from '../../context/ExpeditionContext';
import { sounds } from '../../utils/soundEffects';
import {
  Activity,
  Zap,
  Thermometer,
  Radio,
  Fuel,
  ArrowRight,
  Radar,
  Flame,
  Crosshair,
} from 'lucide-react';

export const MissionOperationsScreen: React.FC = () => {
  const navigate = useNavigate();
  const { systems, missionElapsedTime, triggerSystemScan } = useExpedition();
  const [activeScan, setActiveScan] = useState(false);
  const [telemetryMessage, setTelemetryMessage] = useState<string>(
    'Interplanetary cruise telemetry nominal. Approaching Jovian gravitational sphere of influence.'
  );

  const handleScan = () => {
    sounds.playScan();
    setActiveScan(true);
    setTelemetryMessage('Scanning Jovian flux tube... Attenuation within safety tolerances.');
    triggerSystemScan();
    setTimeout(() => setActiveScan(false), 1200);
  };

  const handleThrusterTrim = () => {
    sounds.playThruster();
    setTelemetryMessage('Thrusters trimmed: Ion thrust vector aligned with orbital velocity.');
  };

  const handleHeadingLock = () => {
    sounds.playClick();
    setTelemetryMessage('Heading locked to Europa periapsis approach corridor (Azimuth 084.2°).');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070B] flex flex-col">
      {/* Game Header with Mission Clock T+ 12d 04h */}
      <GameHeader
        title="MISSION · EN ROUTE TO EUROPA"
        subtitle="Interplanetary Cruise Phase · Deep Space Telemetry"
        icon={<Activity size={18} />}
        backTo="/trajectory"
        backLabel="TRAJECTORY"
        rightElement={
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 font-mono text-xs text-[#35C6F4] font-bold tracking-widest">
            <span>{missionElapsedTime}</span>
          </div>
        }
      />

      {/* Main Viewport Container */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* 2D Spacecraft Cruise Scene */}
        <SceneContainer>
          <TransitCruiseScene />
        </SceneContainer>

        {/* Floating Systems Status Panel (Left side, matching reference) */}
        <div className="absolute left-6 md:left-12 top-8 z-20 w-72 sm:w-80">
          <GamePanel title="Systems" subtitle="Vessel Subsystem Telemetry" className="border-white/15">
            <div className="space-y-3 font-mono text-xs mb-4">
              {/* Power */}
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#31C48D] shadow-[0_0_8px_rgba(49,196,141,0.8)]" />
                  <Zap size={14} className="text-[#35C6F4]" />
                  <span className="text-[#F1F5FA]">Power</span>
                </div>
                <span className="text-white font-bold">{systems.powerPercent}%</span>
              </div>

              {/* Thermal */}
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#31C48D] shadow-[0_0_8px_rgba(49,196,141,0.8)]" />
                  <Thermometer size={14} className="text-[#F5A623]" />
                  <span className="text-[#F1F5FA]">Thermal</span>
                </div>
                <span className="text-white font-bold">{systems.thermalPercent}%</span>
              </div>

              {/* Comm */}
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#31C48D] shadow-[0_0_8px_rgba(49,196,141,0.8)]" />
                  <Radio size={14} className="text-[#35C6F4]" />
                  <span className="text-[#F1F5FA]">Comm</span>
                </div>
                <span className="text-white font-bold">{systems.commPercent}%</span>
              </div>

              {/* Fuel */}
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#31C48D] shadow-[0_0_8px_rgba(49,196,141,0.8)]" />
                  <Fuel size={14} className="text-[#31C48D]" />
                  <span className="text-[#F1F5FA]">Fuel</span>
                </div>
                <span className="text-white font-bold">{systems.fuelPercent}%</span>
              </div>
            </div>

            {/* Quick Contextual Actions (bottom icons in reference) */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={handleScan}
                disabled={activeScan}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#A5B1C2] hover:text-white text-[11px] font-mono uppercase tracking-wider transition-all cursor-pointer"
                title="Deep Space Radar Sweep"
              >
                <Radar size={13} className={activeScan ? 'animate-spin text-[#35C6F4]' : 'text-[#35C6F4]'} />
                <span>Radar</span>
              </button>

              <button
                type="button"
                onClick={handleThrusterTrim}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#A5B1C2] hover:text-white text-[11px] font-mono uppercase tracking-wider transition-all cursor-pointer"
                title="Thruster Trim"
              >
                <Flame size={13} className="text-[#F5A623]" />
                <span>Trim Ion</span>
              </button>

              <button
                type="button"
                onClick={handleHeadingLock}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#A5B1C2] hover:text-white text-[11px] font-mono uppercase tracking-wider transition-all cursor-pointer"
                title="Lock Nav Heading"
              >
                <Crosshair size={13} className="text-[#31C48D]" />
                <span>Vector</span>
              </button>
            </div>

            {/* Telemetry Status Message */}
            <div className="mt-3 p-2.5 bg-black/50 rounded-lg border border-white/5 text-[10px] font-mono text-[#A5B1C2]">
              {telemetryMessage}
            </div>
          </GamePanel>
        </div>

        {/* Bottom-Right Contextual Action: Proceed to Surface Exploration */}
        <div className="absolute right-6 md:right-12 bottom-8 z-20 w-80 sm:w-96">
          <GamePanel
            title="Next Flight Phase"
            subtitle="Orbital Insertion & Surface Deployment"
            className="border-white/15"
          >
            <p className="font-mono text-xs text-[#A5B1C2] mb-4 leading-relaxed">
              Orbital deceleration burn complete. Surface lander and rover survey module separation authorized for Europa ice plains.
            </p>

            <GameButton
              variant="amber"
              size="md"
              fullWidth
              onClick={() => navigate('/surface')}
              icon={<ArrowRight size={15} />}
              iconPosition="right"
              className="h-11 font-bold text-xs tracking-widest shadow-lg"
            >
              PROCEED TO SURFACE EXPLORATION
            </GameButton>
          </GamePanel>
        </div>
      </div>
    </div>
  );
};
