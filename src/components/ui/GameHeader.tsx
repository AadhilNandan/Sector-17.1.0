import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  Volume2,
  VolumeX,
  Layers,
} from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { GameButton } from './GameButton';
import { sounds } from '../../utils/soundEffects';

export interface GameHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  backTo?: string;
  backLabel?: string;
  rightElement?: React.ReactNode;
  className?: string;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  title,
  subtitle,
  icon,
  backTo,
  backLabel,
  rightElement,
  className,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [muted, setMuted] = useState(sounds.getMuted());
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [phaseSelectorOpen, setPhaseSelectorOpen] = useState(false);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    sounds.setMuted(next);
    if (!next) sounds.playClick(1000);
  };

  const screens = [
    { path: '/', label: '1. Main Menu' },
    { path: '/missions', label: '2. Select Mission' },
    { path: '/workshop', label: '3. Spacecraft Workshop' },
    { path: '/trajectory', label: '4. Trajectory Planner' },
    { path: '/operations', label: '5. Mission Operations' },
    { path: '/surface', label: '6. Surface Exploration' },
    { path: '/anomaly', label: '7. Anomaly Detected' },
    { path: '/debrief', label: '8. Mission Debrief' },
  ];

  const handleNavigate = (path: string) => {
    sounds.playClick(1200);
    navigate(path);
  };

  return (
    <>
      <header
        className={`relative z-30 flex items-center justify-between px-6 py-3.5 border-b border-white/8 bg-[#05070B]/80 backdrop-blur-xl select-none shrink-0 ${
          className ?? ''
        }`}
      >
        {/* Left: Back Navigation & Screen Heading */}
        <div className="flex items-center gap-3.5">
          {backTo && (
            <button
              type="button"
              onClick={() => handleNavigate(backTo)}
              className="flex items-center gap-1.5 text-[#A5B1C2] hover:text-[#F1F5FA] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer font-mono text-xs uppercase tracking-wider"
            >
              <ChevronLeft size={16} />
              {backLabel ?? 'BACK'}
            </button>
          )}

          <div className="flex items-center gap-2.5">
            {icon && <span className="text-[#F5A623]">{icon}</span>}
            <div>
              <h1 className="font-display text-base md:text-lg font-bold tracking-widest uppercase text-[#F1F5FA]">
                {title}
              </h1>
              {subtitle && (
                <p className="font-mono text-[10px] text-[#A5B1C2] tracking-wider">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Quick Phase Selector, Custom Telemetry, Audio Toggle */}
        <div className="flex items-center gap-3">
          {rightElement}

          {/* Quick Expedition Stages Jumper */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                sounds.playClick(900);
                setPhaseSelectorOpen(!phaseSelectorOpen);
              }}
              className="flex items-center gap-1.5 text-[11px] font-mono px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#A5B1C2] hover:text-[#F1F5FA] transition-all cursor-pointer"
              title="Quick jump across all 8 game screens"
            >
              <Layers size={13} className="text-[#35C6F4]" />
              <span className="hidden sm:inline">EXPEDITION STAGES</span>
            </button>

            {phaseSelectorOpen && (
              <div
                className="absolute right-0 mt-2 w-60 glass-panel-elevated border border-white/15 p-1.5 shadow-2xl z-50 text-xs font-mono"
                onClick={() => setPhaseSelectorOpen(false)}
              >
                <div className="px-3 py-1.5 text-[10px] text-[#6D7A8D] border-b border-white/8 uppercase tracking-wider mb-1">
                  8 Cinematic Screens
                </div>
                {screens.map((s) => {
                  const isActive = location.pathname === s.path;
                  return (
                    <button
                      key={s.path}
                      onClick={() => handleNavigate(s.path)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-all flex items-center justify-between cursor-pointer ${
                        isActive
                          ? 'bg-[#F5A623]/20 text-[#F5A623] font-semibold border border-[#F5A623]/30'
                          : 'text-[#A5B1C2] hover:text-[#F1F5FA] hover:bg-white/5'
                      }`}
                    >
                      <span>{s.label}</span>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Atmospheric Audio Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#A5B1C2] hover:text-[#F1F5FA] transition-all cursor-pointer"
            title={muted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
      </header>

      {/* Mission Archive Modal */}
      <ModalDialog
        isOpen={archiveModalOpen}
        onClose={() => setArchiveModalOpen(false)}
        title="Mission Archives // Sector 17 Logs"
        subtitle="Declassified records of prior outer-rim reconnaissance flights"
        maxWidth="lg"
        footer={
          <GameButton variant="glass" size="sm" onClick={() => setArchiveModalOpen(false)}>
            Close Archive
          </GameButton>
        }
      >
        <div className="space-y-3 font-mono text-xs">
          <div className="p-3.5 bg-white/5 rounded-lg border border-white/10 flex items-center justify-between">
            <div>
              <div className="text-white font-semibold">EXPEDITION-IV // CALLISTO OUTPOST</div>
              <div className="text-[#A5B1C2] text-[11px] mt-0.5">MET 118 Days · Discovery: Ancient sub-ice silicate formations</div>
            </div>
            <span className="text-[#31C48D] font-semibold">ARCHIVED</span>
          </div>

          <div className="p-3.5 bg-white/5 rounded-lg border border-white/10 flex items-center justify-between">
            <div>
              <div className="text-white font-semibold">EXPEDITION-III // GANYMEDE MAGNETICS</div>
              <div className="text-[#A5B1C2] text-[11px] mt-0.5">MET 94 Days · Discovery: Aurora flux tube harmonic resonance</div>
            </div>
            <span className="text-[#31C48D] font-semibold">ARCHIVED</span>
          </div>

          <div className="p-3.5 bg-white/5 rounded-lg border border-white/10 flex items-center justify-between">
            <div>
              <div className="text-[#F5A623] font-semibold">EXPEDITION-V // THE EUROPA SURVEY</div>
              <div className="text-[#A5B1C2] text-[11px] mt-0.5">MET IN PROGRESS · Target: Subsurface ocean anomaly</div>
            </div>
            <span className="text-[#F5A623] font-semibold">ACTIVE</span>
          </div>
        </div>
      </ModalDialog>
    </>
  );
};
