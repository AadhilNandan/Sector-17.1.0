import React from 'react';
import type { SpacecraftConfig } from '../../types/game';

export interface WorkshopHangarSceneProps {
  spacecraft: SpacecraftConfig;
}

export const WorkshopHangarScene: React.FC<WorkshopHangarSceneProps> = ({ spacecraft }) => {
  const isSolar = spacecraft.parts.power.id === 'power-solar-wings';
  const isIon = spacecraft.parts.propulsion.id === 'prop-ion-gridded';
  const isRadar = spacecraft.parts.instruments.id === 'inst-subsurface-radar';

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden bg-[#080D16]">
      {/* Real NASA Cleanroom / Assembly Bay Background Layer */}
      <div
        className="absolute inset-0 w-full h-full bg-cover bg-center opacity-30 mix-blend-luminosity scale-105"
        style={{ backgroundImage: `url('/assets/images/hangar_craft.jpg')` }}
      />
      <div className="absolute inset-0 w-full h-full bg-gradient-to-t from-[#05070B] via-[#080D16]/80 to-[#080D16]/90" />

      {/* Industrial Hangar Overhead Structure & Spotlights */}
      <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="hangarFloorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#101925" />
            <stop offset="35%" stopColor="#162232" />
            <stop offset="100%" stopColor="#05070B" />
          </linearGradient>

          <linearGradient id="warmSpotlight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F5A623" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#080D16" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="solarFlexWing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#172554" />
            <stop offset="50%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>

          <linearGradient id="fuselageTitanium" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F1F5FA" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="85%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>

          <linearGradient id="goldMLIFoil" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="40%" stopColor="#F5A623" />
            <stop offset="80%" stopColor="#D88A18" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
        </defs>

        {/* Overhead Gantry Crane Bridge */}
        <rect x="0" y="32" width="100%" height="28" fill="#101925" stroke="#162232" />
        <rect x="520" y="28" width="200" height="36" fill="#D88A18" rx="4" />
        <text x="620" y="52" textAnchor="middle" fill="#05070B" fontSize="12" fontFamily="monospace" fontWeight="bold">
          CRANE GANTRY · 50 TON CAPACITY
        </text>

        {/* Volumetric Spotlights Focused on Pedestal */}
        <polygon points="540,64 380,530 680,530" fill="url(#warmSpotlight)" />
        <polygon points="680,64 540,530 840,530" fill="url(#warmSpotlight)" />

        {/* Cable Hoist Suspended */}
        <line x1="620" y1="64" x2="620" y2="200" stroke="#CBD5E1" strokeWidth="2" />
        <path d="M 610 200 C 610 220, 630 220, 630 200" fill="none" stroke="#F5A623" strokeWidth="4" />

        {/* Reflective Polished Floor with Tactical Grid */}
        <polygon points="0,530 100%,530 100%,100% 0,100%" fill="url(#hangarFloorGrad)" />
        <line x1="0" y1="530" x2="100%" y2="530" stroke="#F5A623" strokeWidth="1.5" strokeOpacity="0.4" />
        <line x1="220" y1="530" x2="0" y2="900" stroke="#162232" strokeWidth="1" />
        <line x1="520" y1="530" x2="360" y2="900" stroke="#162232" strokeWidth="1" />
        <line x1="820" y1="530" x2="980" y2="900" stroke="#162232" strokeWidth="1" />
        <line x1="1120" y1="530" x2="1340" y2="900" stroke="#162232" strokeWidth="1" />

        {/* Heavy Assembly Turntable Pedestal */}
        <g transform="translate(620, 530)">
          <ellipse cx="0" cy="0" rx="150" ry="26" fill="#0B1422" stroke="#F5A623" strokeWidth="2" />
          <ellipse cx="0" cy="-8" rx="120" ry="20" fill="#101925" stroke="#334155" strokeWidth="1.5" />
          <rect x="-40" y="-105" width="80" height="100" fill="#162232" stroke="#475569" strokeWidth="2" />
          <circle cx="0" cy="-105" r="32" fill="#0B1422" stroke="#F5A623" strokeWidth="2" />
        </g>

        {/* ======================================================== */}
        {/* MODULAR SCIENTIFIC SPACECRAFT (Centered at 620, 370)     */}
        {/* ======================================================== */}
        <g transform="translate(620, 370)">
          {/* 1. Left Power Subsystem (Solar Wings vs RTG) */}
          {isSolar ? (
            <g transform="translate(-190, -25)">
              <line x1="0" y1="25" x2="90" y2="25" stroke="#CBD5E1" strokeWidth="6" />
              {/* Solar Array Frame with High-Tech Cells */}
              <rect x="-150" y="-35" width="150" height="120" rx="4" fill="url(#solarFlexWing)" stroke="#CBD5E1" strokeWidth="2" />
              {/* Cell Grid Lines */}
              <line x1="-112" y1="-35" x2="-112" y2="85" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="-75" y1="-35" x2="-75" y2="85" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="-38" y1="-35" x2="-38" y2="85" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="-150" y1="5" x2="0" y2="5" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="-150" y1="45" x2="0" y2="45" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
            </g>
          ) : (
            <g transform="translate(-150, 0)">
              <line x1="0" y1="0" x2="60" y2="0" stroke="#CBD5E1" strokeWidth="8" />
              <rect x="-50" y="-28" width="50" height="56" rx="6" fill="#162232" stroke="#F5A623" strokeWidth="2" />
              <circle cx="-25" cy="0" r="12" fill="#F5A623" opacity="0.85" />
              <text x="-25" y="4" textAnchor="middle" fill="#05070B" fontSize="9" fontFamily="monospace" fontWeight="bold">
                RTG
              </text>
            </g>
          )}

          {/* 2. Right Power Subsystem (Solar Wings vs RTG) */}
          {isSolar ? (
            <g transform="translate(190, -25)">
              <line x1="-90" y1="25" x2="0" y2="25" stroke="#CBD5E1" strokeWidth="6" />
              <rect x="0" y="-35" width="150" height="120" rx="4" fill="url(#solarFlexWing)" stroke="#CBD5E1" strokeWidth="2" />
              <line x1="38" y1="-35" x2="38" y2="85" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="75" y1="-35" x2="75" y2="85" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="112" y1="-35" x2="112" y2="85" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="0" y1="5" x2="150" y2="5" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="0" y1="45" x2="150" y2="45" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.6" />
            </g>
          ) : (
            <g transform="translate(150, 0)">
              <line x1="-60" y1="0" x2="0" y2="0" stroke="#CBD5E1" strokeWidth="8" />
              <rect x="0" y="-28" width="50" height="56" rx="6" fill="#162232" stroke="#F5A623" strokeWidth="2" />
              <circle cx="25" cy="0" r="12" fill="#F5A623" opacity="0.85" />
              <text x="25" y="4" textAnchor="middle" fill="#05070B" fontSize="9" fontFamily="monospace" fontWeight="bold">
                RTG
              </text>
            </g>
          )}

          {/* 3. Central Hexagonal Core Truss & MLI Blankets */}
          <rect x="-100" y="-60" width="200" height="120" rx="12" fill="url(#fuselageTitanium)" stroke="#475569" strokeWidth="2.5" />
          {/* Thermal Gold MLI Foil Insulators */}
          <rect x="-80" y="-40" width="65" height="80" fill="url(#goldMLIFoil)" rx="4" />
          <rect x="15" y="-40" width="65" height="80" fill="url(#goldMLIFoil)" rx="4" />

          {/* Avionics access bay & status ports */}
          <rect x="-12" y="-35" width="24" height="70" fill="#080D16" rx="3" />
          <circle cx="0" cy="-22" r="3.5" fill="#31C48D" />
          <circle cx="0" cy="-8" r="3.5" fill="#35C6F4" />
          <circle cx="0" cy="6" r="3.5" fill="#F5A623" />
          <circle cx="0" cy="20" r="3.5" fill="#31C48D" />

          {/* Mission Designation Decal */}
          <text x="0" y="50" textAnchor="middle" fill="#05070B" fontSize="10" fontFamily="monospace" fontWeight="bold">
            SECTOR 17 · EXP-V
          </text>

          {/* 4. Rear Propulsion Bell (Left) */}
          <g transform="translate(-100, 0)">
            {isIon ? (
              <g>
                <polygon points="0,-26 -40,-38 -40,38 0,26" fill="#162232" stroke="#CBD5E1" strokeWidth="2" />
                <ellipse cx="-40" cy="0" rx="8" ry="36" fill="#0284C7" />
                <ellipse cx="-40" cy="0" rx="5" ry="26" fill="#35C6F4" opacity="0.9" />
              </g>
            ) : (
              <g>
                <polygon points="0,-30 -48,-46 -48,46 0,30" fill="#334155" stroke="#CBD5E1" strokeWidth="2" />
                <ellipse cx="-48" cy="0" rx="10" ry="44" fill="#EA580C" opacity="0.85" />
              </g>
            )}
          </g>

          {/* 5. Forward Science Instruments (Right) */}
          <g transform="translate(100, 0)">
            <polygon points="0,-40 38,-28 38,28 0,40" fill="#E2E8F0" stroke="#64748B" strokeWidth="2" />

            {/* Radar Boom vs High-Res Spectrometer */}
            {isRadar ? (
              <g transform="translate(38, 0)">
                <line x1="0" y1="0" x2="65" y2="0" stroke="#F5A623" strokeWidth="4.5" />
                <path d="M 55 -38 Q 30 0 55 38" fill="none" stroke="#F5A623" strokeWidth="4" />
                <circle cx="42" cy="0" r="4.5" fill="#FFFFFF" />
              </g>
            ) : (
              <g transform="translate(38, 0)">
                <rect x="0" y="-20" width="50" height="40" rx="4" fill="#162232" stroke="#35C6F4" strokeWidth="2" />
                <circle cx="25" cy="0" r="12" fill="#35C6F4" opacity="0.75" />
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};
