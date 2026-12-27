import React from 'react';
import kfArms1 from '../assets/images/kf_arms_1.webp';
import kfArms2 from '../assets/images/kf_arms_2.webp';
import kfArms3 from '../assets/images/kf_arms_3.webp';
import kfLegs1 from '../assets/images/kf_legs_1.webp';
import kfLegs2 from '../assets/images/kf_legs_2.webp';
import kfLegs3 from '../assets/images/kf_legs_3.webp';
import kfPress1 from '../assets/images/kf_press_1.webp';
import kfPress2 from '../assets/images/kf_press_2.webp';
import kfPress3 from '../assets/images/kf_press_3.webp';
import kfPull1 from '../assets/images/kf_pull_1.webp';
import kfPull2 from '../assets/images/kf_pull_2.webp';
import kfPull3 from '../assets/images/kf_pull_3.webp';
import type { ExercisePattern } from '../types/schema';

interface KeyframeSvgProps {
  pattern: ExercisePattern;
  step: 1 | 2 | 3;
}

const KEYFRAME_IMAGES: Record<'press' | 'pull' | 'legs' | 'arms', [string, string, string]> = {
  press: [kfPress1, kfPress2, kfPress3],
  pull: [kfPull1, kfPull2, kfPull3],
  legs: [kfLegs1, kfLegs2, kfLegs3],
  arms: [kfArms1, kfArms2, kfArms3],
};

function resolveGroup(pattern: ExercisePattern): 'press' | 'pull' | 'legs' | 'arms' {
  if (
    pattern === 'bench_press' ||
    pattern === 'incline_press' ||
    pattern === 'overhead_press' ||
    pattern === 'chest_fly'
  ) {
    return 'press';
  }
  if (
    pattern === 'pullup' ||
    pattern === 'pulldown' ||
    pattern === 'row' ||
    pattern === 'face_pull'
  ) {
    return 'pull';
  }
  if (
    pattern === 'squat' ||
    pattern === 'rdl' ||
    pattern === 'leg_press' ||
    pattern === 'leg_curl' ||
    pattern === 'hip_thrust' ||
    pattern === 'leg_extension' ||
    pattern === 'calf_raise'
  ) {
    return 'legs';
  }
  return 'arms';
}

/**
 * 高清离线 3 步动作关键帧图解（起始位 / 慢落拉伸 / 推起锁定），零外链，飞行模式可用
 */
export const KeyframeSvg: React.FC<KeyframeSvgProps> = ({ pattern, step }) => {
  const group = resolveGroup(pattern);
  const src = KEYFRAME_IMAGES[group][step - 1];

  return (
    <div className="aspect-[15/17] w-full overflow-hidden rounded-xl border border-white/12 bg-[#0B1020]">
      <img
        src={src}
        alt={`动作步骤 ${step}`}
        className="h-full w-full object-cover"
        loading="lazy"
      />
    </div>
  );
};
