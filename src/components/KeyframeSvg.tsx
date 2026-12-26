import React from 'react';
import type { ExercisePattern } from '../types/schema';

interface KeyframeSvgProps {
  pattern: ExercisePattern;
  step: 1 | 2 | 3;
}

/**
 * 离线 3 步动作关键帧图解 SVG（起始位 / 慢落拉伸 / 推起锁定），支持飞行模式教学查看
 */
export const KeyframeSvg: React.FC<KeyframeSvgProps> = ({ pattern, step }) => {
  const accent = step === 1 ? '#38bdf8' : step === 2 ? '#fb7185' : '#34d399';

  const isPress =
    pattern === 'bench_press' || pattern === 'incline_press' || pattern === 'overhead_press';
  const isPull =
    pattern === 'pullup' || pattern === 'pulldown' || pattern === 'row' || pattern === 'face_pull';
  const isLower =
    pattern === 'squat' ||
    pattern === 'rdl' ||
    pattern === 'leg_press' ||
    pattern === 'leg_curl' ||
    pattern === 'calf_raise';

  if (isPress) {
    const barY = step === 1 ? 26 : step === 2 ? 44 : 20;
    const inclineTilt = pattern === 'incline_press' ? -14 : 0;
    return (
      <svg viewBox="0 0 110 82" className="h-16 w-full" aria-hidden="true">
        {/* Bench */}
        <path d="M 18 66 L 92 66 M 28 66 L 28 54 M 80 66 L 80 54" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
        <g transform={`rotate(${inclineTilt} 55 54)`}>
          <rect x="24" y="50" width="60" height="6" rx="3" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />
          {/* Torso & head */}
          <circle cx="32" cy="43" r="6" fill="#cbd5e1" />
          <path d="M 38 46 L 68 48 L 82 54" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" fill="none" />
          {/* Highlighted chest */}
          <ellipse cx="50" cy="45" rx="8" ry="3.5" fill={step === 2 ? '#fb7185' : '#38bdf8'} opacity="0.85" />
          {/* Arms */}
          <path
            d={`M 47 45 L ${step === 2 ? 44 : 49} ${(45 + barY) / 2 + 4} L 50 ${barY}`}
            stroke="#e2e8f0"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Barbell */}
          <line x1="28" y1={barY} x2="72" y2={barY} stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
          <rect x="26" y={barY - 7} width="5" height="14" rx="2" fill="#38bdf8" />
          <rect x="69" y={barY - 7} width="5" height="14" rx="2" fill="#38bdf8" />
        </g>
        {/* Direction arrow */}
        <path
          d={step === 2 ? 'M 88 22 L 88 42 M 83 36 L 88 42 L 93 36' : 'M 88 42 L 88 22 M 83 28 L 88 22 L 93 28'}
          stroke={accent}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    );
  }

  if (isPull) {
    const bodyY = step === 1 ? 46 : step === 2 ? 32 : 42;
    return (
      <svg viewBox="0 0 110 82" className="h-16 w-full" aria-hidden="true">
        {/* Pull bar / cable top */}
        <line x1="16" y1="12" x2="94" y2="12" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
        {/* Arms */}
        <path
          d={`M 36 12 L ${step === 2 ? 30 : 42} ${bodyY - 4} L 48 ${bodyY} M 74 12 L ${step === 2 ? 80 : 68} ${bodyY - 4} L 62 ${bodyY}`}
          stroke="#e2e8f0"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Head + torso */}
        <circle cx="55" cy={bodyY - 10} r="6.5" fill="#cbd5e1" />
        <path
          d={`M 45 ${bodyY} L 65 ${bodyY} L 60 ${bodyY + 24} L 50 ${bodyY + 24} Z`}
          fill={step === 2 ? '#fb7185' : '#64748b'}
          stroke="#e2e8f0"
          strokeWidth="1.2"
        />
        {/* Direction arrow */}
        <path
          d={step === 2 ? 'M 94 46 L 94 24 M 89 30 L 94 24 L 99 30' : 'M 94 24 L 94 46 M 89 40 L 94 46 L 99 40'}
          stroke={accent}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    );
  }

  if (isLower) {
    const hipY = step === 1 ? 36 : step === 2 ? 52 : 34;
    const kneeX = step === 2 ? 68 : 60;
    return (
      <svg viewBox="0 0 110 82" className="h-16 w-full" aria-hidden="true">
        {/* Floor */}
        <line x1="16" y1="72" x2="94" y2="72" stroke="#64748b" strokeWidth="2" />
        {/* Barbell on shoulders */}
        <circle cx="54" cy={hipY - 22} r="6" fill="#cbd5e1" />
        <circle cx="48" cy={hipY - 14} r="5" fill="#38bdf8" opacity="0.9" />
        {/* Torso & legs */}
        <path
          d={`M 50 ${hipY - 14} L 42 ${hipY} L ${kneeX} 54 L 54 70`}
          stroke="#e2e8f0"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d={`M 42 ${hipY} L ${kneeX} 54`}
          stroke={step === 2 ? '#fb7185' : '#38bdf8'}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d={step === 2 ? 'M 86 24 L 86 50 M 81 44 L 86 50 L 91 44' : 'M 86 50 L 86 24 M 81 30 L 86 24 L 91 30'}
          stroke={accent}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    );
  }

  // Isolation / Arm / Fly / Core pattern
  const armAngleY = step === 1 ? 52 : step === 2 ? 30 : 22;
  return (
    <svg viewBox="0 0 110 82" className="h-16 w-full" aria-hidden="true">
      <circle cx="55" cy="20" r="6.5" fill="#cbd5e1" />
      <rect x="46" y="29" width="18" height="28" rx="6" fill="#475569" stroke="#cbd5e1" strokeWidth="1.2" />
      <path
        d={`M 46 34 L 28 ${armAngleY} M 64 34 L 82 ${armAngleY}`}
        stroke="#e2e8f0"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="26" cy={armAngleY} r="4.5" fill={accent} />
      <circle cx="84" cy={armAngleY} r="4.5" fill={accent} />
      <path
        d={step === 2 ? 'M 22 48 Q 18 35 28 24' : 'M 88 26 Q 94 38 84 52'}
        stroke={accent}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};
