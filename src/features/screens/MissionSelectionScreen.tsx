import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '../../components/ui/GameHeader';
import { SceneContainer } from '../../components/ui/SceneContainer';
import { GamePanel } from '../../components/ui/GamePanel';
import { GameButton } from '../../components/ui/GameButton';
import { JupiterSystemScene } from '../../components/scenes/JupiterSystemScene';
import { useExpedition } from '../../context/ExpeditionContext';
import { Compass, Clock } from 'lucide-react';

export const MissionSelectionScreen: React.FC = () => {
  const navigate = useNavigate();
  const { currentMission, selectMission } = useExpedition();

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070B] flex flex-col">
      {/* Game Header */}
      <GameHeader
        title="SELECT MISSION"
        subtitle="Jovian Reconnaissance Vector Selection"
        icon={<Compass size={18} />}
        backTo="/"
        backLabel="MENU"
      />

      {/* Main Viewport Container */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* Interactive 2D Jovian Starchart Scene */}
        <SceneContainer>
          <JupiterSystemScene
            currentMission={currentMission}
            onSelectMission={selectMission}
          />
        </SceneContainer>

        {/* Floating Mission Information Panel (Left Side, exactly like reference) */}
        <div className="absolute left-6 md:left-12 top-8 z-20 w-80 sm:w-96">
          <GamePanel
            title={currentMission.title}
            subtitle={`${currentMission.target} · ${currentMission.targetType}`}
            className="border-white/15"
          >
            {/* Scientific Objectives */}
            <div className="space-y-3 mb-6">
              <span className="font-display text-xs font-semibold uppercase tracking-wider text-[#F1F5FA] block">
                Objective
              </span>
              <ul className="space-y-2.5 font-mono text-xs text-[#A5B1C2]">
                {currentMission.objectives.map((obj, i) => (
                  <li key={i} className="flex items-center gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623] shadow-[0_0_6px_rgba(245,166,35,0.7)]" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Mission Difficulty */}
            <div className="flex items-center justify-between py-2.5 border-t border-white/10 text-xs font-mono">
              <span className="text-[#A5B1C2]">Difficulty</span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-3.5 h-2 rounded-xs ${
                      i < currentMission.difficulty
                        ? 'bg-[#F5A623] shadow-[0_0_8px_rgba(245,166,35,0.8)]'
                        : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Estimated Duration */}
            <div className="flex items-center justify-between py-2.5 border-t border-white/10 text-xs font-mono mb-6">
              <span className="text-[#A5B1C2]">Est. Duration</span>
              <div className="flex items-center gap-1.5 text-white font-semibold">
                <Clock size={13} className="text-[#35C6F4]" />
                <span>{currentMission.estimatedDuration}</span>
              </div>
            </div>

            {/* Primary Action Button */}
            <GameButton
              variant="amber"
              size="md"
              fullWidth
              onClick={() => navigate('/workshop')}
              className="h-11 font-bold text-xs tracking-widest shadow-lg"
            >
              PLAN MISSION
            </GameButton>
          </GamePanel>
        </div>
      </div>
    </div>
  );
};
