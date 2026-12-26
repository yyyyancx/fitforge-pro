import React from 'react';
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
const PRIMARY_STROKE = '#991B1B';
const SECONDARY_FILL = '#F59E0B';
const SECONDARY_STROKE = '#B45309';
const INACTIVE_FILL = '#E5E7EB';
const INACTIVE_STROKE = '#CBD5E1';

interface MusclePathSpec {
  id: MuscleId;
  svgId: string;
  d: string;
}

const ANTERIOR_MUSCLES: MusclePathSpec[] = [
  // Upper chest (bilateral clavicular pecs)
  {
    id: 'chest_upper',
    svgId: 'm_front_chest_upper',
    d: 'M 118 96 C 102 92, 84 94, 73 102 C 82 110, 102 111, 118 109 Z M 122 96 C 138 92, 156 94, 167 102 C 158 110, 138 111, 122 109 Z',
  },
  // Mid/lower chest (sternal pecs)
  {
    id: 'chest_mid',
    svgId: 'm_front_chest_mid',
    d: 'M 118 110 C 101 111, 82 111, 74 105 C 74 126, 86 141, 108 140 C 115 139, 118 134, 118 124 Z M 122 110 C 139 111, 158 111, 166 105 C 166 126, 154 141, 132 140 C 125 139, 122 134, 122 124 Z',
  },
  // Anterior deltoid
  {
    id: 'delt_ant',
    svgId: 'm_front_delt_ant',
    d: 'M 72 98 C 60 102, 55 114, 59 128 C 66 127, 72 118, 74 106 Z M 168 98 C 180 102, 185 114, 181 128 C 174 127, 168 118, 166 106 Z',
  },
  // Lateral deltoid
  {
    id: 'delt_lat',
    svgId: 'm_front_delt_lat',
    d: 'M 63 97 C 50 103, 44 118, 49 135 C 55 134, 58 126, 59 114 Z M 177 97 C 190 103, 196 118, 191 135 C 185 134, 182 126, 181 114 Z',
  },
  // Biceps
  {
    id: 'biceps',
    svgId: 'm_front_biceps',
    d: 'M 55 135 C 48 150, 49 170, 56 184 C 63 176, 67 158, 65 137 Z M 185 135 C 192 150, 191 170, 184 184 C 177 176, 173 158, 175 137 Z',
  },
  // Brachialis (lateral upper arm strip)
  {
    id: 'brachialis',
    svgId: 'm_front_brachialis',
    d: 'M 49 138 C 43 152, 43 170, 49 183 L 55 182 C 50 168, 49 152, 54 138 Z M 191 138 C 197 152, 197 170, 191 183 L 185 182 C 190 168, 191 152, 186 138 Z',
  },
  // Forearm flexors
  {
    id: 'forearm_flex',
    svgId: 'm_front_forearm_flex',
    d: 'M 47 187 C 39 205, 36 226, 37 244 L 49 243 C 54 224, 59 204, 60 187 Z M 193 187 C 201 205, 204 226, 203 244 L 191 243 C 186 224, 181 204, 180 187 Z',
  },
  // Serratus anterior
  {
    id: 'serratus',
    svgId: 'm_front_serratus',
    d: 'M 75 132 C 74 146, 78 158, 86 164 L 93 154 C 86 146, 83 139, 82 134 Z M 165 132 C 166 146, 162 158, 154 164 L 147 154 C 154 146, 157 139, 158 134 Z',
  },
  // Upper abs
  {
    id: 'abs_upper',
    svgId: 'm_front_abs_upper',
    d: 'M 101 144 L 118 144 L 118 176 L 101 176 Z M 122 144 L 139 144 L 139 176 L 122 176 Z',
  },
  // Lower abs
  {
    id: 'abs_lower',
    svgId: 'm_front_abs_lower',
    d: 'M 102 180 L 118 180 L 118 214 L 106 211 Z M 122 180 L 138 180 L 134 211 L 122 214 Z',
  },
  // Obliques
  {
    id: 'obliques',
    svgId: 'm_front_obliques',
    d: 'M 83 160 C 81 180, 84 198, 92 212 L 101 209 L 99 156 Z M 157 160 C 159 180, 156 198, 148 212 L 139 209 L 141 156 Z',
  },
  // Hip flexors
  {
    id: 'hip_flexors',
    svgId: 'm_front_hip_flexors',
    d: 'M 88 215 L 106 219 L 101 236 L 84 231 Z M 152 215 L 134 219 L 139 236 L 156 231 Z',
  },
  // Quads: Rectus femoris
  {
    id: 'quads_rf',
    svgId: 'm_front_quads_rf',
    d: 'M 94 238 L 106 240 L 106 302 L 94 300 Z M 146 238 L 134 240 L 134 302 L 146 300 Z',
  },
  // Quads: Vastus lateralis
  {
    id: 'quads_vl',
    svgId: 'm_front_quads_vl',
    d: 'M 82 234 C 75 262, 77 290, 86 310 L 94 304 L 93 238 Z M 158 234 C 165 262, 163 290, 154 310 L 146 304 L 147 238 Z',
  },
  // Quads: Vastus medialis (teardrop)
  {
    id: 'quads_vm',
    svgId: 'm_front_quads_vm',
    d: 'M 107 268 C 115 278, 115 298, 108 312 L 101 308 L 102 272 Z M 133 268 C 125 278, 125 298, 132 312 L 139 308 L 138 272 Z',
  },
  // Adductors
  {
    id: 'adductors',
    svgId: 'm_front_adductors',
    d: 'M 107 232 L 118 236 L 114 272 L 106 266 Z M 133 232 L 122 236 L 126 272 L 134 266 Z',
  },
  // Tibialis anterior
  {
    id: 'tibialis',
    svgId: 'm_front_tibialis',
    d: 'M 86 326 C 82 350, 84 374, 91 392 L 101 390 C 102 368, 102 346, 98 326 Z M 154 326 C 158 350, 156 374, 149 392 L 139 390 C 138 368, 138 346, 142 326 Z',
  },
];

const POSTERIOR_MUSCLES: MusclePathSpec[] = [
  // Upper traps
  {
    id: 'traps_upper',
    svgId: 'm_back_traps_upper',
    d: 'M 110 64 L 130 64 L 160 94 L 120 100 L 80 94 Z',
  },
  // Mid traps
  {
    id: 'traps_mid',
    svgId: 'm_back_traps_mid',
    d: 'M 95 100 L 145 100 L 138 122 L 102 122 Z',
  },
  // Lower traps
  {
    id: 'traps_lower',
    svgId: 'm_back_traps_lower',
    d: 'M 104 124 L 136 124 L 120 162 Z',
  },
  // Posterior deltoid
  {
    id: 'delt_post',
    svgId: 'm_back_delt_post',
    d: 'M 74 96 C 55 102, 48 117, 54 134 C 66 132, 76 122, 82 106 Z M 166 96 C 185 102, 192 117, 186 134 C 174 132, 164 122, 158 106 Z',
  },
  // Rhomboids
  {
    id: 'rhomboids',
    svgId: 'm_back_rhomboids',
    d: 'M 86 105 L 102 106 L 104 132 L 87 128 Z M 154 105 L 138 106 L 136 132 L 153 128 Z',
  },
  // Teres major/minor
  {
    id: 'teres',
    svgId: 'm_back_teres',
    d: 'M 74 124 L 89 124 L 87 142 L 72 138 Z M 166 124 L 151 124 L 153 142 L 168 138 Z',
  },
  // Lats
  {
    id: 'lats',
    svgId: 'm_back_lats',
    d: 'M 75 138 C 76 164, 86 184, 102 195 L 114 166 L 94 138 Z M 165 138 C 164 164, 154 184, 138 195 L 126 166 L 146 138 Z',
  },
  // Triceps long head (medial posterior arm)
  {
    id: 'triceps_long',
    svgId: 'm_back_triceps_long',
    d: 'M 63 136 C 58 152, 57 170, 62 183 L 69 178 C 72 162, 72 146, 69 136 Z M 177 136 C 182 152, 183 170, 178 183 L 171 178 C 168 162, 168 146, 171 136 Z',
  },
  // Triceps lateral head (outer posterior arm)
  {
    id: 'triceps_lat',
    svgId: 'm_back_triceps_lat',
    d: 'M 52 135 C 45 152, 46 170, 52 183 L 60 182 C 56 168, 57 152, 61 136 Z M 188 135 C 195 152, 194 170, 188 183 L 180 182 C 184 168, 183 152, 179 136 Z',
  },
  // Forearm extensors
  {
    id: 'forearm_ext',
    svgId: 'm_back_forearm_ext',
    d: 'M 47 187 C 39 205, 36 226, 37 244 L 49 243 C 54 224, 59 204, 60 187 Z M 193 187 C 201 205, 204 226, 203 244 L 191 243 C 186 224, 181 204, 180 187 Z',
  },
  // Spinal erectors
  {
    id: 'erectors',
    svgId: 'm_back_erectors',
    d: 'M 105 166 L 118 166 L 118 208 L 103 206 Z M 122 166 L 135 166 L 137 206 L 122 208 Z',
  },
  // Gluteus medius
  {
    id: 'glute_med',
    svgId: 'm_back_glute_med',
    d: 'M 84 206 C 88 202, 102 204, 114 210 L 104 220 L 82 218 Z M 156 206 C 152 202, 138 204, 126 210 L 136 220 L 158 218 Z',
  },
  // Gluteus maximus
  {
    id: 'glute_max',
    svgId: 'm_back_glute_max',
    d: 'M 82 220 C 78 238, 86 254, 108 256 L 118 248 L 118 216 Z M 158 220 C 162 238, 154 254, 132 256 L 122 248 L 122 216 Z',
  },
  // Hamstrings: Biceps femoris (outer)
  {
    id: 'hams_bf',
    svgId: 'm_back_hams_bf',
    d: 'M 83 256 C 78 278, 80 298, 88 314 L 99 312 L 99 258 Z M 157 256 C 162 278, 160 298, 152 314 L 141 312 L 141 258 Z',
  },
  // Hamstrings: Semitendinosus/Semimembranosus (inner)
  {
    id: 'hams_st',
    svgId: 'm_back_hams_st',
    d: 'M 101 258 L 115 256 C 115 278, 113 298, 108 313 L 100 313 Z M 139 258 L 125 256 C 125 278, 127 298, 132 313 L 140 313 Z',
  },
  // Calves: Gastrocnemius
  {
    id: 'calves_gastro',
    svgId: 'm_back_calves_gastro',
    d: 'M 86 326 C 80 342, 82 358, 91 368 L 103 366 C 107 352, 106 338, 101 326 Z M 154 326 C 160 342, 158 358, 149 368 L 137 366 C 133 352, 134 338, 139 326 Z',
  },
  // Calves: Soleus
  {
    id: 'calves_soleus',
    svgId: 'm_back_calves_soleus',
    d: 'M 89 368 L 102 368 L 100 395 L 91 395 Z M 151 368 L 138 368 L 140 395 L 149 395 Z',
  },
];

function renderBodySilhouette() {
  return (
    <g opacity="0.28" fill="#94A3B8" stroke="#CBD5E1" strokeWidth="1.2">
      {/* Head & neck */}
      <ellipse cx="120" cy="34" rx="18" ry="22" />
      <path d="M 108 54 L 132 54 L 135 76 L 105 76 Z" />
      {/* Torso base */}
      <path d="M 74 92 C 92 78, 148 78, 166 92 L 158 214 L 82 214 Z" />
      {/* Hands */}
      <ellipse cx="42" cy="254" rx="7" ry="11" />
      <ellipse cx="198" cy="254" rx="7" ry="11" />
      {/* Feet */}
      <ellipse cx="95" cy="404" rx="10" ry="7" />
      <ellipse cx="145" cy="404" rx="10" ry="7" />
    </g>
  );
}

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
        fillOpacity: 0.92,
        filter: 'url(#muscleGlowRed)',
      };
    }
    if (secondarySet.has(id)) {
      return {
        fill: SECONDARY_FILL,
        stroke: SECONDARY_STROKE,
        fillOpacity: 0.88,
        filter: 'url(#muscleGlowAmber)',
      };
    }
    return {
      fill: INACTIVE_FILL,
      stroke: INACTIVE_STROKE,
      fillOpacity: 0.34,
      filter: undefined,
    };
  };

  if (compactTorsoOnly) {
    return (
      <svg
        viewBox="35 55 170 165"
        className="h-full w-full drop-shadow-[0_6px_16px_rgba(34,211,238,0.28)]"
        aria-label="今日主项肌群解剖预览"
      >
        <defs>
          <filter id="muscleGlowRed" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#DC2626" floodOpacity="0.85" />
          </filter>
          <filter id="muscleGlowAmber" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#F59E0B" floodOpacity="0.75" />
          </filter>
        </defs>
        {renderBodySilhouette()}
        {ANTERIOR_MUSCLES.slice(0, 11).map((m) => {
          const st = getStyle(m.id);
          return (
            <path
              key={m.svgId}
              id={m.svgId}
              d={m.d}
              fill={st.fill}
              fillOpacity={st.fillOpacity}
              stroke={st.stroke}
              strokeWidth="1.2"
              filter={st.filter}
            />
          );
        })}
      </svg>
    );
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-2">
        {/* Anterior (Front) View */}
        <div className="flex flex-col items-center">
          <span className="mb-1 text-[11px] font-semibold tracking-[0.18em] text-slate-300/80">
            FRONT
          </span>
          <svg
            viewBox="0 0 240 420"
            className="h-56 w-full max-w-[155px] select-none"
            role="img"
            aria-label="前视图肌肉解剖高亮"
          >
            <defs>
              <filter id="muscleGlowRed" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#DC2626" floodOpacity="0.85" />
              </filter>
              <filter id="muscleGlowAmber" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="#F59E0B" floodOpacity="0.78" />
              </filter>
            </defs>
            {renderBodySilhouette()}
            {ANTERIOR_MUSCLES.map((m) => {
              const st = getStyle(m.id);
              const isSelected = selectedMuscle === m.id;
              return (
                <path
                  key={m.svgId}
                  id={m.svgId}
                  d={m.d}
                  fill={st.fill}
                  fillOpacity={st.fillOpacity}
                  stroke={isSelected ? '#FFFFFF' : st.stroke}
                  strokeWidth={isSelected ? 2.4 : 1.15}
                  filter={st.filter}
                  className="cursor-pointer transition-opacity duration-150 hover:opacity-100"
                  onClick={() => onSelectMuscle?.(m.id)}
                >
                  <title>{MUSCLE_METADATA[m.id].nameZh}</title>
                </path>
              );
            })}
          </svg>
        </div>

        {/* Posterior (Back) View */}
        <div className="flex flex-col items-center">
          <span className="mb-1 text-[11px] font-semibold tracking-[0.18em] text-slate-300/80">
            BACK
          </span>
          <svg
            viewBox="0 0 240 420"
            className="h-56 w-full max-w-[155px] select-none"
            role="img"
            aria-label="后视图肌肉解剖高亮"
          >
            {renderBodySilhouette()}
            {POSTERIOR_MUSCLES.map((m) => {
              const st = getStyle(m.id);
              const isSelected = selectedMuscle === m.id;
              return (
                <path
                  key={m.svgId}
                  id={m.svgId}
                  d={m.d}
                  fill={st.fill}
                  fillOpacity={st.fillOpacity}
                  stroke={isSelected ? '#FFFFFF' : st.stroke}
                  strokeWidth={isSelected ? 2.4 : 1.15}
                  filter={st.filter}
                  className="cursor-pointer transition-opacity duration-150 hover:opacity-100"
                  onClick={() => onSelectMuscle?.(m.id)}
                >
                  <title>{MUSCLE_METADATA[m.id].nameZh}</title>
                </path>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Legend capsule bar placed directly beneath SVG */}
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
            <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]/60 ring-1 ring-slate-300/50" />
            未激活
          </span>
        </div>
      )}
    </div>
  );
};
