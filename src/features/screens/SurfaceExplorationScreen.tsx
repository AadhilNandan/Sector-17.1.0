import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '../../components/ui/GameHeader';
import { SceneContainer } from '../../components/ui/SceneContainer';
import { GamePanel } from '../../components/ui/GamePanel';
import { GameButton } from '../../components/ui/GameButton';
import { SurfaceIcyScene } from '../../components/scenes/SurfaceIcyScene';
import { useExpedition } from '../../context/ExpeditionContext';
import { sounds } from '../../utils/soundEffects';
import {
  Compass,
  CheckSquare,
  Square,
  Scan,
  AlertTriangle,
  ArrowRight,
  Radio,
} from 'lucide-react';

export const SurfaceExplorationScreen: React.FC = () => {
  const navigate = useNavigate();
  const { surfaceTasks, toggleSurfaceTask } = useExpedition();

  const handleToggleTask = (id: string) => {
    sounds.playClick();
    toggleSurfaceTask(id);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070B] flex flex-col">
      {/* Game Header */}
      <GameHeader
        title="SURFACE EXPLORATION · EUROPA"
        subtitle="Europan Ice Shelf · Conamara Chaos Survey Grid"
        icon={<Compass size={18} />}
        backTo="/operations"
        backLabel="OPERATIONS"
        rightElement={
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 font-mono text-xs text-[#35C6F4]">
            <Radio size={13} className="animate-pulse text-[#35C6F4]" />
            <span>ROVER TELEMETRY: ACTIVE</span>
          </div>
        }
      />

      {/* Main Viewport Container */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* 2D Surface Icy Environment Scene */}
        <SceneContainer>
          <SurfaceIcyScene />
        </SceneContainer>

        {/* Floating Tasks & Objectives HUD (Right side, exactly like reference) */}
        <div className="absolute right-6 md:right-12 top-8 z-20 w-80 sm:w-96 space-y-4">
          <GamePanel
            title="Current Objective"
            subtitle="Autonomous Rover Directive"
            className="border-white/15"
          >
            {/* Header Objective Banner */}
            <div className="p-3 bg-white/5 rounded-lg border border-white/10 flex items-center gap-3 mb-5">
              <div className="p-2 rounded-lg bg-[#35C6F4]/15 text-[#35C6F4]">
                <Scan size={18} />
              </div>
              <div>
                <div className="font-display text-xs font-bold text-white uppercase tracking-wider">
                  Scan the Structure
                </div>
                <div className="font-mono text-[10px] text-[#A5B1C2]">
                  Target: Colossal non-natural ring anomaly
                </div>
              </div>
            </div>

            {/* Checklist Tasks (Exactly as in screenshot) */}
            <div className="space-y-3 mb-6">
              <span className="font-display text-[11px] font-semibold uppercase tracking-wider text-[#A5B1C2] block">
                Tasks
              </span>

              <div className="space-y-2 font-mono text-xs">
                {surfaceTasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => handleToggleTask(task.id)}
                    className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-all ${
                      task.completed
                        ? 'bg-[#31C48D]/15 border-[#31C48D]/40 text-white'
                        : 'bg-white/5 border-white/10 text-[#A5B1C2] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {task.completed ? (
                      <CheckSquare size={16} className="text-[#31C48D] shrink-0" />
                    ) : (
                      <Square size={16} className="text-[#6D7A8D] shrink-0" />
                    )}
                    <span className={task.completed ? 'font-medium' : ''}>
                      {task.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Warning Alert Banner */}
            <div className="p-2.5 mb-5 bg-[#F5A623]/10 border border-[#F5A623]/30 rounded-lg flex items-start gap-2.5 text-[11px] font-mono text-[#F5A623]">
              <AlertTriangle size={15} className="shrink-0 mt-0.5" />
              <span>
                Energy pulse detected from the anomaly. Radiation sensors registered +18.4% flux variance.
              </span>
            </div>

            {/* Primary Action Button */}
            <GameButton
              variant="amber"
              size="md"
              fullWidth
              onClick={() => navigate('/anomaly')}
              icon={<ArrowRight size={15} />}
              iconPosition="right"
              className="h-11 font-bold text-xs tracking-widest shadow-lg"
            >
              APPROACH & INVESTIGATE ANOMALY
            </GameButton>
          </GamePanel>
        </div>
      </div>
    </div>
  );
};
