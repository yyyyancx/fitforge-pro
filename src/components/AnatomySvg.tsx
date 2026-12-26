import React from 'react';
import anatomyBackImg from '../assets/images/anatomy_back.webp';
import anatomyFrontImg from '../assets/images/anatomy_front.webp';
import { MUSCLE_METADATA, type MuscleId } from '../types/schema';

interface AnatomySvgProps {
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  onSelectMuscle?: (muscleId: MuscleId) => void;
  selectedMuscle?: MuscleId | null;
  compactTorsoOnly?: boolean;
  showLegend?: boolean;
}

const PRIMARY_FILL = '#DC2626';
const PRIMARY_STROKE = '#FCA5A5';
const SECONDARY_FILL = '#F59E0B';
const SECONDARY_STROKE = '#FDE68A';

interface MusclePathSpec {
  id: MuscleId;
  svgId: string;
  d: string;
}

/**
 * 像素级校准后的 17 个前视图 Path ID（基于 anatomy_front.webp 实测中轴线 cx = 128）
 */
const ANTERIOR_MUSCLES: MusclePathSpec[] = [
  {
    id: 'chest_upper',
    svgId: 'm_front_chest_upper',
    d: 'M 126 85 C 110 83, 94 86, 86 95 C 96 101, 111 101, 126 99 Z M 130 85 C 146 83, 162 86, 170 95 C 160 101, 145 101, 130 99 Z',
  },
  {
    id: 'chest_mid',
    svgId: 'm_front_chest_mid',
    d: 'M 126 99 C 111 100, 95 100, 86 96 C 85 113, 96 125, 114 125 C 122 125, 126 119, 126 111 Z M 130 99 C 145 100, 161 100, 170 96 C 171 113, 160 125, 142 125 C 134 125, 130 119, 130 111 Z',
  },
  {
    id: 'delt_ant',
    svgId: 'm_front_delt_ant',
    d: 'M 86 86 C 77 90, 72 102, 75 114 C 82 113, 86 105, 88 94 Z M 170 86 C 179 90, 184 102, 181 114 C 174 113, 170 105, 168 94 Z',
  },
  {
    id: 'delt_lat',
    svgId: 'm_front_delt_lat',
    d: 'M 78 85 C 68 91, 64 105, 68 119 C 73 118, 75 109, 76 96 Z M 178 85 C 188 91, 192 105, 188 119 C 183 118, 181 109, 180 96 Z',
  },
  {
    id: 'biceps',
    svgId: 'm_front_biceps',
    d: 'M 72 116 C 66 130, 65 147, 71 159 C 79 152, 83 136, 82 119 Z M 184 116 C 190 130, 191 147, 185 159 C 177 152, 173 136, 174 119 Z',
  },
  {
    id: 'brachialis',
    svgId: 'm_front_brachialis',
    d: 'M 66 120 C 60 133, 59 147, 64 158 L 70 157 C 66 145, 66 132, 71 120 Z M 190 120 C 196 133, 197 147, 192 158 L 186 157 C 190 145, 190 132, 185 120 Z',
  },
  {
    id: 'forearm_flex',
    svgId: 'm_front_forearm_flex',
    d: 'M 62 160 C 53 176, 48 193, 45 208 L 57 207 C 64 192, 70 176, 72 160 Z M 194 160 C 203 176, 208 193, 211 208 L 199 207 C 192 192, 186 176, 184 160 Z',
  },
  {
    id: 'serratus',
    svgId: 'm_front_serratus',
    d: 'M 88 124 C 88 136, 92 147, 99 152 L 106 143 C 100 136, 97 130, 96 125 Z M 168 124 C 168 136, 164 147, 157 152 L 150 143 C 156 136, 159 130, 160 125 Z',
  },
  {
    id: 'abs_upper',
    svgId: 'm_front_abs_upper',
    d: 'M 109 128 L 126 128 L 126 162 L 109 162 Z M 130 128 L 147 128 L 147 162 L 130 162 Z',
  },
  {
    id: 'abs_lower',
    svgId: 'm_front_abs_lower',
    d: 'M 110 165 L 126 165 L 126 203 L 114 199 Z M 130 165 L 146 165 L 142 199 L 130 203 Z',
  },
  {
    id: 'obliques',
    svgId: 'm_front_obliques',
    d: 'M 94 142 C 92 162, 95 180, 102 194 L 109 191 L 108 140 Z M 162 142 C 164 162, 161 180, 154 194 L 147 191 L 148 140 Z',
  },
  {
    id: 'hip_flexors',
    svgId: 'm_front_hip_flexors',
    d: 'M 94 194 L 113 200 L 108 218 L 91 212 Z M 162 194 L 143 200 L 148 218 L 165 212 Z',
  },
  {
    id: 'quads_rf',
    svgId: 'm_front_quads_rf',
    d: 'M 98 215 L 111 218 L 111 284 L 98 282 Z M 158 215 L 145 218 L 145 284 L 158 282 Z',
  },
  {
    id: 'quads_vl',
    svgId: 'm_front_quads_vl',
    d: 'M 86 212 C 80 240, 82 268, 91 286 L 98 282 L 97 216 Z M 170 212 C 176 240, 174 268, 165 286 L 158 282 L 159 216 Z',
  },
  {
    id: 'quads_vm',
    svgId: 'm_front_quads_vm',
    d: 'M 111 252 C 119 262, 120 280, 113 292 L 106 288 L 107 256 Z M 145 252 C 137 262, 136 280, 143 292 L 150 288 L 149 256 Z',
  },
  {
    id: 'adductors',
    svgId: 'm_front_adductors',
    d: 'M 111 216 L 124 220 L 119 258 L 111 252 Z M 145 216 L 132 220 L 137 258 L 145 252 Z',
  },
  {
    id: 'tibialis',
    svgId: 'm_front_tibialis',
    d: 'M 90 310 C 86 334, 88 358, 95 378 L 105 376 C 106 354, 105 332, 101 310 Z M 166 310 C 170 334, 168 358, 161 378 L 151 376 C 150 354, 151 332, 155 310 Z',
  },
];

/**
 * 像素级校准后的 17 个后视图 Path ID（基于 anatomy_back.webp 实测中轴线 cx = 112）
 */
const POSTERIOR_MUSCLES: MusclePathSpec[] = [
  {
    id: 'traps_upper',
    svgId: 'm_back_traps_upper',
    d: 'M 102 58 L 122 58 L 144 86 L 112 92 L 80 86 Z',
  },
  {
    id: 'traps_mid',
    svgId: 'm_back_traps_mid',
    d: 'M 88 88 L 136 88 L 129 114 L 95 114 Z',
  },
  {
    id: 'traps_lower',
    svgId: 'm_back_traps_lower',
    d: 'M 96 114 L 128 114 L 112 150 Z',
  },
  {
    id: 'delt_post',
    svgId: 'm_back_delt_post',
    d: 'M 72 82 C 55 86, 48 100, 52 114 C 63 112, 72 103, 77 90 Z M 152 82 C 169 86, 176 100, 172 114 C 161 112, 152 103, 147 90 Z',
  },
  {
    id: 'rhomboids',
    svgId: 'm_back_rhomboids',
    d: 'M 76 94 L 94 94 L 96 118 L 78 115 Z M 148 94 L 130 94 L 128 118 L 146 115 Z',
  },
  {
    id: 'teres',
    svgId: 'm_back_teres',
    d: 'M 68 108 L 84 108 L 82 126 L 68 122 Z M 156 108 L 140 108 L 142 126 L 156 122 Z',
  },
  {
    id: 'lats',
    svgId: 'm_back_lats',
    d: 'M 69 122 C 71 146, 80 164, 94 176 L 105 148 L 87 122 Z M 155 122 C 153 146, 144 164, 130 176 L 119 148 L 137 122 Z',
  },
  {
    id: 'triceps_long',
    svgId: 'm_back_triceps_long',
    d: 'M 58 112 C 54 128, 53 144, 57 155 L 65 150 C 68 136, 68 122, 65 112 Z M 166 112 C 170 128, 171 144, 167 155 L 159 150 C 156 136, 156 122, 159 112 Z',
  },
  {
    id: 'triceps_lat',
    svgId: 'm_back_triceps_lat',
    d: 'M 50 112 C 44 126, 44 143, 49 154 L 56 153 C 53 140, 54 126, 57 112 Z M 174 112 C 180 126, 180 143, 175 154 L 168 153 C 171 140, 170 126, 167 112 Z',
  },
  {
    id: 'forearm_ext',
    svgId: 'm_back_forearm_ext',
    d: 'M 44 156 C 36 172, 31 190, 29 206 L 41 205 C 48 190, 53 172, 55 156 Z M 180 156 C 188 172, 193 190, 195 206 L 183 205 C 176 190, 171 172, 169 156 Z',
  },
  {
    id: 'erectors',
    svgId: 'm_back_erectors',
    d: 'M 96 148 L 111 148 L 111 190 L 95 188 Z M 113 148 L 128 148 L 129 188 L 113 190 Z',
  },
  {
    id: 'glute_med',
    svgId: 'm_back_glute_med',
    d: 'M 76 184 C 82 180, 96 182, 106 188 L 96 198 L 74 196 Z M 148 184 C 142 180, 128 182, 118 188 L 128 198 L 150 196 Z',
  },
  {
    id: 'glute_max',
    svgId: 'm_back_glute_max',
    d: 'M 74 196 C 70 214, 78 232, 99 234 L 111 226 L 111 194 Z M 150 196 C 154 214, 146 232, 125 234 L 113 226 L 113 194 Z',
  },
  {
    id: 'hams_bf',
    svgId: 'm_back_hams_bf',
    d: 'M 72 234 C 67 256, 70 278, 78 294 L 89 292 L 89 236 Z M 152 234 C 157 256, 154 278, 146 294 L 135 292 L 135 236 Z',
  },
  {
    id: 'hams_st',
    svgId: 'm_back_hams_st',
    d: 'M 90 236 L 106 234 C 106 256, 104 278, 99 293 L 90 293 Z M 134 236 L 118 234 C 118 256, 120 278, 125 293 L 134 293 Z',
  },
  {
    id: 'calves_gastro',
    svgId: 'm_back_calves_gastro',
    d: 'M 76 302 C 70 318, 72 336, 81 348 L 94 346 C 98 332, 97 316, 92 302 Z M 148 302 C 154 318, 152 336, 143 348 L 130 346 C 126 332, 127 316, 132 302 Z',
  },
  {
    id: 'calves_soleus',
    svgId: 'm_back_calves_soleus',
    d: 'M 79 348 L 93 348 L 91 384 L 81 384 Z M 145 348 L 131 348 L 133 384 L 143 384 Z',
  },
];

export const AnatomySvg: React.FC<AnatomySvgProps> = ({
  primaryMuscles,
  secondaryMuscles,
  onSelectMuscle,
  selectedMuscle,
  compactTorsoOnly = false,
  showLegend = true,
}) => {
  const primarySet = new Set(primaryMuscles);
  const secondarySet = new Set(secondaryMuscles);

  const getStyle = (id: MuscleId) => {
    if (primarySet.has(id)) {
      return {
        fill: PRIMARY_FILL,
        stroke: PRIMARY_STROKE,
        fillOpacity: 0.72,
        strokeOpacity: 0.85,
        filter: 'url(#muscleGlowRed)',
      };
    }
    if (secondarySet.has(id)) {
      return {
        fill: SECONDARY_FILL,
        stroke: SECONDARY_STROKE,
        fillOpacity: 0.68,
        strokeOpacity: 0.82,
        filter: 'url(#muscleGlowAmber)',
      };
    }
    return {
      fill: 'transparent',
      stroke: 'transparent',
      fillOpacity: 0,
      strokeOpacity: 0,
      filter: undefined,
    };
  };

  if (compactTorsoOnly) {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0B1020]">
        <svg
          viewBox="62 66 132 132"
          className="h-full w-full"
          role="img"
          aria-label="主项肌群解剖预览"
        >
          <defs>
            <filter id="muscleGlowRed" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="muscleGlowAmber" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="1.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <image
            href={anatomyFrontImg}
            x="0"
            y="0"
            width="240"
            height="420"
            preserveAspectRatio="xMidYMid meet"
          />
          {ANTERIOR_MUSCLES.slice(0, 11).map((m) => {
            const st = getStyle(m.id);
            if (st.fillOpacity === 0) return null;
            return (
              <path
                key={m.svgId}
                id={m.svgId}
                d={m.d}
                fill={st.fill}
                fillOpacity={st.fillOpacity}
                stroke={st.stroke}
                strokeOpacity={st.strokeOpacity}
                strokeWidth="1.2"
                filter={st.filter}
                style={{ mixBlendMode: 'screen' }}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-2.5">
        {/* Anterior (Front) View — image & paths share IDENTICAL 240x420 SVG coordinate space */}
        <div className="flex flex-col items-center">
          <span className="mb-1 text-[11px] font-semibold tracking-[0.14em] text-slate-300/85">
            FRONT · 前视图
          </span>
          <div className="relative aspect-[240/420] w-full max-w-[164px] overflow-hidden rounded-2xl border border-white/12 bg-[#0B1020]">
            <svg
              viewBox="0 0 240 420"
              className="h-full w-full select-none"
              role="img"
              aria-label="前视图肌肉解剖高亮"
            >
              <defs>
                <filter id="muscleGlowRed" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="2.6" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="muscleGlowAmber" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="2.0" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <image
                href={anatomyFrontImg}
                x="0"
                y="0"
                width="240"
                height="420"
                preserveAspectRatio="xMidYMid meet"
              />
              {ANTERIOR_MUSCLES.map((m) => {
                const st = getStyle(m.id);
                const isSelected = selectedMuscle === m.id;
                return (
                  <path
                    key={m.svgId}
                    id={m.svgId}
                    d={m.d}
                    fill={isSelected && st.fillOpacity === 0 ? '#38bdf8' : st.fill}
                    fillOpacity={isSelected && st.fillOpacity === 0 ? 0.45 : st.fillOpacity}
                    stroke={isSelected ? '#FFFFFF' : st.stroke}
                    strokeOpacity={isSelected ? 1 : st.strokeOpacity}
                    strokeWidth={isSelected ? 2 : 1}
                    filter={st.filter}
                    style={{ mixBlendMode: 'screen' }}
                    className="cursor-pointer transition-all duration-150"
                    onClick={() => onSelectMuscle?.(m.id)}
                  >
                    <title>{MUSCLE_METADATA[m.id].nameZh}</title>
                  </path>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Posterior (Back) View — image & paths share IDENTICAL 240x420 SVG coordinate space */}
        <div className="flex flex-col items-center">
          <span className="mb-1 text-[11px] font-semibold tracking-[0.14em] text-slate-300/85">
            BACK · 后视图
          </span>
          <div className="relative aspect-[240/420] w-full max-w-[164px] overflow-hidden rounded-2xl border border-white/12 bg-[#0B1020]">
            <svg
              viewBox="0 0 240 420"
              className="h-full w-full select-none"
              role="img"
              aria-label="后视图肌肉解剖高亮"
            >
              <image
                href={anatomyBackImg}
                x="0"
                y="0"
                width="240"
                height="420"
                preserveAspectRatio="xMidYMid meet"
              />
              {POSTERIOR_MUSCLES.map((m) => {
                const st = getStyle(m.id);
                const isSelected = selectedMuscle === m.id;
                return (
                  <path
                    key={m.svgId}
                    id={m.svgId}
                    d={m.d}
                    fill={isSelected && st.fillOpacity === 0 ? '#38bdf8' : st.fill}
                    fillOpacity={isSelected && st.fillOpacity === 0 ? 0.45 : st.fillOpacity}
                    stroke={isSelected ? '#FFFFFF' : st.stroke}
                    strokeOpacity={isSelected ? 1 : st.strokeOpacity}
                    strokeWidth={isSelected ? 2 : 1}
                    filter={st.filter}
                    style={{ mixBlendMode: 'screen' }}
                    className="cursor-pointer transition-all duration-150"
                    onClick={() => onSelectMuscle?.(m.id)}
                  >
                    <title>{MUSCLE_METADATA[m.id].nameZh}</title>
                  </path>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {showLegend && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/15 px-3 py-1 text-xs font-medium text-red-100">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626] ring-1 ring-red-300/70" />
            主发力肌群
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-100">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B] ring-1 ring-amber-200/70" />
            辅助发力肌群
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-200">
            点身体部位看本周练了几组
          </span>
        </div>
      )}
    </div>
  );
};
