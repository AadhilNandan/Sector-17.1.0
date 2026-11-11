import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MainMenuScene } from '../../components/scenes/MainMenuScene';
import { SceneContainer } from '../../components/ui/SceneContainer';
import { GameButton } from '../../components/ui/GameButton';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { sounds } from '../../utils/soundEffects';
import { Volume2, VolumeX, Terminal } from 'lucide-react';

export const MainMenuScreen: React.FC = () => {
  const navigate = useNavigate();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [muted, setMuted] = useState(sounds.getMuted());

  // Settings mock state
  const [graphicQuality, setGraphicQuality] = useState('High');
  const [hudScale, setHudScale] = useState('100%');

  const handleToggleSound = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    sounds.setMuted(nextMuted);
    if (!nextMuted) {
      sounds.playClick();
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070B]">
      {/* Cinematic 2D Background Scene */}
      <SceneContainer>
        <MainMenuScene />
      </SceneContainer>

      {/* Top minimal game status bar */}
      <div className="relative z-20 flex items-center justify-between px-6 py-4 select-none">
        <div className="flex items-center gap-2 text-xs font-mono text-[#A5B1C2]">
          <Terminal size={14} className="text-[#F5A623]" />
          <span>DEEP SPACE TELEMETRY FEED · SYNCHRONIZED</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-[#A5B1C2]">
          <span className="hidden sm:inline">SECTOR 17 PROTOCOL</span>
          <span className="text-[#35C6F4]">v1.0.4-EXPEDITION</span>

          <button
            type="button"
            onClick={handleToggleSound}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#A5B1C2] hover:text-white transition-colors cursor-pointer"
            title="Toggle Sound"
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
      </div>

      {/* Center Hero Brand & Primary Action Menu */}
      <div className="relative z-20 flex flex-col items-center justify-center h-[calc(100vh-120px)] px-4 select-none">
        {/* Title Block */}
        <div className="text-center space-y-3 mb-10">
          <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-[0.2em] text-[#F1F5FA] uppercase drop-shadow-[0_4px_32px_rgba(0,0,0,0.9)]">
            SECTOR 17
          </h1>
          <p className="font-display text-xs sm:text-sm tracking-[0.38em] uppercase text-[#A5B1C2]">
            — THE LAST EXPEDITION —
          </p>
        </div>

        {/* Action Buttons Stack */}
        <div className="flex flex-col items-center gap-3.5 w-64 sm:w-72">
          {/* Primary Action */}
          <GameButton
            variant="amber"
            size="lg"
            fullWidth
            onClick={() => navigate('/missions')}
            className="h-12 text-sm tracking-widest font-bold"
          >
            START EXPEDITION
          </GameButton>

          {/* Secondary Actions */}
          <GameButton
            variant="glass"
            size="md"
            fullWidth
            onClick={() => setArchiveOpen(true)}
            className="h-11 font-medium"
          >
            MISSION ARCHIVE
          </GameButton>

          <GameButton
            variant="glass"
            size="md"
            fullWidth
            onClick={() => setSettingsOpen(true)}
            className="h-11 font-medium"
          >
            SETTINGS
          </GameButton>
        </div>
      </div>

      {/* Mission Archive Modal */}
      <ModalDialog
        isOpen={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        title="Mission Archive // Logged Expeditions"
        subtitle="Historical records of outer solar system scientific surveys"
        maxWidth="lg"
        footer={
          <GameButton variant="glass" size="sm" onClick={() => setArchiveOpen(false)}>
            Close Archive
          </GameButton>
        }
      >
        <div className="space-y-3 font-mono text-xs">
          <div className="p-4 bg-white/5 rounded-lg border border-white/10 space-y-1">
            <div className="flex justify-between text-white font-semibold">
              <span>EXPEDITION-IV // CALLISTO SCIENTIFIC</span>
              <span className="text-[#31C48D]">RECORD ARCHIVED</span>
            </div>
            <p className="text-[#A5B1C2] text-[11px]">
              Survey of Callisto's Valhalla multi-ring basin. Discovered ancient impact-melt hydrates.
            </p>
            <div className="text-[#35C6F4] text-[10px] pt-1">SCORE: 8,920 / 10,000 · OUTCOME: SUCCESS</div>
          </div>

          <div className="p-4 bg-white/5 rounded-lg border border-white/10 space-y-1">
            <div className="flex justify-between text-white font-semibold">
              <span>EXPEDITION-III // GANYMEDE MAGNETOSPHERE</span>
              <span className="text-[#31C48D]">RECORD ARCHIVED</span>
            </div>
            <p className="text-[#A5B1C2] text-[11px]">
              Mapped intrinsic dipole magnetic field interacting with Jovian plasma sheet.
            </p>
            <div className="text-[#35C6F4] text-[10px] pt-1">SCORE: 7,840 / 10,000 · OUTCOME: SUCCESS</div>
          </div>

          <div className="p-4 bg-[#F5A623]/10 rounded-lg border border-[#F5A623]/30 space-y-1">
            <div className="flex justify-between text-[#F5A623] font-semibold">
              <span>EXPEDITION-V // THE EUROPA SURVEY</span>
              <span className="text-[#F5A623]">ACTIVE CAMPAIGN</span>
            </div>
            <p className="text-[#F1F5FA] text-[11px]">
              Primary mission ready for deployment. Target: Subsurface ocean and non-natural signatures.
            </p>
          </div>
        </div>
      </ModalDialog>

      {/* Settings Modal */}
      <ModalDialog
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Settings // Mission Terminal Preferences"
        subtitle="Audio, interface scale and rendering configuration"
        maxWidth="md"
        footer={
          <GameButton variant="amber" size="sm" onClick={() => setSettingsOpen(false)}>
            Apply & Return
          </GameButton>
        }
      >
        <div className="space-y-4 font-mono text-xs">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-[#A5B1C2] mb-1.5 block">
              Display Rendering Quality
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['Medium', 'High', 'Cinematic'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setGraphicQuality(q)}
                  className={`py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                    graphicQuality === q
                      ? 'bg-[#F5A623]/20 border-[#F5A623] text-white font-bold'
                      : 'bg-white/5 border-white/10 text-[#A5B1C2] hover:bg-white/10'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-wider text-[#A5B1C2] mb-1.5 block">
              HUD Interface Scale
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['90%', '100%', '110%'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setHudScale(s)}
                  className={`py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                    hudScale === s
                      ? 'bg-[#F5A623]/20 border-[#F5A623] text-white font-bold'
                      : 'bg-white/5 border-white/10 text-[#A5B1C2] hover:bg-white/10'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};
