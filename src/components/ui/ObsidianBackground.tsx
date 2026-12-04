import React from 'react';

interface ObsidianBackgroundProps {
  className?: string;
}

/**
 * Ambient backdrop for Obsidian Code.
 *
 * Combines:
 * 1. Obsidian & Amethyst radial depth — evokes volcanic glass and active presence.
 * 2. Masked coordinate grid — grounds the developer-tool / Monaco editor aesthetic.
 * 3. Subtle CRDT mesh topology — represents distributed peers converging on shared state.
 */
export function ObsidianBackground({ className = '' }: ObsidianBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Primary Amethyst & Obsidian Ambient Glow */}
      <div
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[960px] h-[520px] rounded-full opacity-[0.14] blur-[120px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(124, 58, 237, 0.75) 0%, rgba(124, 58, 237, 0.18) 45%, transparent 75%)',
        }}
      />

      {/* Secondary Cool Slate / Sync Glow */}
      <div
        className="absolute top-[38%] -right-32 w-[620px] h-[620px] rounded-full opacity-[0.07] blur-[130px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(56, 189, 248, 0.55) 0%, rgba(124, 58, 237, 0.2) 50%, transparent 75%)',
        }}
      />

      {/* Masked Coordinate Grid */}
      <div
        className="absolute inset-0 opacity-[0.28]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage:
            'radial-gradient(ellipse 80% 65% at 50% 25%, black 20%, transparent 80%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 80% 65% at 50% 25%, black 20%, transparent 80%)',
        }}
      />

      {/* Subtle CRDT Peer-Mesh Topology */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.12]"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1440 900"
      >
        <defs>
          <radialGradient id="obsidian-node-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g stroke="rgba(167, 139, 250, 0.32)" strokeWidth="1" fill="none">
          <path d="M120 180 L380 120 L680 210 L1020 110 L1320 190" />
          <path d="M380 120 L520 340 L680 210" />
          <path d="M1020 110 L900 320 L680 210" />
          <path d="M120 180 L240 410 L520 340" />
          <path d="M1320 190 L1180 420 L900 320" />
        </g>
        <g>
          {[
            [120, 180],
            [380, 120],
            [680, 210],
            [1020, 110],
            [1320, 190],
            [520, 340],
            [900, 320],
            [240, 410],
            [1180, 420],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="10" fill="url(#obsidian-node-glow)" />
              <circle cx={cx} cy={cy} r="2.2" fill="#c4b5fd" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
