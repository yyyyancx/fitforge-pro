import React from 'react';

interface AuroraBackgroundProps {
  variant?: 'workout' | 'detail' | 'progress' | 'nutrition' | 'search';
  lightMode?: boolean;
}

/**
 * 深邃极光丝带全屏背景（100% 离线内联 SVG + 渐变，零外链），
 * 穿透高透悬浮液态玻璃卡片，复刻 5 张终稿 UI 的流光丝带质感。
 */
export const AuroraBackground: React.FC<AuroraBackgroundProps> = ({
  variant = 'workout',
  lightMode = false,
}) => {
  if (lightMode) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#F8FAFC]"
      />
    );
  }

  const flip = variant === 'progress' || variant === 'search';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060916]"
    >
      {/* Ambient base radial glows */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 60% at 80% 10%, rgba(14,165,233,0.28) 0%, transparent 60%), radial-gradient(ellipse 80% 60% at 15% 85%, rgba(249,115,22,0.24) 0%, transparent 62%), radial-gradient(ellipse 75% 55% at 50% 45%, rgba(124,58,237,0.25) 0%, transparent 65%), linear-gradient(165deg, #050814 0%, #0b1026 52%, #070b1a 100%)',
        }}
      />

      {/* Luminous sweeping aurora silk ribbons */}
      <svg
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className={`absolute inset-0 h-full w-full opacity-95 transition-transform duration-700 ${
          flip ? 'scale-x-[-1]' : ''
        }`}
      >
        <defs>
          <linearGradient id="ribbonCyanBlue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.88" />
            <stop offset="45%" stopColor="#3b82f6" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.18" />
          </linearGradient>

          <linearGradient id="ribbonVioletCoral" x1="0%" y1="15%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.22" />
            <stop offset="35%" stopColor="#9333ea" stopOpacity="0.85" />
            <stop offset="72%" stopColor="#f97316" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#fb7185" stopOpacity="0.32" />
          </linearGradient>

          <linearGradient id="ribbonWarmSweep" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fb923c" stopOpacity="0.72" />
            <stop offset="48%" stopColor="#ec4899" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.15" />
          </linearGradient>

          <linearGradient id="ribbonBottomTeal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.75" />
            <stop offset="55%" stopColor="#2563eb" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </linearGradient>

          <filter id="auroraBlurSoft" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
          <filter id="auroraBlurFine" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>

        {/* Primary Diagonal Cyan-Blue Silk Ribbon (Top-Right -> Center -> Bottom-Left) */}
        <path
          d="M 320 -40 C 460 110, 340 280, 210 420 C 90 550, -30 660, 75 960 L 185 960 C 95 690, 200 580, 320 450 C 445 315, 510 130, 395 -40 Z"
          fill="url(#ribbonCyanBlue)"
          filter="url(#auroraBlurSoft)"
        />
        <path
          d="M 345 -30 C 440 120, 315 280, 195 415 C 95 530, -5 655, 95 955"
          fill="none"
          stroke="#67e8f9"
          strokeWidth="16"
          strokeOpacity="0.45"
          filter="url(#auroraBlurFine)"
        />

        {/* Luminous Violet-to-Coral Cross Silk Ribbon */}
        <path
          d="M -60 760 C 65 620, 165 560, 255 430 C 340 305, 420 265, 500 220 L 500 355 C 405 390, 325 465, 240 585 C 155 705, 65 780, -60 885 Z"
          fill="url(#ribbonVioletCoral)"
          filter="url(#auroraBlurSoft)"
        />
        <path
          d="M -30 810 C 95 685, 195 595, 285 450 C 360 330, 425 285, 485 260"
          fill="none"
          stroke="#fb923c"
          strokeWidth="14"
          strokeOpacity="0.52"
          filter="url(#auroraBlurFine)"
        />

        {/* Upper-Right Purple Crown Arc */}
        <path
          d="M 240 -50 C 290 85, 405 160, 485 110 L 485 255 C 365 285, 235 190, 185 -50 Z"
          fill="url(#ribbonWarmSweep)"
          opacity="0.72"
          filter="url(#auroraBlurSoft)"
        />

        {/* Lower-Left Teal Aurora Glow (shines right through bottom glass capsule) */}
        <path
          d="M -40 620 C 80 650, 165 770, 140 960 L 10 960 C 30 810, -20 735, -70 700 Z"
          fill="url(#ribbonBottomTeal)"
          filter="url(#auroraBlurSoft)"
        />
      </svg>
    </div>
  );
};
