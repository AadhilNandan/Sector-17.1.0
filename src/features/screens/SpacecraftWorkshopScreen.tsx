import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GameHeader } from '../../components/ui/GameHeader';
import { SceneContainer } from '../../components/ui/SceneContainer';
import { GamePanel } from '../../components/ui/GamePanel';
import { GameButton } from '../../components/ui/GameButton';
import { WorkshopHangarScene } from '../../components/scenes/WorkshopHangarScene';
import { useExpedition } from '../../context/ExpeditionContext';
import { COMPONENT_CATALOG, LAUNCH_VEHICLES } from '../../data/missionsAndComponents';
import type { ComponentCategory, SpacecraftPart, LaunchVehicle } from '../../types/game';
import { sounds } from '../../utils/soundEffects';
import {
  Wrench,
  Layers,
  Flame,
  Zap,
  Radio,
  Thermometer,
  Microscope,
  Rocket,
  Check,
} from 'lucide-react';

export const SpacecraftWorkshopScreen: React.FC = () => {
  const navigate = useNavigate();
  const {
    spacecraft,
    selectedCategory,
    setSelectedCategory,
    selectPart,
    selectLaunchVehicle,
    totalMassKg,
    totalPowerKw,
    budgetUsedPercent,
  } = useExpedition();

  const categories: { id: ComponentCategory; label: string; icon: React.ReactNode }[] = [
    { id: 'structure', label: 'Structure', icon: <Layers size={16} /> },
    { id: 'propulsion', label: 'Propulsion', icon: <Flame size={16} /> },
    { id: 'power', label: 'Power', icon: <Zap size={16} /> },
    { id: 'instruments', label: 'Instruments', icon: <Microscope size={16} /> },
    { id: 'communication', label: 'Communication', icon: <Radio size={16} /> },
    { id: 'thermal', label: 'Thermal', icon: <Thermometer size={16} /> },
  ];

  const availablePartsForCategory = COMPONENT_CATALOG[selectedCategory] || [];
  const activeSelectedPart = spacecraft.parts[selectedCategory];

  const handleSelectPart = (cat: ComponentCategory, part: SpacecraftPart) => {
    sounds.playClick();
    selectPart(cat, part);
  };

  const handleSelectVehicle = (vehicle: LaunchVehicle) => {
    sounds.playClick();
    selectLaunchVehicle(vehicle);
  };

  const handleCategoryChange = (cat: ComponentCategory) => {
    sounds.playHover();
    setSelectedCategory(cat);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070B] flex flex-col">
      {/* Game Header */}
      <GameHeader
        title="SPACECRAFT WORKSHOP"
        subtitle="Expedition-V Modular Integration Bay"
        icon={<Wrench size={18} />}
        backTo="/missions"
        backLabel="MISSIONS"
      />

      {/* Main Assembly Viewport */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {/* 2D Assembly Hangar Scene */}
        <SceneContainer>
          <WorkshopHangarScene spacecraft={spacecraft} />
        </SceneContainer>

        {/* ======================================================== */}
        {/* LEFT COLUMN: CATEGORY NAVIGATION & COMPONENT SELECTION   */}
        {/* ======================================================== */}
        <div className="absolute left-6 md:left-12 top-6 z-20 w-80 space-y-4">
          {/* Vertical Category Selector */}
          <div className="space-y-1.5 p-2 rounded-xl glass-panel border-white/10">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-sans font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#F5A623]/20 text-[#F5A623] border border-[#F5A623] shadow-[0_0_12px_rgba(245,166,35,0.3)]'
                      : 'text-[#A5B1C2] hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={isActive ? 'text-[#F5A623]' : 'text-[#6D7A8D]'}>
                      {cat.icon}
                    </span>
                    <span>{cat.label}</span>
                  </div>

                  <span className="font-mono text-[10px] text-[#A5B1C2]">
                    {spacecraft.parts[cat.id]?.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Contextual Component Choices for Active Category */}
          <GamePanel
            title={`Select ${selectedCategory.toUpperCase()}`}
            subtitle="Configure payload component specifications"
            className="border-white/15"
          >
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {availablePartsForCategory.map((part) => {
                const isSelected = activeSelectedPart?.id === part.id;
                return (
                  <div
                    key={part.id}
                    onClick={() => handleSelectPart(selectedCategory, part)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#F5A623]/15 border-[#F5A623] text-white shadow-[0_0_12px_rgba(245,166,35,0.2)]'
                        : 'bg-white/5 border-white/10 text-[#A5B1C2] hover:border-white/20 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-xs font-semibold text-[#F1F5FA]">{part.name}</span>
                      {isSelected && <Check size={14} className="text-[#F5A623]" />}
                    </div>

                    <p className="font-mono text-[10px] text-[#A5B1C2] mt-1 line-clamp-2">
                      {part.description}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[10px] font-mono border-t border-white/10 pt-1.5">
                      <span className="text-[#35C6F4]">Mass: {part.massKg} kg</span>
                      <span className="text-[#F5A623]">Cost: {part.costBudgetPercent}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </GamePanel>
        </div>

        {/* ======================================================== */}
        {/* RIGHT COLUMN: MISSION STATS & LAUNCH VEHICLE SELECTION   */}
        {/* ======================================================== */}
        <div className="absolute right-6 md:right-12 top-6 z-20 w-80 space-y-4">
          {/* Mission Stats Panel (Exact Layout like Reference) */}
          <GamePanel title="Mission Stats" subtitle="Engineering parameter telemetry" className="border-white/15">
            <div className="space-y-3 font-mono text-xs">
              {/* Mass */}
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <span className="text-[#A5B1C2]">Mass</span>
                <span className="text-white font-bold">{totalMassKg.toLocaleString()} kg</span>
              </div>

              {/* Power */}
              <div className="flex items-center justify-between py-1.5 border-b border-white/10">
                <span className="text-[#A5B1C2]">Power</span>
                <span className="text-[#35C6F4] font-bold">{totalPowerKw.toFixed(1)} kW</span>
              </div>

              {/* Budget Gauge */}
              <div className="py-1.5 border-b border-white/10 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[#A5B1C2]">Budget</span>
                  <span className={budgetUsedPercent <= 100 ? 'text-[#31C48D] font-bold' : 'text-[#EF6464] font-bold'}>
                    {budgetUsedPercent}%
                  </span>
                </div>
                {/* Green Progress Bar like in screenshot */}
                <div className="w-full h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/10">
                  <div
                    className={`h-full transition-all duration-300 ${
                      budgetUsedPercent <= 100 ? 'bg-[#31C48D]' : 'bg-[#EF6464]'
                    }`}
                    style={{ width: `${Math.min(100, budgetUsedPercent)}%` }}
                  />
                </div>
              </div>
            </div>
          </GamePanel>

          {/* Launch Vehicle Selector Panel */}
          <GamePanel
            title="Launch Vehicle"
            subtitle="Heavy lift booster selection"
            className="border-white/15"
          >
            <div className="space-y-2">
              {LAUNCH_VEHICLES.map((vehicle) => {
                const isSelected = spacecraft.launchVehicle.id === vehicle.id;
                return (
                  <div
                    key={vehicle.id}
                    onClick={() => handleSelectVehicle(vehicle)}
                    className={`p-3 rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#F5A623]/15 border-[#F5A623] text-white shadow-[0_0_12px_rgba(245,166,35,0.2)]'
                        : 'bg-white/5 border-white/10 text-[#A5B1C2] hover:border-white/20'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="font-sans text-xs font-semibold text-[#F1F5FA]">{vehicle.name}</div>
                      <div className="font-mono text-[10px] text-[#A5B1C2]">
                        Payload to TJI: {vehicle.maxPayloadKg} kg
                      </div>
                    </div>

                    <div className="text-right">
                      <Rocket size={18} className={isSelected ? 'text-[#F5A623]' : 'text-[#6D7A8D]'} />
                    </div>
                  </div>
                );
              })}
            </div>
          </GamePanel>

          {/* Next Action CTA */}
          <GameButton
            variant="amber"
            size="md"
            fullWidth
            onClick={() => navigate('/trajectory')}
            className="h-11 font-bold text-xs tracking-widest shadow-lg"
          >
            CONFIRM & PLAN TRAJECTORY
          </GameButton>
        </div>
      </div>
    </div>
  );
};
