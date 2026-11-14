/**
 * SECTOR 17 — Live Mission Operations Dashboard (Phase 6.2)
 * Primary flight operations console driven entirely by authoritative simulation runtime snapshots.
 *
 * DATA SOURCE MAPPING:
 * - Mission Clock: snapshot.formattedMET & snapshot.metSeconds -> MissionClock / TimeController
 * - Flight Software State: snapshot.flightState -> MissionExecutionController
 * - Runtime Lifecycle: snapshot.lifecycle -> SimulationRuntime
 * - Subsystems Health: snapshot.subsystems -> SubsystemManager
 * - Power Budget: snapshot.powerBudget -> calculatePowerBudget()
 * - Thermal Balance: snapshot.thermalModel -> calculateThermalEquilibrium()
 * - Propulsion Reserves: snapshot.propellantRemainingKg -> PropulsionSubsystem
 * - SSDR Storage: snapshot.storage -> OnboardStorage
 * - DSN Communications: snapshot.communications -> CommunicationManager.evaluateVisibility()
 * - Mission Objectives: snapshot.objectives -> MissionObjectiveEvaluator
 * - Event History: snapshot.recentEvents -> MissionEventEngine
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '../../components/ui/GameHeader';
import { SceneContainer } from '../../components/ui/SceneContainer';
import { GamePanel } from '../../components/ui/GamePanel';
import { GameButton } from '../../components/ui/GameButton';
import { TransitCruiseScene } from '../../components/scenes/TransitCruiseScene';
import { useSimulationSnapshot } from '../../runtime';
import { sounds } from '../../utils/soundEffects';
import {
  Activity,
  ArrowRight,
  Compass,
  Layers,
  Zap,
  Radio,
  Target,
  Maximize2,
  Minimize2,
} from 'lucide-react';

import { SimulationControlBar } from './operations/SimulationControlBar';
import { SubsystemsPanel } from './operations/SubsystemsPanel';
import { PowerThermalPanel } from './operations/PowerThermalPanel';
import { PropulsionStoragePanel } from './operations/PropulsionStoragePanel';
import { CommunicationsPanel } from './operations/CommunicationsPanel';
import { MissionObjectivesPanel } from './operations/MissionObjectivesPanel';
import { MissionEventLogPanel } from './operations/MissionEventLogPanel';
import { NavigationPanel } from './operations/NavigationPanel';

type TelemetryTab = 'all' | 'engineering' | 'navigation' | 'comms' | 'objectives';

export const MissionOperationsScreen: React.FC = () => {
  const navigate = useNavigate();
  const snap = useSimulationSnapshot();

  const [activeTab, setActiveTab] = useState<TelemetryTab>('all');
  const [viewportExpanded, setViewportExpanded] = useState(false);

  const handleTabChange = (tab: TelemetryTab) => {
    sounds.playClick(1100);
    setActiveTab(tab);
  };

  const handleProceedToSurface = () => {
    sounds.playClick(1400);
    navigate('/surface');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070B] flex flex-col select-none">
      {/* 1. Mission Header */}
      <GameHeader
        title="SECTOR 17 · LIVE MISSION OPERATIONS"
        subtitle="EXPEDITION-V — THE EUROPA SURVEY · SPACECRAFT AETHON"
        icon={<Activity size={18} className="text-[#35C6F4]" />}
        backTo="/trajectory"
        backLabel="TRAJECTORY"
        rightElement={
          <div className="flex items-center gap-3">
            {/* Real Simulation MET Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 font-mono text-xs text-[#35C6F4] font-bold tracking-widest shadow-inner">
              <span className="text-[10px] text-[#A5B1C2] uppercase">MET</span>
              <span>{snap.formattedMET}</span>
            </div>

            {/* Campaign Progression Gateway */}
            <button
              type="button"
              onClick={() => {
                sounds.playClick(1200);
                navigate('/campaign');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5A623]/15 hover:bg-[#F5A623]/25 border border-[#F5A623]/30 text-[#F5A623] font-mono text-xs font-bold tracking-wider uppercase transition-all cursor-pointer shadow-md"
              title="Open Expedition Campaign Progression"
            >
              <Layers size={13} />
              <span>Campaign ({snap.campaign?.overallProgressPercent ?? 0}%)</span>
            </button>

            {/* Mission Decisions Gateway */}
            <button
              type="button"
              onClick={() => {
                sounds.playClick(1200);
                navigate('/decisions');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#35C6F4]/15 hover:bg-[#35C6F4]/25 border border-[#35C6F4]/30 text-[#35C6F4] font-mono text-xs font-bold tracking-wider uppercase transition-all cursor-pointer shadow-md"
              title="Open Mission Decision & Execution Station"
            >
              <Compass size={13} />
              <span>Decisions ({snap.availableDecisions.length})</span>
            </button>
          </div>
        }
      />

      {/* 2. Top Simulation Controls Bar */}
      <div className="px-4 py-2 border-b border-white/10 bg-[#080D16]/95 z-30">
        <SimulationControlBar />
      </div>

      {/* 3. Main Dashboard Workspace */}
      <div className="relative flex-1 w-full h-full overflow-hidden flex flex-col">
        {/* Background 2D Celestial Viewport Container */}
        <div
          className={`absolute inset-0 w-full h-full transition-all duration-500 ${
            viewportExpanded ? 'opacity-100' : 'opacity-85'
          }`}
        >
          <SceneContainer>
            <TransitCruiseScene />
          </SceneContainer>
        </div>

        {/* Viewport Overlay Tabs & Layout Selector */}
        <div className="absolute top-3 right-4 z-20 flex items-center gap-2">
          {/* Tab Selector */}
          <div className="flex items-center p-1 rounded-lg bg-[#080D16]/80 backdrop-blur-md border border-white/10 text-xs font-mono">
            <button
              type="button"
              onClick={() => handleTabChange('all')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-[#35C6F4]/20 text-[#35C6F4] border border-[#35C6F4]/30'
                  : 'text-[#A5B1C2] hover:text-white'
              }`}
            >
              <Layers size={12} />
              <span className="hidden md:inline">Full HUD</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('engineering')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                activeTab === 'engineering'
                  ? 'bg-[#35C6F4]/20 text-[#35C6F4] border border-[#35C6F4]/30'
                  : 'text-[#A5B1C2] hover:text-white'
              }`}
            >
              <Zap size={12} />
              <span>Engineering</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('navigation')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                activeTab === 'navigation'
                  ? 'bg-[#35C6F4]/20 text-[#35C6F4] border border-[#35C6F4]/30'
                  : 'text-[#A5B1C2] hover:text-white'
              }`}
            >
              <Compass size={12} />
              <span>Navigation</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('comms')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                activeTab === 'comms'
                  ? 'bg-[#35C6F4]/20 text-[#35C6F4] border border-[#35C6F4]/30'
                  : 'text-[#A5B1C2] hover:text-white'
              }`}
            >
              <Radio size={12} />
              <span>Comms/Storage</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('objectives')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                activeTab === 'objectives'
                  ? 'bg-[#35C6F4]/20 text-[#35C6F4] border border-[#35C6F4]/30'
                  : 'text-[#A5B1C2] hover:text-white'
              }`}
            >
              <Target size={12} />
              <span>Objectives</span>
            </button>
          </div>

          {/* Toggle Fullscreen Viewport Mode */}
          <button
            type="button"
            onClick={() => setViewportExpanded((prev) => !prev)}
            className="p-1.5 rounded-lg bg-[#080D16]/80 backdrop-blur-md border border-white/10 text-[#A5B1C2] hover:text-white transition-all cursor-pointer"
            title={viewportExpanded ? 'Show telemetry panels' : 'Focus celestial viewport'}
          >
            {viewportExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>

        {/* Telemetry Panels Overlay (Hidden if viewport focus mode is active) */}
        {!viewportExpanded && (
          <div className="relative z-10 flex-1 p-4 md:p-6 overflow-y-auto pointer-events-auto">
            {/* Grid Layout depending on activeTab */}
            {activeTab === 'all' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 max-w-[1700px] mx-auto pb-6">
                {/* Left Column: Subsystems & Power/Thermal (Col 1-4) */}
                <div className="lg:col-span-4 flex flex-col gap-4">
                  <SubsystemsPanel />
                  <PowerThermalPanel />
                </div>

                {/* Center Column: Navigation & Propulsion/Storage (Col 5-8) */}
                <div className="lg:col-span-4 flex flex-col gap-4">
                  <NavigationPanel />
                  <PropulsionStoragePanel />
                  <CommunicationsPanel />
                </div>

                {/* Right Column: Objectives, Event Log & Next Phase (Col 9-12) */}
                <div className="lg:col-span-4 flex flex-col gap-4">
                  <MissionObjectivesPanel />
                  <MissionEventLogPanel />

                  {/* Flight Phase Progression Card */}
                  <GamePanel
                    title="Next Flight Phase"
                    subtitle="Europa Reconnaissance & Lander Descent"
                    className="border-white/15"
                  >
                    <p className="font-mono text-xs text-[#A5B1C2] mb-3 leading-relaxed">
                      Telemetry nominal. Carrier AETHON is in Jovian orbit conducting Europa flybys.
                      Proceed to separate surface lander deployment and near-vacuum ice survey when ready.
                    </p>

                    <GameButton
                      variant="amber"
                      size="md"
                      fullWidth
                      onClick={handleProceedToSurface}
                      icon={<ArrowRight size={15} />}
                      iconPosition="right"
                      className="h-10 font-bold text-xs tracking-widest shadow-lg"
                    >
                      PROCEED TO SURFACE EXPLORATION
                    </GameButton>
                  </GamePanel>
                </div>
              </div>
            )}

            {/* Focused View: Engineering */}
            {activeTab === 'engineering' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[1200px] mx-auto pb-6">
                <SubsystemsPanel />
                <PowerThermalPanel />
                <div className="md:col-span-2">
                  <PropulsionStoragePanel />
                </div>
              </div>
            )}

            {/* Focused View: Navigation & Orbit */}
            {activeTab === 'navigation' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[1200px] mx-auto pb-6">
                <NavigationPanel />
                <PropulsionStoragePanel />
              </div>
            )}

            {/* Focused View: Communications & Storage */}
            {activeTab === 'comms' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[1200px] mx-auto pb-6">
                <CommunicationsPanel />
                <PropulsionStoragePanel />
              </div>
            )}

            {/* Focused View: Objectives & Events */}
            {activeTab === 'objectives' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[1200px] mx-auto pb-6">
                <MissionObjectivesPanel />
                <MissionEventLogPanel />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
