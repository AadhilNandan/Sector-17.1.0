import React from 'react';

export const MainMenuScene: React.FC = () => {
  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden bg-[#05070B]">
      {/* Layer 1: Real NASA Deep Space Starfield & Nebula */}
      <div
        className="absolute inset-0 w-full h-full bg-cover bg-center opacity-45 mix-blend-screen scale-105 transition-transform duration-10000 ease-out"
        style={{ backgroundImage: `url('/assets/images/deep_space.jpg')` }}
      />

      {/* Layer 2: Deep space atmospheric vignette */}
      <div className="absolute inset-0 w-full h-full bg-radial from-transparent via-[#05070B]/70 to-[#05070B] pointer-events-none" />

      {/* Layer 3: Realistic High-Resolution Ringed Planet & Moonlight */}
      <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="ringedPlanetGlow" cx="42%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#F1F5FA" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#CBD5E1" stopOpacity="0.8" />
            <stop offset="65%" stopColor="#1E293B" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#05070B" stopOpacity="1" />
          </radialGradient>

          <linearGradient id="ringShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0" />
            <stop offset="20%" stopColor="#CBD5E1" stopOpacity="0.45" />
            <stop offset="42%" stopColor="#94A3B8" stopOpacity="0.75" />
            <stop offset="50%" stopColor="#0F172A" stopOpacity="0.1" />
            <stop offset="68%" stopColor="#E2E8F0" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#05070B" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="lunarRockGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#162232" />
            <stop offset="40%" stopColor="#0B1422" />
            <stop offset="100%" stopColor="#05070B" />
          </linearGradient>
        </defs>

        {/* Ambient pin-sharp starlight */}
        {Array.from({ length: 120 }).map((_, i) => (
          <circle
            key={i}
            cx={`${(i * 83) % 100}%`}
            cy={`${(i * 47) % 80}%`}
            r={((i % 3) + 1) * 0.6}
            fill="#FFFFFF"
            opacity={((i % 4) + 2) / 10}
          />
        ))}

        {/* Giant Ringed Planet in upper right (Off-center cinematic placement) */}
        <g transform="translate(940, 260)">
          {/* Back rings */}
          <ellipse
            cx="0"
            cy="0"
            rx="390"
            ry="82"
            fill="none"
            stroke="url(#ringShadowGrad)"
            strokeWidth="38"
            transform="rotate(-26)"
            opacity="0.85"
          />

          {/* Planet sphere */}
          <circle cx="0" cy="0" r="185" fill="url(#ringedPlanetGlow)" />

          {/* Atmospheric limb light scattering */}
          <circle
            cx="0"
            cy="0"
            r="187"
            fill="none"
            stroke="#35C6F4"
            strokeWidth="2.5"
            opacity="0.45"
          />

          {/* Front rings clipped over planet */}
          <ellipse
            cx="0"
            cy="0"
            rx="390"
            ry="82"
            fill="none"
            stroke="url(#ringShadowGrad)"
            strokeWidth="38"
            transform="rotate(-26)"
            clipPath="polygon(-450 0, 450 0, 450 240, -450 240)"
            opacity="0.9"
          />
        </g>

        {/* Distant moon companion */}
        <circle cx="340" cy="180" r="24" fill="#E2E8F0" opacity="0.65" />
        <circle cx="352" cy="176" r="22" fill="#05070B" />

        {/* Foreground rugged lunar terrain shelf */}
        <path
          d="M 0 540 Q 140 470 280 520 T 560 580 T 840 660 L 1100 750 L 1440 850 L 1440 1000 L 0 1000 Z"
          fill="url(#lunarRockGrad)"
        />

        {/* Rocky jagged cliff spires on left */}
        <polygon points="0,520 80,320 140,490 220,380 300,540" fill="#0B1422" opacity="0.95" />
        <polygon points="60,530 120,370 170,510" fill="#162232" opacity="0.85" />

        {/* Astronaut Explorer standing on ridge (280, 430) */}
        <g transform="translate(280, 430) scale(0.95)">
          {/* Life support backpack */}
          <rect x="-18" y="24" width="14" height="34" rx="4" fill="#334155" />
          <circle cx="-11" cy="20" r="3" fill="#35C6F4" opacity="0.9" />
          {/* EVA Suit & Torso */}
          <path d="M -8 20 Q 0 16 8 20 L 12 56 L -12 56 Z" fill="#E2E8F0" />
          {/* Helmet with Golden Visor */}
          <ellipse cx="0" cy="10" rx="14" ry="15" fill="#475569" />
          <ellipse cx="4" cy="10" rx="10" ry="9" fill="#F5A623" opacity="0.95" />
          <ellipse cx="4" cy="8" rx="8" ry="4" fill="#FEF08A" opacity="0.95" />
          {/* Legs */}
          <path d="M -10 56 L -12 96 L -5 96 L -3 64 L 3 64 L 5 96 L 12 96 L 10 56 Z" fill="#94A3B8" />
          {/* Arms holding navigation tablet */}
          <path d="M -10 24 L -18 46 L -12 48 L -6 28 Z" fill="#94A3B8" />
          <path d="M 8 24 L 16 46 L 22 44 L 12 26 Z" fill="#94A3B8" />
          <rect x="18" y="40" width="12" height="8" rx="1" fill="#35C6F4" opacity="0.9" />
        </g>

        {/* Expedition Lander Craft on right rock shelf (740, 640) */}
        <g transform="translate(740, 640) scale(1.05)">
          {/* Lander hull with carbon heatshield */}
          <rect x="-75" y="-30" width="150" height="46" rx="8" fill="#101925" stroke="#334155" strokeWidth="2" />
          <polygon points="-55,-30 -35,-52 35,-52 55,-30" fill="#162232" />
          {/* Cockpit visor strip */}
          <rect x="-26" y="-46" width="52" height="12" rx="3" fill="#35C6F4" opacity="0.85" />
          {/* Sensor mast */}
          <line x1="0" y1="-52" x2="0" y2="-74" stroke="#CBD5E1" strokeWidth="2.5" />
          <circle cx="0" cy="-76" r="4" fill="#F5A623" />
          {/* Articulated landing legs */}
          <line x1="-60" y1="16" x2="-90" y2="52" stroke="#64748B" strokeWidth="4.5" />
          <line x1="60" y1="16" x2="90" y2="52" stroke="#64748B" strokeWidth="4.5" />
          <line x1="-24" y1="16" x2="-30" y2="52" stroke="#64748B" strokeWidth="3" />
          <line x1="24" y1="16" x2="30" y2="52" stroke="#64748B" strokeWidth="3" />
          {/* Footpads */}
          <rect x="-105" y="50" width="28" height="7" rx="2" fill="#94A3B8" />
          <rect x="77" y="50" width="28" height="7" rx="2" fill="#94A3B8" />
          <rect x="-38" y="50" width="16" height="6" rx="2" fill="#94A3B8" />
          <rect x="22" y="50" width="16" height="6" rx="2" fill="#94A3B8" />
          {/* Soft engine idle glow */}
          <ellipse cx="0" cy="20" rx="32" ry="9" fill="#35C6F4" opacity="0.35" />
        </g>
      </svg>
    </div>
  );
};
