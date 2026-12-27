export type AnteriorMuscleId =
  | 'chest_upper'
  | 'chest_mid'
  | 'delt_ant'
  | 'delt_lat'
  | 'biceps'
  | 'brachialis'
  | 'forearm_flex'
  | 'serratus'
  | 'abs_upper'
  | 'abs_lower'
  | 'obliques'
  | 'hip_flexors'
  | 'quads_rf'
  | 'quads_vl'
  | 'quads_vm'
  | 'adductors'
  | 'tibialis';

export type PosteriorMuscleId =
  | 'traps_upper'
  | 'traps_mid'
  | 'traps_lower'
  | 'delt_post'
  | 'rhomboids'
  | 'lats'
  | 'teres'
  | 'triceps_long'
  | 'triceps_lat'
  | 'forearm_ext'
  | 'erectors'
  | 'glute_max'
  | 'glute_med'
  | 'hams_bf'
  | 'hams_st'
  | 'calves_gastro'
  | 'calves_soleus';

export type MuscleId = AnteriorMuscleId | PosteriorMuscleId;

export type MuscleGroupKey =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'quads'
  | 'hamstrings'
  | 'arms'
  | 'core_calves';

export type JointId =
  | 'shoulder'
  | 'elbow'
  | 'wrist'
  | 'lower_back'
  | 'hip'
  | 'knee'
  | 'ankle'
  | 'neck';

export type DayType =
  | 'back'
  | 'chest'
  | 'legs'
  | 'shoulders_arms'
  | 'push'
  | 'pull'
  | 'upper';

export type ProgressionType = 'top_backoff' | 'hypertrophy_stretch';

export type ReadinessStatus = 'REST_SHIFT' | 'RED' | 'YELLOW' | 'GREEN';

export type NutritionTrackMode = 'quick_warm' | 'fresh_cook';

export type MealSlotId = 'breakfast' | 'lunch' | 'preworkout' | 'dinner';

export interface UserProfile {
  weightKg: number;
  cycleMode: '4on_1off';
  cycleLengthDays: 30;
  proteinTargetG: [number, number];
  trainKcalTarget: [number, number];
  restKcalTarget: number;
  dormMode: true;
  bannedFoods: string[];
  ownedSupplements: string[];
  defaultNutritionMode: NutritionTrackMode;
}

export interface VideoTutorial {
  status: 'verified_direct' | 'search_fallback';
  url: string;
  channelName: string;
  titleZh?: string;
  verifiedAt?: string;
}

export type ExercisePattern =
  | 'bench_press'
  | 'incline_press'
  | 'overhead_press'
  | 'chest_fly'
  | 'lateral_raise'
  | 'triceps_ext'
  | 'pullup'
  | 'row'
  | 'pulldown'
  | 'face_pull'
  | 'curl'
  | 'squat'
  | 'rdl'
  | 'leg_press'
  | 'leg_curl'
  | 'hip_thrust'
  | 'leg_extension'
  | 'calf_raise'
  | 'crunch';

export interface ExerciseDef {
  id: string;
  nameZh: string;
  nameEn: string;
  dayType: DayType;
  pattern: ExercisePattern;
  isMainCompound?: boolean;
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  repMin: number;
  repMax: number;
  baseSets: number;
  maxSets: number;
  restSeconds: number;
  tempo: string;
  targetRir: number;
  rirTarget?: string;
  stepKg: number;
  defaultWeightKg: number;
  isBodyweightWeighted?: boolean;
  progressionType?: ProgressionType;
  setStructure?: string;
  warmupProtocol?: string;
  stretchPauseSec?: number;
  stressJoints: JointId[];
  allowLengthenedPartials: boolean;
  cues: [string, string, string];
  compensations: { error: string; fix: string }[];
  substitutions: string[];
  tutorial: VideoTutorial;
  secondaryTutorial?: VideoTutorial;
  customVideoUrl?: string;
}

export interface SetEntry {
  setNumber: number;
  type: 'warmup' | 'working';
  weightKg: number;
  addedLoadKg?: number;
  reps: number;
  rir: number;
  completed: boolean;
  completedAt?: string;
}

export interface ExerciseLog {
  exerciseId: string;
  substitutedFromId?: string;
  sets: SetEntry[];
  notes?: string;
}

export interface ReadinessInput {
  sleepHours: number;
  soreness: number; // 1~5
  stress: number; // 1~5
  painJoints: JointId[];
  consecutiveTrainDays: number;
}

export interface ReadinessResult {
  status: ReadinessStatus;
  score: number;
  labelZh: string;
  summaryZh: string;
  setsAdjustment: number;
  rirAdjustment: number;
  painJoints: JointId[];
  recommendedSwaps: Record<string, string | null>;
}

export interface ActiveSession {
  sessionId: string;
  dayType: DayType;
  startedAt: string;
  readiness: ReadinessResult;
  exerciseLogs: ExerciseLog[];
  restEndTimestamp: number | null;
  activeExerciseIndex?: number;
  currentWeek?: number;
  cycleDay?: number;
}

export interface WorkoutLog {
  sessionId: string;
  date: string; // YYYY-MM-DD
  dayType: DayType;
  startedAt: string;
  completedAt: string;
  readinessStatus: ReadinessStatus;
  soreness?: number;
  painJoints?: JointId[];
  exerciseLogs: ExerciseLog[];
  totalVolumeKg: number;
  prCount: number;
}

export interface CustomFoodItem {
  id: string;
  mealIdx: number;
  name: string;
  proteinG: number;
  kcal: number;
  checked: boolean;
}

export interface NutritionDayLog {
  date: string; // YYYY-MM-DD
  isTrainingDay: boolean;
  dayMode?: NutritionTrackMode;
  mealModes?: Partial<Record<MealSlotId, NutritionTrackMode>>;
  proteinG: number;
  caloriesKcal: number;
  carbsG?: number;
  fatG?: number;
  waterL?: number;
  leafyGreensG: number;
  fishServing: boolean;
  calciumSeparated: boolean;
  vitCWithBeef: boolean;
  iodineSource: boolean;
  sodiumControlled: boolean;
  d3Taken?: boolean;
  bComplexTaken?: boolean;
  mealsChecked?: [boolean, boolean, boolean, boolean];
  foodItemsChecked?: Record<string, boolean>;
  customFoodLogs?: CustomFoodItem[];
  shoppingChecked?: Record<string, boolean>;
  steps: number;
  sleepHours: number;
}

export interface BodyMetricEntry {
  date: string; // YYYY-MM-DD
  waistCm: number;
  weightKg?: number;
  note?: string;
}

export type PlanTemplateId =
  | '4on_1off_locked'
  | '4on_1off_standard'
  | '4on_1off_compact'
  | 'ppl_3day'
  | 'upper_lower';

export interface ActivePlanExercise {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  sets: number;
  setStructure?: string;
  repRange: string;
  rirTarget: string;
  restSeconds: number;
  progressionType: ProgressionType;
  warmupProtocol: string;
  executionCue: string;
  stretchPauseSec: number;
  substitutions: string[];
}

export interface RestDayRecoveryTargets {
  steps: string;
  sleepHours: string;
  caloriesKcal: number;
  proteinG: string;
}

export interface ActivePlanDay {
  dayIndex: number;
  code: DayType | 'rest';
  label: string;
  title: string;
  isRestDay: boolean;
  exercises: ActivePlanExercise[];
  recoveryTargets?: RestDayRecoveryTargets;
}

export interface PlanVolumeTarget {
  directSetsPerCycle: string;
  indirectSetsPerCycle: string;
  mevMavMrv7d: string;
}

export interface ActiveTrainingPlan {
  schemaVersion: 4;
  payloadType: 'active_training_plan_reset';
  preserveUserHistory: true;
  programName: string;
  cycleMode: '4on_1off';
  cycleLengthDays: number;
  updatedAt: string;
  globalRules: {
    missedDayRule: string;
    plateauTrigger: string;
    microLoadUpperKg: [number, number];
    microLoadLowerKg: [number, number];
    recoveryConflictPolicy: {
      forbidHeavyBenchAndOHPSameDay: boolean;
      capDay4OverheadTricepsSets: number;
      note: string;
    };
    directAndIndirectVolumeTargets: Record<string, PlanVolumeTarget>;
  };
  days: ActivePlanDay[];
}

export interface AppSettings {
  theme: 'liquid_glass' | 'light_high_contrast';
  planTemplate?: PlanTemplateId;
  barWeightKg: number;
  availablePlatesKg: number[];
  hapticsEnabled: boolean;
  wakeLockEnabled: boolean;
  soundEnabled: boolean;
  currentWeek: number; // 1..6
  consecutiveTrainDays: number;
  nextDayType: DayType;
  deloadSelfCheck: [boolean, boolean, boolean];
}

export interface AppStateV3 {
  schemaVersion: 3;
  userProfile: UserProfile;
  exercises: ExerciseDef[];
  workouts: WorkoutLog[];
  activeSession: ActiveSession | null;
  nutritionLogs: NutritionDayLog[];
  bodyMetrics: BodyMetricEntry[];
  settings: AppSettings;
}

export interface AppStateV4 {
  schemaVersion: 4;
  userProfile: UserProfile;
  activeTrainingPlan?: ActiveTrainingPlan;
  exercises: ExerciseDef[];
  workouts: WorkoutLog[];
  activeSession: ActiveSession | null;
  nutritionLogs: NutritionDayLog[];
  bodyMetrics: BodyMetricEntry[];
  settings: AppSettings;
}

export type AppState = AppStateV4;

export interface ExportEnvelopeV3 {
  schemaVersion: 3;
  exportedAt: string;
  sha256: string;
  payload: AppStateV3;
}

export interface ExportEnvelopeV4 {
  schemaVersion: 4;
  exportedAt: string;
  sha256: string;
  payload: AppStateV4;
}

export const MUSCLE_METADATA: Record<
  MuscleId,
  { svgId: string; side: 'front' | 'back'; nameZh: string; group: MuscleGroupKey }
> = {
  // Anterior (17 exact Path IDs)
  chest_upper: { svgId: 'm_front_chest_upper', side: 'front', nameZh: '上胸', group: 'chest' },
  chest_mid: { svgId: 'm_front_chest_mid', side: 'front', nameZh: '中下胸', group: 'chest' },
  delt_ant: { svgId: 'm_front_delt_ant', side: 'front', nameZh: '三角肌前束', group: 'shoulders' },
  delt_lat: { svgId: 'm_front_delt_lat', side: 'front', nameZh: '三角肌中束', group: 'shoulders' },
  biceps: { svgId: 'm_front_biceps', side: 'front', nameZh: '肱二头肌', group: 'arms' },
  brachialis: { svgId: 'm_front_brachialis', side: 'front', nameZh: '肱肌', group: 'arms' },
  forearm_flex: { svgId: 'm_front_forearm_flex', side: 'front', nameZh: '前臂屈肌', group: 'arms' },
  serratus: { svgId: 'm_front_serratus', side: 'front', nameZh: '前锯肌', group: 'chest' },
  abs_upper: { svgId: 'm_front_abs_upper', side: 'front', nameZh: '上腹直肌', group: 'core_calves' },
  abs_lower: { svgId: 'm_front_abs_lower', side: 'front', nameZh: '下腹直肌', group: 'core_calves' },
  obliques: { svgId: 'm_front_obliques', side: 'front', nameZh: '腹斜肌', group: 'core_calves' },
  hip_flexors: { svgId: 'm_front_hip_flexors', side: 'front', nameZh: '髋屈肌', group: 'quads' },
  quads_rf: { svgId: 'm_front_quads_rf', side: 'front', nameZh: '股直肌', group: 'quads' },
  quads_vl: { svgId: 'm_front_quads_vl', side: 'front', nameZh: '股外侧肌', group: 'quads' },
  quads_vm: { svgId: 'm_front_quads_vm', side: 'front', nameZh: '股内侧肌', group: 'quads' },
  adductors: { svgId: 'm_front_adductors', side: 'front', nameZh: '内收肌', group: 'quads' },
  tibialis: { svgId: 'm_front_tibialis', side: 'front', nameZh: '胫骨前肌', group: 'core_calves' },

  // Posterior (17 exact Path IDs)
  traps_upper: { svgId: 'm_back_traps_upper', side: 'back', nameZh: '斜方上束', group: 'back' },
  traps_mid: { svgId: 'm_back_traps_mid', side: 'back', nameZh: '斜方中束', group: 'back' },
  traps_lower: { svgId: 'm_back_traps_lower', side: 'back', nameZh: '斜方下束', group: 'back' },
  delt_post: { svgId: 'm_back_delt_post', side: 'back', nameZh: '三角肌后束', group: 'shoulders' },
  rhomboids: { svgId: 'm_back_rhomboids', side: 'back', nameZh: '菱形肌', group: 'back' },
  lats: { svgId: 'm_back_lats', side: 'back', nameZh: '背阔肌', group: 'back' },
  teres: { svgId: 'm_back_teres', side: 'back', nameZh: '大小圆肌', group: 'back' },
  triceps_long: { svgId: 'm_back_triceps_long', side: 'back', nameZh: '三头长头', group: 'arms' },
  triceps_lat: { svgId: 'm_back_triceps_lat', side: 'back', nameZh: '三头外侧头', group: 'arms' },
  forearm_ext: { svgId: 'm_back_forearm_ext', side: 'back', nameZh: '前臂伸肌', group: 'arms' },
  erectors: { svgId: 'm_back_erectors', side: 'back', nameZh: '竖脊肌', group: 'back' },
  glute_max: { svgId: 'm_back_glute_max', side: 'back', nameZh: '臀大肌', group: 'hamstrings' },
  glute_med: { svgId: 'm_back_glute_med', side: 'back', nameZh: '臀中肌', group: 'hamstrings' },
  hams_bf: { svgId: 'm_back_hams_bf', side: 'back', nameZh: '股二头肌', group: 'hamstrings' },
  hams_st: { svgId: 'm_back_hams_st', side: 'back', nameZh: '半腱/半膜肌', group: 'hamstrings' },
  calves_gastro: { svgId: 'm_back_calves_gastro', side: 'back', nameZh: '腓肠肌', group: 'core_calves' },
  calves_soleus: { svgId: 'm_back_calves_soleus', side: 'back', nameZh: '比目鱼肌', group: 'core_calves' },
};

export const MUSCLE_GROUP_LANDMARKS: Record<
  MuscleGroupKey,
  { nameZh: string; mev: number; mavMin: number; mavMax: number; mrv: number }
> = {
  chest: { nameZh: '胸部', mev: 10, mavMin: 14, mavMax: 18, mrv: 22 },
  back: { nameZh: '背部', mev: 12, mavMin: 16, mavMax: 20, mrv: 25 },
  shoulders: { nameZh: '肩部(前中后)', mev: 10, mavMin: 14, mavMax: 20, mrv: 26 },
  quads: { nameZh: '股四头肌', mev: 10, mavMin: 14, mavMax: 18, mrv: 22 },
  hamstrings: { nameZh: '腘绳肌/臀', mev: 8, mavMin: 12, mavMax: 16, mrv: 20 },
  arms: { nameZh: '二头/三头', mev: 8, mavMin: 12, mavMax: 16, mrv: 20 },
  core_calves: { nameZh: '核心/小腿', mev: 8, mavMin: 12, mavMax: 16, mrv: 20 },
};

export const JOINT_LABELS_ZH: Record<JointId, string> = {
  shoulder: '肩关节',
  elbow: '肘关节',
  wrist: '腕关节',
  lower_back: '下背部',
  hip: '髋关节',
  knee: '膝关节',
  ankle: '踝关节',
  neck: '颈部',
};

export const DAY_TYPE_LABELS: Record<DayType, { short: string; full: string; badge: string }> = {
  back: { short: '背', full: 'Day 1 背（背阔+上背+站姿提踵+核心）', badge: 'Day 1 · 背' },
  chest: { short: '胸', full: 'Day 2 胸（胸+侧束·禁重OHP）', badge: 'Day 2 · 胸' },
  legs: { short: '腿', full: 'Day 3 腿（深蹲顶组+RDL+臀腿）', badge: 'Day 3 · 腿' },
  shoulders_arms: { short: '肩臂', full: 'Day 4 肩臂（推举首位+三头封顶5组）', badge: 'Day 4 · 肩臂' },
  push: { short: '推', full: '推日（旧版）', badge: '推日' },
  pull: { short: '拉', full: '拉日（旧版）', badge: '拉日' },
  upper: { short: '上肢', full: '上肢强化（旧版）', badge: '上肢' },
};
