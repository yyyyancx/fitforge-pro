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
 * 精准对齐 360×640（viewBox 0 0 240 420）高精解剖底图的 17 个前视图 Path ID
 */
const ANTERIOR_MUSCLES: MusclePathSpec[] = [
  {
    id: 'chest_upper',
    svgId: 'm_front_chest_upper',
    d: 'M 118 86 C 102 82, 85 84, 75 93 C 85 100, 102 101, 118 99 Z M 122 86 C 138 82, 155 84, 165 93 C 155 100, 138 101, 122 99 Z',
  },
  {
    id: 'chest_mid',
    svgId: 'm_front_chest_mid',
    d: 'M 118 99 C 101 100, 84 99, 76 94 C 76 114, 88 127, 108 126 C 115 125, 118 120, 118 112 Z M 122 99 C 139 100, 156 99, 164 94 C 164 114, 152 127, 132 126 C 125 125, 122 120, 122 112 Z',
  },
  {
    id: 'delt_ant',
    svgId: 'm_front_delt_ant',
    d: 'M 75 88 C 63 92, 57 104, 62 117 C 69 116, 75 108, 77 96 Z M 165 88 C 177 92, 183 104, 178 117 C 171 116, 165 108, 163 96 Z',
  },
  {
    id: 'delt_lat',
    svgId: 'm_front_delt_lat',
    d: 'M 66 86 C 54 93, 49 108, 54 124 C 60 123, 62 114, 63 102 Z M 174 86 C 186 93, 191 108, 186 124 C 180 123, 178 114, 177 102 Z',
  },
  {
    id: 'biceps',
    svgId: 'm_front_biceps',
    d: 'M 57 123 C 50 138, 49 156, 56 170 C 64 162, 68 145, 67 126 Z M 183 123 C 190 138, 191 156, 184 170 C 176 162, 172 145, 173 126 Z',
  },
  {
    id: 'brachialis',
    svgId: 'm_front_brachialis',
    d: 'M 51 128 C 45 142, 44 157, 49 169 L 55 168 C 51 154, 51 140, 56 128 Z M 189 128 C 195 142, 196 157, 191 169 L 185 168 C 189 154, 189 140, 184 128 Z',
  },
  {
    id: 'forearm_flex',
    svgId: 'm_front_forearm_flex',
    d: 'M 47 172 C 39 189, 34 208, 33 226 L 46 225 C 52 207, 57 189, 59 172 Z M 193 172 C 201 189, 206 208, 207 226 L 194 225 C 188 207, 183 189, 181 172 Z',
  },
  {
    id: 'serratus',
    svgId: 'm_front_serratus',
    d: 'M 78 122 C 77 136, 81 148, 88 153 L 95 143 C 89 136, 86 129, 85 123 Z M 162 122 C 163 136, 159 148, 152 153 L 145 143 C 151 136, 154 129, 155 123 Z',
  },
  {
    id: 'abs_upper',
    svgId: 'm_front_abs_upper',
    d: 'M 101 129 L 118 129 L 118 164 L 101 164 Z M 122 129 L 139 129 L 139 164 L 122 164 Z',
  },
  {
    id: 'abs_lower',
    svgId: 'm_front_abs_lower',
    d: 'M 102 167 L 118 167 L 118 205 L 106 202 Z M 122 167 L 138 167 L 134 202 L 122 205 Z',
  },
  {
    id: 'obliques',
    svgId: 'm_front_obliques',
    d: 'M 84 146 C 82 166, 85 186, 93 200 L 101 197 L 99 143 Z M 156 146 C 158 166, 155 186, 147 200 L 139 197 L 141 143 Z',
  },
  {
    id: 'hip_flexors',
    svgId: 'm_front_hip_flexors',
    d: 'M 86 202 L 105 207 L 100 226 L 83 220 Z M 154 202 L 135 207 L 140 226 L 157 220 Z',
  },
  {
    id: 'quads_rf',
    svgId: 'm_front_quads_rf',
    d: 'M 94 226 L 107 228 L 107 294 L 94 292 Z M 146 226 L 133 228 L 133 294 L 146 292 Z',
  },
  {
    id: 'quads_vl',
    svgId: 'm_front_quads_vl',
    d: 'M 80 220 C 73 250, 76 280, 86 300 L 94 294 L 93 226 Z M 160 220 C 167 250, 164 280, 154 300 L 146 294 L 147 226 Z',
  },
  {
    id: 'quads_vm',
    svgId: 'm_front_quads_vm',
    d: 'M 108 258 C 115 269, 115 290, 108 302 L 101 298 L 102 262 Z M 132 258 C 125 269, 125 290, 132 302 L 139 298 L 138 262 Z',
  },
  {
    id: 'adductors',
    svgId: 'm_front_adductors',
    d: 'M 107 220 L 118 224 L 114 262 L 106 256 Z M 133 220 L 122 224 L 126 262 L 134 256 Z',
  },
  {
    id: 'tibialis',
    svgId: 'm_front_tibialis',
    d: 'M 87 318 C 83 342, 85 366, 92 384 L 103 382 C 104 360, 103 338, 99 318 Z M 153 318 C 157 342, 155 366, 148 384 L 137 382 C 136 360, 137 338, 141 318 Z',
  },
];

/**
 * 精准对齐 360×640（viewBox 0 0 240 420）高精解剖底图的 17 个后视图 Path ID
 */
const POSTERIOR_MUSCLES: MusclePathSpec[] = [
  {
    id: 'traps_upper',
    svgId: 'm_back_traps_upper',
    d: 'M 110 58 L 130 58 L 160 88 L 120 96 L 80 88 Z',
  },
  {
    id: 'traps_mid',
    svgId: 'm_back_traps_mid',
    d: 'M 94 94 L 146 94 L 139 118 L 101 118 Z',
  },
  {
    id: 'traps_lower',
    svgId: 'm_back_traps_lower',
    d: 'M 104 119 L 136 119 L 120 162 Z',
  },
  {
    id: 'delt_post',
    svgId: 'm_back_delt_post',
    d: 'M 75 88 C 56 94, 50 110, 56 126 C 68 124, 78 114, 84 98 Z M 165 88 C 184 94, 190 110, 184 126 C 172 124, 162 114, 156 98 Z',
  },
  {
    id: 'rhomboids',
    svgId: 'm_back_rhomboids',
    d: 'M 86 98 L 102 100 L 104 126 L 87 122 Z M 154 98 L 138 100 L 136 126 L 153 122 Z',
  },
  {
    id: 'teres',
    svgId: 'm_back_teres',
    d: 'M 75 116 L 90 116 L 88 134 L 74 130 Z M 165 116 L 150 116 L 152 134 L 166 130 Z',
  },
  {
    id: 'lats',
    svgId: 'm_back_lats',
    d: 'M 76 130 C 78 156, 88 176, 103 188 L 114 158 L 94 130 Z M 164 130 C 162 156, 152 176, 137 188 L 126 158 L 146 130 Z',
  },
  {
    id: 'triceps_long',
    svgId: 'm_back_triceps_long',
    d: 'M 63 126 C 58 142, 57 160, 62 173 L 70 168 C 73 152, 72 136, 69 126 Z M 177 126 C 182 142, 183 160, 178 173 L 170 168 C 167 152, 168 136, 171 126 Z',
  },
  {
    id: 'triceps_lat',
    svgId: 'm_back_triceps_lat',
    d: 'M 53 126 C 46 142, 46 160, 52 173 L 60 172 C 56 158, 57 142, 61 126 Z M 187 126 C 194 142, 194 160, 188 173 L 180 172 C 184 158, 183 142, 179 126 Z',
  },
  {
    id: 'forearm_ext',
    svgId: 'm_back_forearm_ext',
    d: 'M 47 175 C 39 193, 35 212, 34 228 L 47 227 C 53 209, 57 192, 59 175 Z M 193 175 C 201 193, 205 212, 206 228 L 193 227 C 187 209, 183 192, 181 175 Z',
  },
  {
    id: 'erectors',
    svgId: 'm_back_erectors',
    d: 'M 104 158 L 118 158 L 118 200 L 103 198 Z M 122 158 L 136 158 L 137 198 L 122 200 Z',
  },
  {
    id: 'glute_med',
    svgId: 'm_back_glute_med',
    d: 'M 84 196 C 88 192, 102 194, 114 200 L 104 210 L 82 208 Z M 156 196 C 152 192, 138 194, 126 200 L 136 210 L 158 208 Z',
  },
  {
    id: 'glute_max',
    svgId: 'm_back_glute_max',
    d: 'M 81 210 C 77 228, 86 245, 108 247 L 118 239 L 118 206 Z M 159 210 C 163 228, 154 245, 132 247 L 122 239 L 122 206 Z',
  },
  {
    id: 'hams_bf',
    svgId: 'm_back_hams_bf',
    d: 'M 82 246 C 77 268, 80 288, 88 304 L 99 302 L 99 248 Z M 158 246 C 163 268, 160 288, 152 304 L 141 302 L 141 248 Z',
  },
  {
    id: 'hams_st',
    svgId: 'm_back_hams_st',
    d: 'M 101 248 L 115 246 C 115 268, 113 288, 108 303 L 100 303 Z M 139 248 L 125 246 C 125 268, 127 288, 132 303 L 140 303 Z',
  },
  {
    id: 'calves_gastro',
    svgId: 'm_back_calves_gastro',
    d: 'M 86 316 C 80 332, 82 348, 91 358 L 103 356 C 107 342, 106 328, 101 316 Z M 154 316 C 160 332, 158 348, 149 358 L 137 356 C 133 342, 134 328, 139 316 Z',
  },
  {
    id: 'calves_soleus',
    svgId: 'm_back_calves_soleus',
    d: 'M 89 358 L 102 358 L 100 385 L 91 385 Z M 151 358 L 138 358 L 140 385 L 149 385 Z',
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
        fillOpacity: 0.65,
        strokeOpacity: 0.8,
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
      <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#0B1020]/70">
        <img
          src={anatomyFrontImg}
          alt="肌群解剖预览"
          className="h-full w-full scale-[1.85] object-cover object-[50%_24%] opacity-90 mix-blend-lighten"
        />
        <svg
          viewBox="50 62 140 130"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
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
        {/* Anterior (Front) View */}
        <div className="flex flex-col items-center">
          <span className="mb-1 text-[11px] font-semibold tracking-[0.18em] text-slate-300/85">
            FRONT · 前视图
          </span>
          <div className="relative aspect-[240/420] w-full max-w-[162px] overflow-hidden rounded-2xl border border-white/12 bg-[#0B1020]">
            <img
              src={anatomyFrontImg}
              alt="人体前视图解剖"
              className="pointer-events-none h-full w-full object-contain select-none"
            />
            <svg
              viewBox="0 0 240 420"
              className="absolute inset-0 h-full w-full select-none"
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

        {/* Posterior (Back) View */}
        <div className="flex flex-col items-center">
          <span className="mb-1 text-[11px] font-semibold tracking-[0.18em] text-slate-300/85">
            BACK · 后视图
          </span>
          <div className="relative aspect-[240/420] w-full max-w-[162px] overflow-hidden rounded-2xl border border-white/12 bg-[#0B1020]">
            <img
              src={anatomyBackImg}
              alt="人体后视图解剖"
              className="pointer-events-none h-full w-full object-contain select-none"
            />
            <svg
              viewBox="0 0 240 420"
              className="absolute inset-0 h-full w-full select-none"
              role="img"
              aria-label="后视图肌肉解剖高亮"
            >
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

      {/* Legend capsule bar placed directly beneath anatomy */}
      {showLegend && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/15 px-3 py-1 text-xs font-medium text-red-100">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626] ring-1 ring-red-300/70" />
            主动肌 (1.0×)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-100">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B] ring-1 ring-amber-200/70" />
            协同肌 (0.5×)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-200">
            点击任意肌群查周容量
          </span>
        </div>
      )}
    </div>
  );
};
