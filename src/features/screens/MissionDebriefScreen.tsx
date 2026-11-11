import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '../../components/ui/GameHeader';
import { SceneContainer } from '../../components/ui/SceneContainer';
import { GamePanel } from '../../components/ui/GamePanel';
import { GameButton } from '../../components/ui/GameButton';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { DebriefOrbitScene } from '../../components/scenes/DebriefOrbitScene';
import { useExpedition } from '../../context/ExpeditionContext';
import { sounds } from '../../utils/soundEffects';
import {
  Award,
  CheckCircle2,
  Check,
  Archive,
  ArrowRight,
} from 'lucide-react';

export const MissionDebriefScreen: React.FC = () => {
  const navigate = useNavigate();
  const { debriefScore, resetExpedition } = useExpedition();
  const [archiveOpen, setArchiveOpen] = useState(false);

  // Trigger triumphant success fanfare on debrief mount
  useEffect(() => {
    sounds.playSuccess();
  }, []);

  const handleNextExpedition = () => {
    sounds.playClick();
    resetExpedition();
    navigate('/missions');
  };

  const scorePercentage = Math.round(
    (debriefScore.finalScore / debriefScore.maxScore) * 100
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070B] flex flex-col">
      {/* Game Header */}
      <GameHeader
        title="MISSION DEBRIEF"
        subtitle="Expedition-V Final Performance Audit & Discoveries"
        icon={<Award size={18} className="text-[#F5A623]" />}
        backTo="/anomaly"
        backLabel="ANOMALY"
      />

      {/* Main Viewport Container */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* 2D Spacecraft Ascending Scene */}
        <SceneContainer>
          <DebriefOrbitScene />
        </SceneContainer>

        {/* ======================================================== */}
        {/* LEFT COLUMN: MISSION OUTCOME & SCIENTIFIC RESULTS        */}
        {/* ======================================================== */}
        <div className="absolute left-6 md:left-12 top-8 z-20 w-80 sm:w-96 space-y-4">
          <GamePanel
            title="Mission Outcome"
            subtitle="Deep Space Directive Evaluation"
            className="border-white/15"
          >
            {/* Success Banner (Large text + Green Checkmark like in reference) */}
            <div className="flex items-center gap-3.5 p-3.5 bg-[#31C48D]/15 rounded-xl border border-[#31C48D]/30 mb-6">
              <div className="w-10 h-10 rounded-full bg-[#31C48D]/25 flex items-center justify-center shrink-0 border border-[#31C48D]/40 shadow-[0_0_14px_rgba(49,196,141,0.5)]">
                <CheckCircle2 size={24} className="text-[#31C48D]" />
              </div>
              <div>
                <div className="text-xs font-mono uppercase text-[#31C48D] font-semibold tracking-wider">
                  Directive Status
                </div>
                <div className="text-2xl font-display font-extrabold tracking-widest text-white uppercase">
                  SUCCESS
                </div>
              </div>
            </div>

            {/* Scientific Results Checklist */}
            <div className="space-y-3 mb-6">
              <span className="font-display text-[11px] font-semibold uppercase tracking-wider text-[#F1F5FA] block">
                Scientific Results
              </span>

              <div className="space-y-2.5 font-mono text-xs">
                {debriefScore.discoveries.map((discovery, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2.5 bg-white/5 rounded-lg border border-white/10"
                  >
                    <span className="text-[#F1F5FA]">{discovery}</span>
                    <Check size={16} className="text-[#31C48D] shrink-0" />
                  </div>
                ))}
              </div>
            </div>

            {/* Decision Narrative Summary */}
            <div className="p-3 bg-black/50 rounded-lg border border-white/10 mb-6 font-mono text-[11px] text-[#A5B1C2] leading-relaxed">
              <span className="text-[#F5A623] font-semibold block mb-1">
                EXECUTIVE LOG:
              </span>
              {debriefScore.decisionSummary}
            </div>

            {/* Mission Archive Button (Exactly as in screenshot) */}
            <GameButton
              variant="glass"
              size="md"
              fullWidth
              onClick={() => setArchiveOpen(true)}
              icon={<Archive size={14} />}
              className="h-11"
            >
              Mission Archive
            </GameButton>
          </GamePanel>
        </div>

        {/* ======================================================== */}
        {/* RIGHT COLUMN: MISSION SCORE & NEXT EXPEDITION            */}
        {/* ======================================================== */}
        <div className="absolute right-6 md:right-12 top-8 z-20 w-80 sm:w-96 space-y-4">
          <GamePanel
            title="Mission Score"
            subtitle="Overall Expedition Rating"
            variant="highlight"
            className="border-white/15"
          >
            {/* Score Numbers & Progress Meter (Exactly like reference) */}
            <div className="mb-6 space-y-2">
              <div className="flex items-baseline justify-between font-mono">
                <span className="text-3xl font-extrabold text-[#35C6F4] tracking-tight drop-shadow-[0_0_12px_rgba(53,198,244,0.5)]">
                  {debriefScore.finalScore.toLocaleString()}
                </span>
                <span className="text-xs text-[#A5B1C2]">
                  / {debriefScore.maxScore.toLocaleString()}
                </span>
              </div>

              {/* Progress Bar with Green/Cyan Fill */}
              <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-[#31C48D] to-[#35C6F4]"
                  style={{ width: `${scorePercentage}%` }}
                />
              </div>
            </div>

            {/* Performance Breakdown Percentages */}
            <div className="space-y-3 font-mono text-xs mb-8">
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <span className="text-[#A5B1C2]">Objective Completion</span>
                <span className="text-[#31C48D] font-bold">
                  {debriefScore.objectiveCompletion}%
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <span className="text-[#A5B1C2]">Resource Efficiency</span>
                <span className="text-white font-bold">
                  {debriefScore.resourceEfficiency}%
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <span className="text-[#A5B1C2]">Risk Handling</span>
                <span className="text-white font-bold">
                  {debriefScore.riskHandling}%
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <span className="text-[#A5B1C2]">Scientific Value</span>
                <span className="text-[#35C6F4] font-bold">
                  {debriefScore.scientificValue}%
                </span>
              </div>
            </div>

            {/* Primary Action Button (Golden amber button, exactly like reference) */}
            <GameButton
              variant="amber"
              size="md"
              fullWidth
              onClick={handleNextExpedition}
              icon={<ArrowRight size={15} />}
              iconPosition="right"
              className="h-11 font-bold text-xs tracking-widest shadow-lg"
            >
              Next Expedition
            </GameButton>
          </GamePanel>
        </div>
      </div>

      {/* Mission Archive Modal */}
      <ModalDialog
        isOpen={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        title="Mission Archives // Permanent Expedition Log"
        subtitle="Expedition-V logged to the planetary science registry"
        maxWidth="lg"
        footer={
          <GameButton variant="glass" size="sm" onClick={() => setArchiveOpen(false)}>
            Close Archive
          </GameButton>
        }
      >
        <div className="space-y-3 font-mono text-xs">
          <div className="p-4 bg-[#F5A623]/15 rounded-lg border border-[#F5A623]/40 space-y-1">
            <div className="flex justify-between text-[#F5A623] font-bold">
              <span>EXPEDITION-V // THE EUROPA SURVEY</span>
              <span>SCORE: {debriefScore.finalScore}</span>
            </div>
            <p className="text-[#F1F5FA] text-[11px] leading-relaxed">
              Target: Europa Subsurface Ocean · Precursor Torus Anomaly Contact Logged · Telemetry Stored.
            </p>
          </div>

          <div className="p-4 bg-white/5 rounded-lg border border-white/10 space-y-1">
            <div className="flex justify-between text-white font-semibold">
              <span>EXPEDITION-IV // CALLISTO SCIENTIFIC</span>
              <span>SCORE: 8,920</span>
            </div>
            <p className="text-[#A5B1C2] text-[11px]">
              Survey of Callisto's Valhalla multi-ring basin. Discovered ancient impact-melt hydrates.
            </p>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};
