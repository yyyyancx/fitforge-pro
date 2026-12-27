import {
  MUSCLE_METADATA,
  type ActivePlanExercise,
  type ActiveTrainingPlan,
  type DayType,
  type ExerciseDef,
  type ExercisePattern,
  type JointId,
  type MuscleId,
} from '../types/schema';

function ytSearch(channel: string, query: string, titleZh: string) {
  return {
    status: 'search_fallback' as const,
    url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${channel} ${query}`)}`,
    channelName: channel,
    titleZh,
  };
}

function biliSearch(channel: string, query: string, titleZh: string) {
  return {
    status: 'search_fallback' as const,
    url: `https://search.bilibili.com/all?keyword=${encodeURIComponent(`${channel} ${query}`)}`,
    channelName: channel,
    titleZh,
  };
}

const SVG_ID_TO_MUSCLE_ID: Record<string, MuscleId> = Object.entries(MUSCLE_METADATA).reduce(
  (acc, [muscleId, meta]) => {
    acc[meta.svgId] = muscleId as MuscleId;
    return acc;
  },
  {} as Record<string, MuscleId>
);

export function svgMuscleIdToMuscleId(raw: string): MuscleId | null {
  if (raw in MUSCLE_METADATA) return raw as MuscleId;
  return SVG_ID_TO_MUSCLE_ID[raw] ?? null;
}

/**
 * FitForge Pro 训练计划重置包（增肌增力最终锁定版：练四休一 · 背/胸/腿/肩臂/休）
 */
export const LOCKED_4ON_1OFF_PLAN: ActiveTrainingPlan = {
  schemaVersion: 4,
  payloadType: 'active_training_plan_reset',
  preserveUserHistory: true,
  programName: '增肌增力最终锁定版：练四休一（背/胸/腿/肩臂/休）',
  cycleMode: '4on_1off',
  cycleLengthDays: 5,
  updatedAt: '2026-12-27T15:12:00+08:00',
  globalRules: {
    missedDayRule:
      'shift_forward_never_double_up: 若因故漏练某日，将整个练四休一周期顺延一天，严禁连续补练或合并两日主项。',
    plateauTrigger:
      'consecutive_2_cycles_no_gain: 连续 2 个 5 天微周期主项顶组次数与负荷均无增长时，触发微减载 -10%（经步进取整）或切换同功能变式动作。',
    microLoadUpperKg: [1.25, 2.5],
    microLoadLowerKg: [2.5, 5.0],
    recoveryConflictPolicy: {
      forbidHeavyBenchAndOHPSameDay: true,
      capDay4OverheadTricepsSets: 5,
      note: 'Day 2 胸日严禁加入大重量过顶推举；Day 4 肩臂日三头直接容量封顶 5 组 @ RIR 1-2，确保下次 Day 2 胸日肘肩充分恢复。',
    },
    directAndIndirectVolumeTargets: {
      back_lats_upper: { directSetsPerCycle: '6-8', indirectSetsPerCycle: '0-2', mevMavMrv7d: '12/16-20/25' },
      chest: { directSetsPerCycle: '9-11', indirectSetsPerCycle: '0', mevMavMrv7d: '10/14-18/22' },
      quads: { directSetsPerCycle: '7', indirectSetsPerCycle: '0', mevMavMrv7d: '10/14-18/22' },
      hamstrings_glutes: { directSetsPerCycle: '11', indirectSetsPerCycle: '0', mevMavMrv7d: '8/12-16/20' },
      delts_front_lateral_rear: { directSetsPerCycle: '9-12', indirectSetsPerCycle: '4-6', mevMavMrv7d: '10/14-20/26' },
      biceps: { directSetsPerCycle: '4', indirectSetsPerCycle: '4-6', mevMavMrv7d: '8/12-16/20' },
      triceps: { directSetsPerCycle: '5', indirectSetsPerCycle: '5-6', mevMavMrv7d: '8/12-16/20' },
      calves: { directSetsPerCycle: '6-8', indirectSetsPerCycle: '0', mevMavMrv7d: '8/12-16/20' },
      abs: { directSetsPerCycle: '3-4', indirectSetsPerCycle: '0', mevMavMrv7d: '8/12-16/20' },
    },
  },
  days: [
    {
      dayIndex: 1,
      code: 'back',
      label: '背',
      title: 'Day 1 背（Back + 站姿提踵 + 核心）',
      isRestDay: false,
      exercises: [
        {
          id: 'chest_supported_row_lat',
          name: '胸托划船（肘贴体侧·背阔主导）',
          primaryMuscle: 'm_back_lats',
          secondaryMuscles: ['m_back_teres', 'm_front_biceps', 'm_back_rhomboids'],
          sets: 3,
          setStructure: '1 top set (6-8) + 2 back-off (-10%, 8-10)',
          repRange: '6-10',
          rirTarget: '1-1.5',
          restSeconds: 150,
          progressionType: 'top_backoff',
          warmupProtocol: 'empty×10 → 50%×5 → 75%×3 → 90%×1 → rest 120s',
          executionCue:
            '胸紧贴靠垫消除下背代偿；双肘贴紧肋侧向髋部后下方拉动，底部肩胛骨充分前引拉长背阔。',
          stretchPauseSec: 1,
          substitutions: ['chest_supported_row_upper', 'single_arm_lat_pulldown', 'seated_cable_row'],
        },
        {
          id: 'chest_supported_row_upper',
          name: '胸托划船（肘外展 45–60°·上背主导）',
          primaryMuscle: 'm_back_rhomboids',
          secondaryMuscles: ['m_back_traps_mid', 'm_back_delt_post', 'm_back_lats'],
          sets: 3,
          repRange: '8-12',
          rirTarget: '1-2',
          restSeconds: 120,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '肘外展 45°–60° 后拉夹紧肩胛中束与菱形肌，顶峰停顿 1 秒，离心受控放至充分拉伸。',
          stretchPauseSec: 1,
          substitutions: ['t_bar_row', 'seal_row', 'seated_cable_row_wide'],
        },
        {
          id: 'lat_pulldown_or_weighted_pullup',
          name: '负重引体向上 / 对握高位下拉',
          primaryMuscle: 'm_back_lats',
          secondaryMuscles: ['m_back_teres', 'm_front_biceps', 'm_front_forearm_flex'],
          sets: 3,
          repRange: '6-10',
          rirTarget: '1-2',
          restSeconds: 150,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: 'empty×10 → 50%×5 → 75%×3 → 90%×1 → rest 120s',
          executionCue:
            '底端完全悬垂并主动沉肩，肘向腰间下拉带动锁骨靠近握柄；禁止摆腿或过度后仰借力。',
          stretchPauseSec: 1,
          substitutions: ['single_arm_lat_pulldown', 'assisted_pullup', 'straight_arm_pulldown'],
        },
        {
          id: 'rear_delt_fly_d1',
          name: '反向蝴蝶机飞鸟（后束）',
          primaryMuscle: 'm_back_delt_post',
          secondaryMuscles: ['m_back_rhomboids', 'm_back_traps_mid'],
          sets: 3,
          repRange: '12-18',
          rirTarget: '0-1',
          restSeconds: 60,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '胸口贴垫，双肘画大圆弧向远侧水平外展，保持肩胛骨微前引避免夹背变斜方主导。',
          stretchPauseSec: 1,
          substitutions: ['cable_face_pull', 'rear_delt_db_fly', 'band_pull_apart'],
        },
        {
          id: 'standing_calf_raise',
          name: '站姿提踵（伸膝腓肠肌主导）',
          primaryMuscle: 'm_back_calves_gastro',
          secondaryMuscles: ['m_back_calves_soleus'],
          sets: 4,
          repRange: '10-15',
          rirTarget: '0-1',
          restSeconds: 60,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '前脚掌踩稳踏板微锁膝；底部充分下沉并严格停顿 2 秒消除跟腱弹性反射。',
          stretchPauseSec: 2,
          substitutions: ['leg_press_calf_raise', 'seated_calf_raise'],
        },
        {
          id: 'cable_crunch',
          name: '跪姿绳索卷腹（零握力消耗核心）',
          primaryMuscle: 'm_front_abs_upper',
          secondaryMuscles: ['m_front_abs_lower', 'm_front_obliques'],
          sets: 3,
          repRange: '12-18',
          rirTarget: '1',
          restSeconds: 60,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '髋角锁死 90° 大腿垂直地面，吐气将肋骨卷向耻骨；双手死贴太阳穴不下拉，零握力损耗。',
          stretchPauseSec: 1,
          substitutions: ['ab_wheel_rollout', 'machine_crunch'],
        },
      ],
    },
    {
      dayIndex: 2,
      code: 'chest',
      label: '胸',
      title: 'Day 2 胸（Chest + 侧束，严禁大重量肩推）',
      isRestDay: false,
      exercises: [
        {
          id: 'incline_press_paused',
          name: '上斜杠铃/哑铃卧推（贴胸 1 秒停顿）',
          primaryMuscle: 'm_front_chest_upper',
          secondaryMuscles: ['m_front_delt_ant', 'm_back_triceps_lat'],
          sets: 3,
          setStructure: '1 top set (5-8) + 2 back-off (-10%, 8-10)',
          repRange: '5-10',
          rirTarget: '1-1.5',
          restSeconds: 180,
          progressionType: 'top_backoff',
          warmupProtocol: 'empty×10 → 50%×5 → 75%×3 → 90%×1 → rest 120s',
          executionCue:
            '凳角 30°，肩胛后收下沉五点支撑；受控下放轻触上胸并严格停顿 1 秒消除弹震，再垂直微弧推起。',
          stretchPauseSec: 1,
          substitutions: ['machine_incline_press', 'incline_smith_press'],
        },
        {
          id: 'flat_db_or_machine_press',
          name: '平板哑铃/器械卧推',
          primaryMuscle: 'm_front_chest_mid',
          secondaryMuscles: ['m_front_delt_ant', 'm_back_triceps_lat'],
          sets: 3,
          repRange: '8-12',
          rirTarget: '1-2',
          restSeconds: 120,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '肘角约 45°–60° 下放至胸肌充分拉伸，推起向内上方聚拢但不锁死磕碰；严禁同日追加大重量 OHP。',
          stretchPauseSec: 1,
          substitutions: ['barbell_bench_press', 'weighted_dips'],
        },
        {
          id: 'chest_fly_pec_deck',
          name: '蝴蝶机夹胸 / 绳索夹胸',
          primaryMuscle: 'm_front_chest_mid',
          secondaryMuscles: ['m_front_chest_upper', 'm_front_delt_ant'],
          sets: 3,
          repRange: '12-15',
          rirTarget: '0-1',
          restSeconds: 75,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '固定微屈肘角，慢速打开至胸大肌清晰拉伸并停留 1 秒；向内抱树合拢顶峰挤压。',
          stretchPauseSec: 1,
          substitutions: ['cable_low_to_high_fly', 'incline_db_fly'],
        },
        {
          id: 'cable_lateral_raise_d2',
          name: '绳索侧平举（中束）',
          primaryMuscle: 'm_front_delt_lat',
          secondaryMuscles: ['m_back_traps_upper'],
          sets: 4,
          repRange: '12-20',
          rirTarget: '0-1',
          restSeconds: 60,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '滑轮调至腕高，沿肩胛骨平面向远侧延伸至与肩平齐；离心跨过身体中线拉长中束。',
          stretchPauseSec: 1,
          substitutions: ['db_lateral_raise', 'machine_lateral_raise'],
        },
      ],
    },
    {
      dayIndex: 3,
      code: 'legs',
      label: '腿',
      title: 'Day 3 腿（Legs）',
      isRestDay: false,
      exercises: [
        {
          id: 'hack_or_highbar_squat',
          name: '哈克深蹲 / 高杠深蹲',
          primaryMuscle: 'm_front_quads_vl',
          secondaryMuscles: [
            'm_front_quads_vm',
            'm_front_quads_rf',
            'm_back_glute_max',
            'm_front_adductors',
          ],
          sets: 3,
          setStructure: '1 top set (5-7 @ RIR 1-1.5) + 2 back-off (-10%, 7-9 @ RIR 1-2)',
          repRange: '5-9',
          rirTarget: '1-1.5',
          restSeconds: 180,
          progressionType: 'top_backoff',
          warmupProtocol: 'empty×10 → 50%×5 → 75%×3 → 90%×1 → rest 120s',
          executionCue:
            '360° 腹式憋气锁核心，膝盖对准脚尖充分下蹲过水平；顶组全力推至 5–7 次 @ RIR 1–1.5 后减重 10% 做 2 组 back-off。',
          stretchPauseSec: 1,
          substitutions: ['leg_press_45', 'bulgarian_split_squat'],
        },
        {
          id: 'romanian_deadlift',
          name: '罗马尼亚硬拉 RDL（拉伸主导）',
          primaryMuscle: 'm_back_hams_bf',
          secondaryMuscles: ['m_back_hams_st', 'm_back_glute_max', 'm_back_erectors'],
          sets: 3,
          repRange: '8-12',
          rirTarget: '1-2',
          restSeconds: 150,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: 'empty×10 → 50%×5 → 75%×3 → 90%×1 → rest 120s',
          executionCue:
            '锁膝微屈 15°，髋部水平向后推使杠铃紧贴大腿小腿下滑至腘绳肌极限紧绷，中立脊柱夹臀站起。',
          stretchPauseSec: 1,
          substitutions: ['db_rdl', 'back_extension_45'],
        },
        {
          id: 'hip_thrust_machine',
          name: '器械臀推（Hip Thrust）',
          primaryMuscle: 'm_back_glute_max',
          secondaryMuscles: ['m_back_glute_med', 'm_back_hams_bf'],
          sets: 4,
          repRange: '8-12',
          rirTarget: '1-2',
          restSeconds: 120,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '上背贴稳靠垫，下巴微收肋骨下沉；顶峰髋完全伸展夹臀停 1 秒，严禁下背反弓。',
          stretchPauseSec: 1,
          substitutions: ['barbell_hip_thrust', 'cable_pull_through'],
        },
        {
          id: 'seated_leg_curl',
          name: '坐姿腿弯举（优于俯卧，髋屈高拉伸）',
          primaryMuscle: 'm_back_hams_bf',
          secondaryMuscles: ['m_back_hams_st', 'm_back_calves_gastro'],
          sets: 4,
          repRange: '10-15',
          rirTarget: '0-1',
          restSeconds: 90,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '膝对齐转轴并压紧大腿滚垫；屈膝勾脚停 1 秒，3 秒离心放回充分拉长腘绳肌。',
          stretchPauseSec: 1,
          substitutions: ['lying_leg_curl', 'nordic_hamstring_curl'],
        },
        {
          id: 'leg_extension',
          name: '坐姿腿屈伸（股直肌强化）',
          primaryMuscle: 'm_front_quads_rf',
          secondaryMuscles: ['m_front_quads_vl', 'm_front_quads_vm'],
          sets: 4,
          repRange: '10-15',
          rirTarget: '0-1',
          restSeconds: 75,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '坐垫靠后打开髋角充分拉伸股直肌，全力伸膝顶峰收缩 1 秒，受控慢放至底端停顿。',
          stretchPauseSec: 1,
          substitutions: ['sissy_squat', 'hack_squat'],
        },
      ],
    },
    {
      dayIndex: 4,
      code: 'shoulders_arms',
      label: '肩臂',
      title: 'Day 4 肩臂（Shoulders & Arms + 坐姿提踵）',
      isRestDay: false,
      exercises: [
        {
          id: 'seated_shoulder_press_fresh',
          name: '坐姿器械/哑铃推举（首位新鲜状态）',
          primaryMuscle: 'm_front_delt_ant',
          secondaryMuscles: ['m_front_delt_lat', 'm_back_triceps_long', 'm_back_traps_upper'],
          sets: 3,
          setStructure: '1 top set (6-8) + 2 back-off (-10%, 8-10)',
          repRange: '6-10',
          rirTarget: '1-1.5',
          restSeconds: 150,
          progressionType: 'top_backoff',
          warmupProtocol: 'empty×10 → 50%×5 → 75%×3 → 90%×1 → rest 120s',
          executionCue:
            '排在本训练日首位避开卧推预疲劳；沿肩胛骨平面下放至耳垂平齐，收肋锁核心垂直推起。',
          stretchPauseSec: 1,
          substitutions: ['landmine_press', 'smith_shoulder_press'],
        },
        {
          id: 'cable_lateral_raise_d4',
          name: '绳索/哑铃侧平举（中束）',
          primaryMuscle: 'm_front_delt_lat',
          secondaryMuscles: ['m_back_traps_upper'],
          sets: 4,
          repRange: '12-20',
          rirTarget: '0-1',
          restSeconds: 60,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue: '手腕向远侧甩开至肩平，拒绝斜方肌耸肩代偿；底部跨中线保持张力。',
          stretchPauseSec: 1,
          substitutions: ['machine_lateral_raise', 'upright_cable_row'],
        },
        {
          id: 'rear_delt_cable_fly_d4',
          name: '绳索反向飞鸟（后束）',
          primaryMuscle: 'm_back_delt_post',
          secondaryMuscles: ['m_back_rhomboids', 'm_back_traps_mid'],
          sets: 3,
          repRange: '12-20',
          rirTarget: '0-1',
          restSeconds: 60,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue: '交叉握绳与肩同高，微屈肘沿水平面外展后拉，顶峰停留 1 秒控离心。',
          stretchPauseSec: 1,
          substitutions: ['reverse_pec_deck', 'cable_face_pull'],
        },
        {
          id: 'bayesian_cable_curl',
          name: '贝叶斯绳索弯举（背向龙门架·二头直量）',
          primaryMuscle: 'm_front_biceps',
          secondaryMuscles: ['m_front_brachialis', 'm_front_forearm_flex'],
          sets: 4,
          repRange: '10-15',
          rirTarget: '0-1',
          restSeconds: 75,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '背对低滑轮迈出一步，保持大臂在躯干后方拉伸肱二头长头；锁肘旋后弯举，离心完全伸直。',
          stretchPauseSec: 1,
          substitutions: ['incline_db_curl', 'ez_bar_curl'],
        },
        {
          id: 'overhead_cable_tricep_ext',
          name: '绳索过顶臂屈伸（封顶 5 组 @ RIR 1–2）',
          primaryMuscle: 'm_back_triceps_long',
          secondaryMuscles: ['m_back_triceps_lat'],
          sets: 5,
          repRange: '10-15',
          rirTarget: '1-2',
          restSeconds: 75,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue:
            '严格封顶总计 5 组且留 1–2 次余力（严禁力竭崩肘），确保下一个 Day 2 胸日卧推充分恢复。',
          stretchPauseSec: 1,
          substitutions: ['triceps_rope_pushdown', 'ez_bar_skullcrusher'],
        },
        {
          id: 'seated_calf_raise',
          name: '坐姿提踵（屈膝比目鱼肌主导）',
          primaryMuscle: 'm_back_calves_soleus',
          secondaryMuscles: ['m_back_calves_gastro'],
          sets: 4,
          repRange: '12-20',
          rirTarget: '0-1',
          restSeconds: 60,
          progressionType: 'hypertrophy_stretch',
          warmupProtocol: '50%×10 → 75%×5 → rest 60s',
          executionCue: '屈膝 90° 锁定比目鱼肌，底部充分下沉严格停顿 2 秒后再缓慢蹬起。',
          stretchPauseSec: 2,
          substitutions: ['standing_calf_raise', 'leg_press_calf_raise'],
        },
      ],
    },
    {
      dayIndex: 5,
      code: 'rest',
      label: '休',
      title: 'Day 5 休（主动恢复与营养补库）',
      isRestDay: true,
      exercises: [],
      recoveryTargets: {
        steps: '8000-10000',
        sleepHours: '7.5-8.0',
        caloriesKcal: 1960,
        proteinG: '143-149',
      },
    },
  ],
};

interface ExerciseMetaPreset {
  nameEn: string;
  pattern: ExercisePattern;
  stepKg: number;
  defaultWeightKg: number;
  stressJoints: JointId[];
  ytQuery: string;
  biliQuery: string;
  isMainCompound?: boolean;
}

const EXERCISE_META_MAP: Record<string, ExerciseMetaPreset> = {
  chest_supported_row_lat: {
    nameEn: 'Chest-Supported Row (Lat Bias)',
    pattern: 'row',
    stepKg: 2.5,
    defaultWeightKg: 55,
    stressJoints: ['elbow', 'wrist'],
    ytQuery: 'chest supported row lat bias form',
    biliQuery: '胸托划船 背阔',
    isMainCompound: true,
  },
  chest_supported_row_upper: {
    nameEn: 'Chest-Supported Row (Upper Back 45-60°)',
    pattern: 'row',
    stepKg: 2.5,
    defaultWeightKg: 45,
    stressJoints: ['shoulder', 'elbow'],
    ytQuery: 'chest supported row upper back rhomboids',
    biliQuery: '胸托划船 上背 菱形肌',
  },
  lat_pulldown_or_weighted_pullup: {
    nameEn: 'Weighted Pull-Up / Neutral-Grip Lat Pulldown',
    pattern: 'pulldown',
    stepKg: 2.5,
    defaultWeightKg: 60,
    stressJoints: ['shoulder', 'elbow'],
    ytQuery: 'neutral grip lat pulldown weighted pullup form',
    biliQuery: '对握高位下拉 负重引体',
    isMainCompound: true,
  },
  rear_delt_fly_d1: {
    nameEn: 'Reverse Pec Deck Rear Delt Fly',
    pattern: 'face_pull',
    stepKg: 2.5,
    defaultWeightKg: 35,
    stressJoints: ['shoulder'],
    ytQuery: 'reverse pec deck rear delt fly form',
    biliQuery: '反向蝴蝶机 后束',
  },
  standing_calf_raise: {
    nameEn: 'Standing Calf Raise (2s Pause)',
    pattern: 'calf_raise',
    stepKg: 5,
    defaultWeightKg: 60,
    stressJoints: ['ankle'],
    ytQuery: 'standing calf raise stretch pause hypertrophy',
    biliQuery: '站姿提踵 停顿',
  },
  cable_crunch: {
    nameEn: 'Kneeling Cable Crunch',
    pattern: 'crunch',
    stepKg: 2.5,
    defaultWeightKg: 35,
    stressJoints: ['lower_back'],
    ytQuery: 'kneeling cable crunch abs form',
    biliQuery: '跪姿绳索卷腹',
  },
  incline_press_paused: {
    nameEn: 'Incline Barbell / Dumbbell Press (1s Pause)',
    pattern: 'incline_press',
    stepKg: 2.5,
    defaultWeightKg: 65,
    stressJoints: ['shoulder', 'wrist', 'elbow'],
    ytQuery: 'incline barbell bench press 30 degree form',
    biliQuery: '上斜卧推 停顿',
    isMainCompound: true,
  },
  flat_db_or_machine_press: {
    nameEn: 'Flat Dumbbell / Machine Chest Press',
    pattern: 'bench_press',
    stepKg: 2.5,
    defaultWeightKg: 60,
    stressJoints: ['shoulder', 'elbow'],
    ytQuery: 'flat dumbbell machine chest press hypertrophy',
    biliQuery: '平板哑铃卧推 器械推胸',
  },
  chest_fly_pec_deck: {
    nameEn: 'Pec Deck / Cable Chest Fly',
    pattern: 'chest_fly',
    stepKg: 2.5,
    defaultWeightKg: 45,
    stressJoints: ['shoulder'],
    ytQuery: 'pec deck cable chest fly stretch form',
    biliQuery: '蝴蝶机夹胸 绳索夹胸',
  },
  cable_lateral_raise_d2: {
    nameEn: 'Cable Lateral Raise (Wrist Height)',
    pattern: 'lateral_raise',
    stepKg: 1.25,
    defaultWeightKg: 7.5,
    stressJoints: ['shoulder'],
    ytQuery: 'cable lateral raise wrist height form',
    biliQuery: '绳索侧平举 中束',
  },
  hack_or_highbar_squat: {
    nameEn: 'Hack Squat / High-Bar Back Squat',
    pattern: 'squat',
    stepKg: 2.5,
    defaultWeightKg: 100,
    stressJoints: ['knee', 'lower_back', 'hip'],
    ytQuery: 'hack squat high bar squat hypertrophy form',
    biliQuery: '哈克深蹲 高杠深蹲',
    isMainCompound: true,
  },
  romanian_deadlift: {
    nameEn: 'Romanian Deadlift (RDL)',
    pattern: 'rdl',
    stepKg: 2.5,
    defaultWeightKg: 90,
    stressJoints: ['lower_back', 'hip'],
    ytQuery: 'romanian deadlift rdl hamstring stretch form',
    biliQuery: '罗马尼亚硬拉 RDL',
    isMainCompound: true,
  },
  hip_thrust_machine: {
    nameEn: 'Machine Hip Thrust',
    pattern: 'hip_thrust',
    stepKg: 5,
    defaultWeightKg: 100,
    stressJoints: ['hip'],
    ytQuery: 'machine hip thrust glute hypertrophy form',
    biliQuery: '器械臀推 臀大肌',
  },
  seated_leg_curl: {
    nameEn: 'Seated Leg Curl',
    pattern: 'leg_curl',
    stepKg: 2.5,
    defaultWeightKg: 45,
    stressJoints: ['knee'],
    ytQuery: 'seated leg curl vs lying leg curl hypertrophy',
    biliQuery: '坐姿腿弯举 腘绳肌',
  },
  leg_extension: {
    nameEn: 'Seated Leg Extension (Rectus Femoris)',
    pattern: 'leg_extension',
    stepKg: 2.5,
    defaultWeightKg: 50,
    stressJoints: ['knee'],
    ytQuery: 'seated leg extension rectus femoris form',
    biliQuery: '坐姿腿屈伸 股直肌',
  },
  seated_shoulder_press_fresh: {
    nameEn: 'Seated Machine / Dumbbell Shoulder Press',
    pattern: 'overhead_press',
    stepKg: 2.5,
    defaultWeightKg: 50,
    stressJoints: ['shoulder', 'elbow'],
    ytQuery: 'seated shoulder press scapular plane form',
    biliQuery: '坐姿器械推举 哑铃推肩',
    isMainCompound: true,
  },
  cable_lateral_raise_d4: {
    nameEn: 'Cable / Dumbbell Lateral Raise',
    pattern: 'lateral_raise',
    stepKg: 1.25,
    defaultWeightKg: 7.5,
    stressJoints: ['shoulder'],
    ytQuery: 'cable lateral raise medial delt form',
    biliQuery: '绳索侧平举 哑铃侧平举',
  },
  rear_delt_cable_fly_d4: {
    nameEn: 'Cross-Cable Rear Delt Fly',
    pattern: 'face_pull',
    stepKg: 1.25,
    defaultWeightKg: 7.5,
    stressJoints: ['shoulder'],
    ytQuery: 'reverse cable crossover rear delt fly form',
    biliQuery: '绳索反向飞鸟 后束',
  },
  bayesian_cable_curl: {
    nameEn: 'Bayesian Cable Curl',
    pattern: 'curl',
    stepKg: 1.25,
    defaultWeightKg: 12.5,
    stressJoints: ['elbow', 'wrist'],
    ytQuery: 'bayesian cable curl long head bicep form',
    biliQuery: '贝叶斯绳索弯举 二头长头',
  },
  overhead_cable_tricep_ext: {
    nameEn: 'Overhead Cable Tricep Extension',
    pattern: 'triceps_ext',
    stepKg: 1.25,
    defaultWeightKg: 20,
    stressJoints: ['elbow'],
    ytQuery: 'overhead cable tricep extension long head form',
    biliQuery: '绳索过顶臂屈伸 三头长头',
  },
  seated_calf_raise: {
    nameEn: 'Seated Calf Raise (2s Pause)',
    pattern: 'calf_raise',
    stepKg: 2.5,
    defaultWeightKg: 40,
    stressJoints: ['ankle'],
    ytQuery: 'seated calf raise soleus stretch pause',
    biliQuery: '坐姿提踵 比目鱼肌',
  },
};

function parseRepRange(repRange: string): [number, number] {
  const parts = repRange.split(/[-–~]/).map((n) => parseInt(n.trim(), 10));
  if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return [parts[0], parts[1]];
  }
  const single = parseInt(repRange, 10);
  if (Number.isFinite(single)) return [single, single];
  return [8, 12];
}

function parseTargetRir(rirTarget: string): number {
  const parts = rirTarget.split(/[-–~]/).map((n) => parseFloat(n.trim()));
  const valid = parts.filter((n) => Number.isFinite(n));
  if (valid.length === 0) return 1.5;
  if (valid.length === 1) return valid[0];
  return Number(((valid[0] + valid[1]) / 2).toFixed(1));
}

function planExerciseToExerciseDef(
  item: ActivePlanExercise,
  dayCode: DayType,
  preservedCustomVideoUrl?: string
): ExerciseDef {
  const preset = EXERCISE_META_MAP[item.id];
  const [repMin, repMax] = parseRepRange(item.repRange);
  const primary = svgMuscleIdToMuscleId(item.primaryMuscle) ?? 'chest_mid';
  const secondary = item.secondaryMuscles
    .map((m) => svgMuscleIdToMuscleId(m))
    .filter((m): m is MuscleId => m !== null && m !== primary);

  const cueParts = item.executionCue
    .split(/[；。]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const cues: [string, string, string] = [
    cueParts[0] ?? item.executionCue,
    cueParts[1] ?? `热身协议：${item.warmupProtocol}`,
    cueParts[2] ?? `拉伸位停顿 ${item.stretchPauseSec} 秒，目标 RIR ${item.rirTarget}`,
  ];

  return {
    id: item.id,
    nameZh: item.name,
    nameEn: preset?.nameEn ?? item.id.replace(/_/g, ' '),
    dayType: dayCode,
    pattern: preset?.pattern ?? 'row',
    isMainCompound: preset?.isMainCompound ?? item.progressionType === 'top_backoff',
    primaryMuscles: [primary],
    secondaryMuscles: secondary,
    repMin,
    repMax,
    baseSets: item.sets,
    maxSets: item.id === 'overhead_cable_tricep_ext' ? 5 : Math.max(item.sets, item.sets + 1),
    restSeconds: item.restSeconds,
    tempo: `3-${item.stretchPauseSec}-1-0`,
    targetRir: parseTargetRir(item.rirTarget),
    rirTarget: item.rirTarget,
    stepKg: preset?.stepKg ?? 2.5,
    defaultWeightKg: preset?.defaultWeightKg ?? 40,
    progressionType: item.progressionType,
    setStructure: item.setStructure,
    warmupProtocol: item.warmupProtocol,
    stretchPauseSec: item.stretchPauseSec,
    stressJoints: preset?.stressJoints ?? ['shoulder'],
    allowLengthenedPartials: item.progressionType === 'hypertrophy_stretch',
    cues,
    compensations: [
      {
        error: '底端弹震借力或动作变形',
        fix: `底端严格停顿 ${item.stretchPauseSec} 秒消除弹震，保持目标 RIR ${item.rirTarget}`,
      },
    ],
    substitutions: item.substitutions,
    tutorial: ytSearch('Jeff Nippard', preset?.ytQuery ?? item.name, `Jeff Nippard · ${item.name}`),
    secondaryTutorial: biliSearch('凯圣王', preset?.biliQuery ?? item.name, `B站检索 · ${item.name}`),
    ...(preservedCustomVideoUrl ? { customVideoUrl: preservedCustomVideoUrl } : {}),
  };
}

/**
 * 将 ActiveTrainingPlan 中的动作转换为完整 ExerciseDef[]，同时 100% 保留用户已绑定的 customVideoUrl
 */
export function buildExercisesFromPlan(
  plan: ActiveTrainingPlan,
  existingExercises: ExerciseDef[] = []
): ExerciseDef[] {
  const customUrlMap = new Map<string, string>();
  for (const ex of existingExercises) {
    if (ex.customVideoUrl) {
      customUrlMap.set(ex.id, ex.customVideoUrl);
    }
  }

  const result: ExerciseDef[] = [];
  for (const day of plan.days) {
    if (day.isRestDay || day.code === 'rest') continue;
    for (const ex of day.exercises) {
      result.push(planExerciseToExerciseDef(ex, day.code, customUrlMap.get(ex.id)));
    }
  }
  return result;
}

export const LOCKED_PLAN_EXERCISES: ExerciseDef[] = buildExercisesFromPlan(LOCKED_4ON_1OFF_PLAN);
