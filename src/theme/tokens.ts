/**
 * SECTOR 17 — THE LAST EXPEDITION
 * Design Tokens & Visual Hierarchy (Phase 2A)
 */

export const tokens = {
  colors: {
    // Background Colors
    background: {
      voidBlack: '#05070B',
      deepSpace: '#080D16',
      midnightNavy: '#0B1422',
      panelSurface: '#101925',
      elevatedSurface: '#162232',
    },
    // Glassmorphic Panel Surfaces
    glass: {
      panel: 'rgba(10, 17, 29, 0.75)',
      panelElevated: 'rgba(16, 26, 44, 0.88)',
      borderSubtle: 'rgba(255, 255, 255, 0.09)',
      borderMedium: 'rgba(255, 255, 255, 0.16)',
      borderAmber: 'rgba(245, 166, 35, 0.35)',
      borderCyan: 'rgba(53, 198, 244, 0.35)',
    },
    // Text Colors
    text: {
      primary: '#F1F5FA',
      secondary: '#A5B1C2',
      muted: '#6D7A8D',
    },
    // Accent Colors
    accent: {
      missionAmber: '#F5A623',
      warmGold: '#D88A18',
      technicalCyan: '#35C6F4',
      successGreen: '#31C48D',
      warningAmber: '#F5A623',
      criticalRed: '#EF6464',
    },
  },
  typography: {
    display: '"Space Grotesk", system-ui, -apple-system, sans-serif',
    interface: '"Inter", system-ui, -apple-system, sans-serif',
    technical: '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace',
  },
} as const;

export type ThemeTokens = typeof tokens;
