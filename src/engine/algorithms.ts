import { buildExercisesFromPlan, LOCKED_4ON_1OFF_PLAN } from '../data/activePlan';
import { DEFAULT_EXERCISES, SUBSTITUTION_CATALOG } from '../data/exercises';
import { DEFAULT_USER_PROFILE } from '../data/nutrition';
import {
  MUSCLE_GROUP_LANDMARKS,
  MUSCLE_METADATA,
  type ActiveTrainingPlan,
  type AppStateV3,
  type AppStateV4,
  type BodyMetricEntry,
  type ExerciseDef,
  type JointId,
  type MuscleGroupKey,
  type MuscleId,
  type NutritionDayLog,
  type NutritionTrackMode,
  type ReadinessInput,
  type ReadinessResult,
  type ReadinessStatus,
  type WorkoutLog,
} from '../types/schema';

/**
 * 按步进四舍五入并消除 IEEE-754 浮点尾数
 */
export function roundToStep(value: number, step: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0) {
    return 0;
  }
  const rounded = Math.round(value / step) * step;
  return Number(rounded.toFixed(4));
}

export interface PlateLoadResult {
  plates: number[];
  perSideKg: number;
  loadedTotalKg: number;
  remainderKg: number;
}

/**
 * 贪心计算杠铃单侧挂片组合与余差
 */
export function calcPlatesPerSide(
  targetKg: number,
  barKg: number = 20,
  availablePlates: number[] = [20, 15, 10, 5, 2.5, 1.25]
): PlateLoadResult {
  if (targetKg <= barKg) {
    return {
      plates: [],
      perSideKg: 0,
      loadedTotalKg: barKg,
      remainderKg: 0,
    };
  }

  const sorted = [...availablePlates].filter((p) => p > 0).sort((a, b) => b - a);
  const targetPerSide = (targetKg - barKg) / 2;
  let remaining = targetPerSide;
  const plates: number[] = [];

  for (const plate of sorted) {
    while (remaining + 1e-6 >= plate) {
      plates.push(plate);
      remaining = Number((remaining - plate).toFixed(4));
    }
  }

  const perSideKg = Number(plates.reduce((acc, p) => acc + p, 0).toFixed(4));
  const loadedTotalKg = Number((barKg + perSideKg * 2).toFixed(4));
  const remainderKg = Math.max(0, Number((targetKg - loadedTotalKg).toFixed(4)));

  return {
    plates,
    perSideKg,
    loadedTotalKg,
    remainderKg,
  };
}

export interface WarmupSet {
  weightKg: number;
  reps: number;
  percent: number;
  label: string;
}

/**
 * 计算热身阶梯：<=20kg 仅空杆；否则输出 40%×8、60%×5、80%×3、90%×1
 */
export function calcWarmupRamp(workingWeightKg: number, stepKg: number = 2.5): WarmupSet[] {
  if (workingWeightKg <= 20) {
    return [{ weightKg: 20, reps: 10, percent: 0, label: '空杆激活' }];
  }

  const specs = [
    { pct: 0.4, reps: 8, label: '40% 神经激活' },
    { pct: 0.6, reps: 5, label: '60% 轨迹建立' },
    { pct: 0.8, reps: 3, label: '80% 肌张力预载' },
    { pct: 0.9, reps: 1, label: '90% 峰值适应' },
  ];

  return specs.map((s) => ({
    weightKg: roundToStep(workingWeightKg * s.pct, stepKg),
    reps: s.reps,
    percent: Math.round(s.pct * 100),
    label: s.label,
  }));
}

export interface E1RMResult {
  epley: number;
  brzycki: number;
  average: number;
}

/**
 * 估算 1RM（Epley + Brzycki 双模型均值）
 */
export function calcE1RM(weightKg: number, reps: number): E1RMResult {
  if (weightKg <= 0 || reps <= 0) {
    return { epley: 0, brzycki: 0, average: 0 };
  }
  if (reps === 1) {
    const exact = Number(weightKg.toFixed(2));
    return { epley: exact, brzycki: exact, average: exact };
  }
  const cappedReps = Math.min(reps, 36);
  const epley = weightKg * (1 + reps / 30);
  const brzycki = weightKg * (36 / (37 - cappedReps));
  const average = (epley + brzycki) / 2;

  return {
    epley: Number(epley.toFixed(2)),
    brzycki: Number(brzycki.toFixed(2)),
    average: Number(average.toFixed(2)),
  };
}

function getExerciseStressJoints(
  exerciseId: string,
  exerciseMap: Map<string, ExerciseDef>
): JointId[] {
  const fromDef = exerciseMap.get(exerciseId);
  if (fromDef) return fromDef.stressJoints;
  const fromSub = SUBSTITUTION_CATALOG[exerciseId];
  if (fromSub) return fromSub.stressJoints;
  return [];
}

/**
 * 关节友好替代动作查找：自动过滤出不含痛感关节的首推替代动作
 */
export function findJointFriendlySubstitution(
  exercise: ExerciseDef,
  painJoints: JointId[],
  allExercises: ExerciseDef[] = DEFAULT_EXERCISES
): string | null {
  if (painJoints.length === 0) return exercise.substitutions[0] ?? null;

  const painSet = new Set<JointId>(painJoints);
  const exerciseMap = new Map(allExercises.map((e) => [e.id, e]));

  for (const subId of exercise.substitutions) {
    const subJoints = getExerciseStressJoints(subId, exerciseMap);
    const hasConflict = subJoints.some((j) => painSet.has(j));
    if (!hasConflict) {
      return subId;
    }
  }

  // Secondary fallback: scan same dayType exercises with overlapping primary muscle and zero conflict
  const primarySet = new Set(exercise.primaryMuscles);
  for (const candidate of allExercises) {
    if (candidate.id === exercise.id) continue;
    const sharesMuscle = candidate.primaryMuscles.some((m) => primarySet.has(m));
    const hasConflict = candidate.stressJoints.some((j) => painSet.has(j));
    if (sharesMuscle && !hasConflict) {
      return candidate.id;
    }
  }

  return null;
}

/**
 * 练前准备度评估（纯函数）：支持 REST_SHIFT / RED / YELLOW / GREEN 与关节平替矩阵
 */
export function computeReadiness(
  input: ReadinessInput,
  exercises: ExerciseDef[] = DEFAULT_EXERCISES
): ReadinessResult {
  const { sleepHours, soreness, stress, painJoints, consecutiveTrainDays } = input;

  if (consecutiveTrainDays >= 4) {
    return {
      status: 'REST_SHIFT',
      score: 0,
      labelZh: '练四休一 · 强制休息日',
      summaryZh: '已连续训练 4 天，今日请顺延至休息日：碳水回调至 1960 kcal、步行 8000~10000 步促进恢复。',
      setsAdjustment: -99,
      rirAdjustment: 0,
      painJoints: [...painJoints],
      recommendedSwaps: {},
    };
  }

  let sleepScore = 4;
  if (sleepHours >= 7.5) sleepScore = 40;
  else if (sleepHours >= 6.5) sleepScore = 28;
  else if (sleepHours >= 5.5) sleepScore = 16;

  const clampedSoreness = Math.min(5, Math.max(1, soreness));
  const clampedStress = Math.min(5, Math.max(1, stress));
  const score = Number(
    (sleepScore + (6 - clampedSoreness) * 7.5 + (6 - clampedStress) * 7.5).toFixed(1)
  );

  const recommendedSwaps: Record<string, string | null> = {};
  if (painJoints.length > 0) {
    const painSet = new Set<JointId>(painJoints);
    for (const ex of exercises) {
      if (ex.stressJoints.some((j) => painSet.has(j))) {
        recommendedSwaps[ex.id] = findJointFriendlySubstitution(ex, painJoints, exercises);
      }
    }
  }

  let status: ReadinessStatus;
  let labelZh: string;
  let summaryZh: string;
  let setsAdjustment = 0;
  let rirAdjustment = 0;

  if (painJoints.length > 0 || score < 45) {
    status = 'RED';
    labelZh = '红灯 · 减量护关节';
    summaryZh =
      painJoints.length > 0
        ? '检测到关节不适：全动作组数 -1、目标 RIR +1，已生成无冲突关节友好平替建议。'
        : '恢复评分偏低 (<45)：今日所有动作组数 -1、RIR +1，确保动作质量避免过劳。';
    setsAdjustment = -1;
    rirAdjustment = 1;
  } else if (score < 72) {
    status = 'YELLOW';
    labelZh = '黄灯 · 稳态推进';
    summaryZh = '状态中等 (45~71)：维持基础组数与规范节奏，今日禁止强冲极限 PR。';
  } else {
    status = 'GREEN';
    labelZh = '绿灯 · 可冲PR';
    summaryZh = '恢复充沛 (>=72)：按双渐进处方推进，主项满足条件可冲击新纪录！';
  }

  return {
    status,
    score,
    labelZh,
    summaryZh,
    setsAdjustment,
    rirAdjustment,
    painJoints: [...painJoints],
    recommendedSwaps,
  };
}

export interface PrescriptionInput {
  exercise: ExerciseDef;
  workouts: WorkoutLog[];
  userBodyweightKg?: number;
  weeklyGroupVolume?: number;
  readinessStatus?: ReadinessStatus;
  soreness?: number;
}

export interface PrescriptionResult {
  exerciseId: string;
  nextWeightKg: number;
  nextAddedLoadKg?: number;
  targetReps: number;
  targetSets: number;
  targetRir: number;
  action: 'initial' | 'increase_weight' | 'add_rep' | 'reset';
  resetTriggered: boolean;
  addedExtraSet: boolean;
  reasonZh: string;
}

/**
 * 双渐进处方引擎（纯函数）：严格按 exerciseId 隔离历史、支持平台期 10% 回撤、智能 +1 组与自重+负重隔离
 */
export function calcNextPrescription(input: PrescriptionInput): PrescriptionResult {
  const {
    exercise,
    workouts,
    userBodyweightKg = 74,
    weeklyGroupVolume = 10,
    readinessStatus = 'GREEN',
    soreness = 2,
  } = input;

  // Strictly isolate history ONLY matching exact exercise.id
  const history = workouts
    .map((w) => {
      const exLog = w.exerciseLogs.find((l) => l.exerciseId === exercise.id);
      if (!exLog) return null;
      const workingSets = exLog.sets.filter((s) => s.type === 'working' && s.completed);
      if (workingSets.length === 0) return null;
      return { date: w.date, workingSets };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.date.localeCompare(b.date));

  const primaryGroup = MUSCLE_METADATA[exercise.primaryMuscles[0]].group;
  const mavMax = MUSCLE_GROUP_LANDMARKS[primaryGroup].mavMax;

  if (history.length === 0) {
    const baseSets =
      readinessStatus === 'RED' ? Math.max(1, exercise.baseSets - 1) : exercise.baseSets;
    const baseRir = readinessStatus === 'RED' ? exercise.targetRir + 1 : exercise.targetRir;
    if (exercise.isBodyweightWeighted) {
      return {
        exerciseId: exercise.id,
        nextWeightKg: roundToStep(userBodyweightKg + exercise.defaultWeightKg, 0.5),
        nextAddedLoadKg: exercise.defaultWeightKg,
        targetReps: exercise.repMin,
        targetSets: baseSets,
        targetRir: baseRir,
        action: 'initial',
        resetTriggered: false,
        addedExtraSet: false,
        reasonZh: '暂无本动作历史，按基线负重启动双渐进。',
      };
    }
    return {
      exerciseId: exercise.id,
      nextWeightKg: exercise.defaultWeightKg,
      targetReps: exercise.repMin,
      targetSets: baseSets,
      targetRir: baseRir,
      action: 'initial',
      resetTriggered: false,
      addedExtraSet: false,
      reasonZh: '暂无本动作历史，按预设基线启动双渐进。',
    };
  }

  const getLoad = (set: { weightKg: number; addedLoadKg?: number }) => {
    if (exercise.isBodyweightWeighted) {
      if (typeof set.addedLoadKg === 'number') return set.addedLoadKg;
      return Math.max(0, Number((set.weightKg - userBodyweightKg).toFixed(2)));
    }
    return set.weightKg;
  };

  const latest = history[history.length - 1];
  const latestSets = latest.workingSets;
  const lastLoad = getLoad(latestSets[latestSets.length - 1]);
  const allHitMax = latestSets.every((s) => s.reps >= exercise.repMax);
  const avgRir = latestSets.reduce((sum, s) => sum + s.rir, 0) / latestSets.length;
  const minReps = Math.min(...latestSets.map((s) => s.reps));

  // Check smart +1 set eligibility
  let targetSets = latestSets.length;
  let addedExtraSet = false;
  if (history.length >= 2) {
    const prev = history[history.length - 2];
    const prevAllHitMax = prev.workingSets.every((s) => s.reps >= exercise.repMax);
    if (
      weeklyGroupVolume < mavMax &&
      allHitMax &&
      prevAllHitMax &&
      readinessStatus === 'GREEN' &&
      soreness <= 2
    ) {
      const nextSets = Math.min(latestSets.length + 1, exercise.maxSets);
      if (nextSets > latestSets.length) {
        targetSets = nextSets;
        addedExtraSet = true;
      }
    }
  }
  if (readinessStatus === 'RED') {
    targetSets = Math.max(1, targetSets - 1);
    addedExtraSet = false;
  }

  const targetRir = readinessStatus === 'RED' ? exercise.targetRir + 1 : exercise.targetRir;

  // 1) Progression: all working sets >= repMax AND avgRir <= targetRir
  if (allHitMax && avgRir <= exercise.targetRir) {
    const nextLoad = roundToStep(lastLoad + exercise.stepKg, exercise.stepKg);
    return {
      exerciseId: exercise.id,
      nextWeightKg: exercise.isBodyweightWeighted
        ? roundToStep(userBodyweightKg + nextLoad, 0.5)
        : nextLoad,
      nextAddedLoadKg: exercise.isBodyweightWeighted ? nextLoad : undefined,
      targetReps: exercise.repMin,
      targetSets,
      targetRir,
      action: 'increase_weight',
      resetTriggered: false,
      addedExtraSet,
      reasonZh: `上次全组达 ${exercise.repMax} 次且 RIR 达标，本次增重 +${exercise.stepKg}kg 重置至 ${exercise.repMin} 次。`,
    };
  }

  // 2) Plateau Reset: 3 consecutive sessions at same load with no total reps growth and low RIR
  if (history.length >= 3) {
    const last3 = history.slice(-3);
    const loads = last3.map((h) => getLoad(h.workingSets[h.workingSets.length - 1]));
    const totalReps = last3.map((h) => h.workingSets.reduce((acc, s) => acc + s.reps, 0));
    const rirs = last3.map(
      (h) => h.workingSets.reduce((acc, s) => acc + s.rir, 0) / h.workingSets.length
    );

    const sameLoad =
      Math.abs(loads[0] - loads[1]) < 1e-4 && Math.abs(loads[1] - loads[2]) < 1e-4;
    const noGrowth = totalReps[1] <= totalReps[0] && totalReps[2] <= totalReps[1];
    const lowRir = rirs.every((r) => r <= exercise.targetRir);

    if (sameLoad && noGrowth && lowRir) {
      const resetLoad = roundToStep(lastLoad * 0.9, exercise.stepKg);
      return {
        exerciseId: exercise.id,
        nextWeightKg: exercise.isBodyweightWeighted
          ? roundToStep(userBodyweightKg + resetLoad, 0.5)
          : resetLoad,
        nextAddedLoadKg: exercise.isBodyweightWeighted ? resetLoad : undefined,
        targetReps: exercise.repMin,
        targetSets: exercise.baseSets,
        targetRir,
        action: 'reset',
        resetTriggered: true,
        addedExtraSet: false,
        reasonZh: `连续 3 次同重停滞且低 RIR，触发 10% 回撤至 ${resetLoad}kg 重新爬坡。`,
      };
    }
  }

  // 3) Same weight, aim +1 rep on at least one set
  const targetReps = Math.min(exercise.repMax, minReps + 1);
  return {
    exerciseId: exercise.id,
    nextWeightKg: exercise.isBodyweightWeighted
      ? roundToStep(userBodyweightKg + lastLoad, 0.5)
      : lastLoad,
    nextAddedLoadKg: exercise.isBodyweightWeighted ? lastLoad : undefined,
    targetReps,
    targetSets,
    targetRir,
    action: 'add_rep',
    resetTriggered: false,
    addedExtraSet,
    reasonZh: `保持当前重量，目标至少一组推进至 ${targetReps} 次（上限 ${exercise.repMax} 次）。`,
  };
}

export interface AutoregulateInput {
  weightKg: number;
  reps: number;
  rir: number;
  repMin: number;
  repMax: number;
  targetRir: number;
  stepKg: number;
  restSeconds: number;
}

export interface AutoregulateResult {
  action: 'reduce_load' | 'increase_load' | 'maintain';
  suggestedWeightKg: number;
  suggestedRestSeconds: number;
  messageZh: string;
}

/**
 * 组间实时自调节（纯函数）
 */
export function autoregulateNextSet(input: AutoregulateInput): AutoregulateResult {
  const { weightKg, reps, rir, repMin, repMax, targetRir, stepKg, restSeconds } = input;

  if (rir <= targetRir - 2 || reps < repMin - 1) {
    const reduced = roundToStep(weightKg * 0.95, stepKg);
    return {
      action: 'reduce_load',
      suggestedWeightKg: reduced,
      suggestedRestSeconds: restSeconds + 30,
      messageZh: `疲劳偏高（实测 RIR ${rir} / ${reps}次）：建议下组减重 5% 至 ${reduced}kg 或延长休息 +30s。`,
    };
  }

  if (rir >= targetRir + 2 && reps >= repMax) {
    const increased = roundToStep(weightKg + stepKg, stepKg);
    return {
      action: 'increase_load',
      suggestedWeightKg: increased,
      suggestedRestSeconds: restSeconds,
      messageZh: `游刃有余（RIR ${rir} 且满 ${reps}次）：建议下组增重 +${stepKg}kg 至 ${increased}kg。`,
    };
  }

  return {
    action: 'maintain',
    suggestedWeightKg: weightKg,
    suggestedRestSeconds: restSeconds,
    messageZh: '强度落在目标窗口内，保持当前配重与休息时长。',
  };
}

export interface DeloadTriggerInput {
  currentWeek: number; // 1..6
  coreE1rmDropStreak: number; // consecutive sessions with >= 3% drop
  redDaysLast7: number;
  avgSleepLast7: number;
  painReportsLast10: number;
  rirDriftLast10: number;
}

export interface DeloadEvaluation {
  shouldDeload: boolean;
  isScheduledDeloadWeek: boolean;
  triggeredCount: number;
  triggers: {
    e1rmDrop: boolean;
    recoveryFatigue: boolean;
    painOrRirDrift: boolean;
  };
  prescriptionZh: string;
  selfCheckQuestions: [string, string, string];
}

/**
 * 6 周周期与 3 大主动减载触发器评估（命中 >= 2 条即触发提前减载）
 */
export function evaluateDeloadTriggers(input: DeloadTriggerInput): DeloadEvaluation {
  const e1rmDrop = input.coreE1rmDropStreak >= 2;
  const recoveryFatigue = input.redDaysLast7 >= 2 || input.avgSleepLast7 < 6.0;
  const painOrRirDrift = input.painReportsLast10 >= 3 || input.rirDriftLast10 >= 1.5;

  const triggeredCount = [e1rmDrop, recoveryFatigue, painOrRirDrift].filter(Boolean).length;
  const isScheduledDeloadWeek = input.currentWeek >= 6;
  const shouldDeload = isScheduledDeloadWeek || triggeredCount >= 2;

  return {
    shouldDeload,
    isScheduledDeloadWeek,
    triggeredCount,
    triggers: {
      e1rmDrop,
      recoveryFatigue,
      painOrRirDrift,
    },
    prescriptionZh: shouldDeload
      ? '执行减载周协议：所有动作组数减半 (50%)、重量维持 85%~90%、目标 RIR 3~4。'
      : input.currentWeek === 5
        ? 'W5 冲刺周：逼近 MRV 上限，注意睡眠 >= 7.5h 并准备下周减载。'
        : `W${input.currentWeek} 线性累积期：保持渐进超负荷与饮食蛋白达标。`,
    selfCheckQuestions: [
      '起床后的全身紧绷感是否明显消退？',
      '此前出现不适的关节在日常活动中是否完全无痛？',
      '是否重新恢复了对进健身房突破重量的期待感？',
    ],
  };
}

export type VolumeZone = 'below_mev' | 'optimal' | 'near_mrv' | 'over_mrv';

export interface GroupVolumeStat {
  group: MuscleGroupKey;
  nameZh: string;
  effectiveSets: number;
  mev: number;
  mavMin: number;
  mavMax: number;
  mrv: number;
  zone: VolumeZone;
}

export interface WeeklyVolumeReport {
  byMuscle: Record<MuscleId, number>;
  byGroup: Record<MuscleGroupKey, GroupVolumeStat>;
}

function classifyVolumeZone(sets: number, group: MuscleGroupKey): VolumeZone {
  const { mev, mavMax, mrv } = MUSCLE_GROUP_LANDMARKS[group];
  if (sets > mrv) return 'over_mrv';
  if (sets >= mavMax) return 'near_mrv';
  if (sets >= mev) return 'optimal';
  return 'below_mev';
}

/**
 * 计算近 7 天已完成正式组容量（主动肌 ×1.0，协同肌 ×0.5）
 * 纯函数：时间基准 referenceTimeMs 必须显式传入
 */
export function calcWeeklyMuscleVolume(
  workouts: WorkoutLog[],
  exercises: ExerciseDef[],
  referenceTimeMs: number
): WeeklyVolumeReport {
  const windowStartMs = referenceTimeMs - 7 * 24 * 60 * 60 * 1000;
  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));

  const byMuscle = {} as Record<MuscleId, number>;
  for (const m of Object.keys(MUSCLE_METADATA) as MuscleId[]) {
    byMuscle[m] = 0;
  }

  const groupSets: Record<MuscleGroupKey, number> = {
    chest: 0,
    back: 0,
    shoulders: 0,
    quads: 0,
    hamstrings: 0,
    arms: 0,
    core_calves: 0,
  };

  for (const w of workouts) {
    const ts = Date.parse(w.completedAt || `${w.date}T12:00:00Z`);
    if (Number.isNaN(ts) || ts < windowStartMs || ts > referenceTimeMs + 86400_000) {
      continue;
    }

    for (const exLog of w.exerciseLogs) {
      const def = exerciseMap.get(exLog.exerciseId);
      if (!def) continue;

      const workingCount = exLog.sets.filter((s) => s.type === 'working' && s.completed).length;
      if (workingCount === 0) continue;

      const primaryGroups = new Set<MuscleGroupKey>();
      const secondaryGroups = new Set<MuscleGroupKey>();

      for (const m of def.primaryMuscles) {
        byMuscle[m] = Number((byMuscle[m] + workingCount * 1.0).toFixed(2));
        primaryGroups.add(MUSCLE_METADATA[m].group);
      }

      for (const m of def.secondaryMuscles) {
        byMuscle[m] = Number((byMuscle[m] + workingCount * 0.5).toFixed(2));
        secondaryGroups.add(MUSCLE_METADATA[m].group);
      }

      // Per-group volume prevents double counting when an exercise hits two sub-heads of the same group (e.g., chest_mid + chest_upper)
      for (const g of primaryGroups) {
        groupSets[g] = Number((groupSets[g] + workingCount * 1.0).toFixed(2));
      }
      for (const g of secondaryGroups) {
        if (!primaryGroups.has(g)) {
          groupSets[g] = Number((groupSets[g] + workingCount * 0.5).toFixed(2));
        }
      }
    }
  }

  const byGroup = {} as Record<MuscleGroupKey, GroupVolumeStat>;
  for (const group of Object.keys(MUSCLE_GROUP_LANDMARKS) as MuscleGroupKey[]) {
    const lm = MUSCLE_GROUP_LANDMARKS[group];
    const effectiveSets = groupSets[group];
    byGroup[group] = {
      group,
      nameZh: lm.nameZh,
      effectiveSets,
      mev: lm.mev,
      mavMin: lm.mavMin,
      mavMax: lm.mavMax,
      mrv: lm.mrv,
      zone: classifyVolumeZone(effectiveSets, group),
    };
  }

  return { byMuscle, byGroup };
}

export interface TenDayReviewInput {
  bodyMetrics: BodyMetricEntry[];
  workouts: WorkoutLog[];
  nutritionLogs: NutritionDayLog[];
  proteinMinTargetG?: number;
  referenceTimeMs: number;
}

export interface TenDayReviewResult {
  waistChangeCm: number;
  coreE1rmChangePct: number;
  proteinAdherencePct: number;
  workoutCompletionPct: number;
  avgSleepHours: number;
  recommendationZh: string;
}

const CORE_COMPOUND_IDS = [
  'barbell_bench_press',
  'barbell_back_squat',
  'weighted_pullup',
  'romanian_deadlift',
  'incline_press_paused',
  'hack_or_highbar_squat',
  'chest_supported_row_lat',
  'seated_shoulder_press_fresh',
];

function bestE1rmInWorkouts(workouts: WorkoutLog[], exerciseId: string): number | null {
  let best: number | null = null;
  for (const w of workouts) {
    for (const log of w.exerciseLogs) {
      if (log.exerciseId !== exerciseId) continue;
      for (const s of log.sets) {
        if (s.type === 'working' && s.completed) {
          const val = calcE1RM(s.weightKg, s.reps).average;
          if (best === null || val > best) best = val;
        }
      }
    }
  }
  return best;
}

/**
 * 谭成义式 10 日复盘（两轮练四休一周期：8 练 2 休）
 */
export function compute10DayReview(input: TenDayReviewInput): TenDayReviewResult {
  const {
    bodyMetrics,
    workouts,
    nutritionLogs,
    proteinMinTargetG = 143,
    referenceTimeMs,
  } = input;

  const dayMs = 86400_000;
  const recent10Start = referenceTimeMs - 10 * dayMs;
  const prev10Start = referenceTimeMs - 20 * dayMs;

  const sortedMetrics = [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date));
  const recentMetrics = sortedMetrics.filter((m) => Date.parse(`${m.date}T12:00:00Z`) >= recent10Start);
  let waistChangeCm = 0;
  if (recentMetrics.length >= 2) {
    waistChangeCm = Number(
      (recentMetrics[recentMetrics.length - 1].waistCm - recentMetrics[0].waistCm).toFixed(2)
    );
  } else if (sortedMetrics.length >= 2) {
    waistChangeCm = Number(
      (sortedMetrics[sortedMetrics.length - 1].waistCm - sortedMetrics[0].waistCm).toFixed(2)
    );
  }

  const recentWorkouts = workouts.filter((w) => {
    const t = Date.parse(w.completedAt || `${w.date}T12:00:00Z`);
    return t >= recent10Start && t <= referenceTimeMs + dayMs;
  });
  const prevWorkouts = workouts.filter((w) => {
    const t = Date.parse(w.completedAt || `${w.date}T12:00:00Z`);
    return t >= prev10Start && t < recent10Start;
  });

  // Core 4 compounds e1RM % change
  let pctSum = 0;
  let pctCount = 0;
  for (const id of CORE_COMPOUND_IDS) {
    const cur = bestE1rmInWorkouts(recentWorkouts, id);
    const prev = bestE1rmInWorkouts(prevWorkouts, id);
    if (cur !== null && prev !== null && prev > 0) {
      pctSum += ((cur - prev) / prev) * 100;
      pctCount++;
    }
  }
  const coreE1rmChangePct = pctCount > 0 ? Number((pctSum / pctCount).toFixed(2)) : 0;

  const recentNutrition = nutritionLogs.filter((n) => {
    const t = Date.parse(`${n.date}T12:00:00Z`);
    return t >= recent10Start && t <= referenceTimeMs + dayMs;
  });

  const proteinHitDays = recentNutrition.filter((n) => n.proteinG >= proteinMinTargetG).length;
  const proteinAdherencePct =
    recentNutrition.length > 0
      ? Math.round((proteinHitDays / recentNutrition.length) * 100)
      : 0;

  const avgSleepHours =
    recentNutrition.length > 0
      ? Number(
          (
            recentNutrition.reduce((acc, n) => acc + n.sleepHours, 0) / recentNutrition.length
          ).toFixed(2)
        )
      : 0;

  // Expected 8 workouts in a 10-day (2× 4-on-1-off) window
  const workoutCompletionPct = Math.min(100, Math.round((recentWorkouts.length / 8) * 100));

  let recommendationZh: string;
  if (waistChangeCm < 0 && coreE1rmChangePct > 0) {
    recommendationZh = '腰围下降且力量上涨：保持当前热量（训练日 2280~2380 / 休息日 1960 kcal），继续双渐进。';
  } else if (waistChangeCm >= 0 && coreE1rmChangePct <= 0) {
    recommendationZh = '力量停滞且腰围不动：训练日碳水 +30g（约半包荞麦面/1根香蕉），同时检查睡眠是否 >= 7.5h。';
  } else if (waistChangeCm > 0.3 && coreE1rmChangePct > 0) {
    recommendationZh = '力量上涨但腰围微增：维持蛋白 145g+，将休息日碳水微调 -20g 并确保日步数 >= 9000。';
  } else if (waistChangeCm < 0 && coreE1rmChangePct < -1.5) {
    recommendationZh = '腰围下降但力量微回落：适度补充练前碳水 +25g 并核查是否触发减载条件。';
  } else {
    recommendationZh = '体成分稳态推进：保持蛋白 143~149g、每周 2 次低汞鱼类与练四休一节奏。';
  }

  return {
    waistChangeCm,
    coreE1rmChangePct,
    proteinAdherencePct,
    workoutCompletionPct,
    avgSleepHours,
    recommendationZh,
  };
}

export interface AdaptiveNutritionInput {
  weightKg: number;
  waistChangeCm: number;
  coreE1rmChangePct: number;
  isTrainingDay: boolean;
}

export interface AdaptiveNutritionResult {
  proteinTargetG: [number, number];
  trainKcalRange: [number, number];
  restKcalTarget: number;
  todayTargetKcal: number;
  todayTargetCarbsG: number;
  todayTargetFatG: number;
  kcalDelta: number;
  carbsDeltaG: number;
  mode: 'maintain' | 'boost_carbs' | 'trim_rest_carbs' | 'protect_muscle';
  badgeZh: string;
  actionZh: string;
  portionAdjustZh: string;
}

/**
 * 根据体重 + 近10天腰围变化 + 力量变化，自动动态调节每日蛋白/热量/碳水与主食份量（纯函数）
 */
export function calcAdaptiveNutritionTargets(
  input: AdaptiveNutritionInput
): AdaptiveNutritionResult {
  const w = Math.max(45, Math.min(140, input.weightKg));
  const baseProteinMin = Math.round(w * 1.93); // 74kg -> 143g
  const baseProteinMax = Math.round(w * 2.02); // 74kg -> 149g
  const baseTrainMid = Math.round((w * 31.5) / 10) * 10; // 74kg -> 2330 kcal (2280~2380)
  const baseRest = Math.round((w * 26.5) / 10) * 10; // 74kg -> 1960 kcal

  let trainDelta = 0;
  let restDelta = 0;
  let proteinBonus = 0;
  let carbsDeltaG = 0;
  let mode: AdaptiveNutritionResult['mode'] = 'maintain';
  let badgeZh = '重塑黄金态 · 维持';
  let actionZh = '腰围稳降且力量上涨，当前热量最适合边增肌边减脂。';
  let portionAdjustZh = '按标准份量吃：训练日午晚荞麦面各2包，休息日各1包。';

  if (input.waistChangeCm <= -0.8 && input.coreE1rmChangePct < -1.0) {
    mode = 'protect_muscle';
    trainDelta = 150;
    restDelta = 80;
    proteinBonus = 8;
    carbsDeltaG = 35;
    badgeZh = '掉围偏快 · 自动加碳护肌';
    actionZh = '10天腰围下降过快且力量微回落，已自动调高训练日热量 +150kcal、蛋白 +8g 防止掉肌肉。';
    portionAdjustZh = '建议：训练日多加半包荞麦面 + 1根香蕉，晚餐加1个鸡蛋清。';
  } else if (input.waistChangeCm >= -0.1 && input.coreE1rmChangePct <= 0) {
    mode = 'boost_carbs';
    trainDelta = 120;
    restDelta = 0;
    carbsDeltaG = 30;
    badgeZh = '力量停滞 · 训练日自动 +30g 碳水';
    actionZh = '腰围稳定但力量停滞，已自动将训练日热量上调 +120kcal（+30g 碳水）推动渐进超负荷。';
    portionAdjustZh = '建议：练前多吃1根香蕉或午餐荞麦面加半包，休息日保持不变。';
  } else if (input.waistChangeCm >= 0.3) {
    mode = 'trim_rest_carbs';
    trainDelta = 0;
    restDelta = -100;
    carbsDeltaG = input.isTrainingDay ? 0 : -25;
    badgeZh = '腰围微增 · 休息日自动微降碳水';
    actionZh = '近10天腰围上升 >= 0.3cm，已保持蛋白与训练日能量不变，仅将休息日热量下调 -100kcal。';
    portionAdjustZh = '建议：休息日早餐吐司减半片、蒸红薯条减半，训练日照常吃。';
  }

  const proteinTargetG: [number, number] = [
    baseProteinMin + proteinBonus,
    baseProteinMax + proteinBonus,
  ];
  const trainKcalRange: [number, number] = [
    baseTrainMid - 50 + trainDelta,
    baseTrainMid + 50 + trainDelta,
  ];
  const restKcalTarget = Math.max(1500, baseRest + restDelta);
  const todayTargetKcal = input.isTrainingDay ? trainKcalRange[0] : restKcalTarget;
  const todayTargetFatG = Math.round(w * 0.84);
  const todayTargetCarbsG = Math.max(
    110,
    Math.round((todayTargetKcal - proteinTargetG[1] * 4 - todayTargetFatG * 9) / 4)
  );

  return {
    proteinTargetG,
    trainKcalRange,
    restKcalTarget,
    todayTargetKcal,
    todayTargetCarbsG,
    todayTargetFatG,
    kcalDelta: input.isTrainingDay ? trainDelta : restDelta,
    carbsDeltaG,
    mode,
    badgeZh,
    actionZh,
    portionAdjustZh,
  };
}

/**
 * 运行时 Schema v3 校验
 */
export function validateAppStateV3(raw: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['根对象无效'] };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 3) {
    errors.push(`schemaVersion 必须为 3，实际为 ${String(obj.schemaVersion)}`);
  }
  if (!obj.userProfile || typeof obj.userProfile !== 'object') {
    errors.push('缺少 userProfile');
  }
  if (!Array.isArray(obj.exercises) || obj.exercises.length === 0) {
    errors.push('exercises 必须为非空数组');
  }
  if (!Array.isArray(obj.workouts)) {
    errors.push('workouts 必须为数组');
  }
  if (!Array.isArray(obj.nutritionLogs)) {
    errors.push('nutritionLogs 必须为数组');
  }
  if (!Array.isArray(obj.bodyMetrics)) {
    errors.push('bodyMetrics 必须为数组');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * v2 -> v3 无损数据迁移：补齐 stressJoints、allowLengthenedPartials、customVideoUrl 与 schemaVersion: 3
 */
export function migrateFromV2ToV3(rawV2: Record<string, unknown>): AppStateV3 {
  const defaultMap = new Map(DEFAULT_EXERCISES.map((e) => [e.id, e]));
  const rawExercises = Array.isArray(rawV2.exercises)
    ? (rawV2.exercises as Record<string, unknown>[])
    : [];

  const mergedExercises: ExerciseDef[] =
    rawExercises.length > 0
      ? rawExercises.map((item) => {
          const id = String(item.id ?? '');
          const fallback = defaultMap.get(id) ?? DEFAULT_EXERCISES[0];
          return {
            ...fallback,
            ...(item as Partial<ExerciseDef>),
            stressJoints: Array.isArray(item.stressJoints)
              ? (item.stressJoints as JointId[])
              : fallback.stressJoints,
            allowLengthenedPartials:
              typeof item.allowLengthenedPartials === 'boolean'
                ? item.allowLengthenedPartials
                : fallback.allowLengthenedPartials,
            customVideoUrl:
              typeof item.customVideoUrl === 'string' ? item.customVideoUrl : undefined,
          };
        })
      : DEFAULT_EXERCISES;

  const rawProfile = (rawV2.userProfile ?? {}) as Partial<AppStateV3['userProfile']>;
  const rawSettings = (rawV2.settings ?? {}) as Partial<AppStateV3['settings']>;

  return {
    schemaVersion: 3,
    userProfile: {
      ...DEFAULT_USER_PROFILE,
      ...rawProfile,
      cycleMode: '4on_1off',
      cycleLengthDays: 30,
      dormMode: true,
    },
    exercises: mergedExercises,
    workouts: Array.isArray(rawV2.workouts) ? (rawV2.workouts as WorkoutLog[]) : [],
    activeSession: (rawV2.activeSession as AppStateV3['activeSession']) ?? null,
    nutritionLogs: Array.isArray(rawV2.nutritionLogs)
      ? (rawV2.nutritionLogs as NutritionDayLog[])
      : [],
    bodyMetrics: Array.isArray(rawV2.bodyMetrics)
      ? (rawV2.bodyMetrics as BodyMetricEntry[])
      : [],
    settings: {
      theme: rawSettings.theme ?? 'liquid_glass',
      barWeightKg: rawSettings.barWeightKg ?? 20,
      availablePlatesKg: rawSettings.availablePlatesKg ?? [20, 15, 10, 5, 2.5, 1.25],
      hapticsEnabled: rawSettings.hapticsEnabled ?? true,
      wakeLockEnabled: rawSettings.wakeLockEnabled ?? true,
      soundEnabled: rawSettings.soundEnabled ?? true,
      currentWeek: rawSettings.currentWeek ?? 2,
      consecutiveTrainDays: rawSettings.consecutiveTrainDays ?? 0,
      nextDayType: rawSettings.nextDayType ?? 'push',
      deloadSelfCheck: rawSettings.deloadSelfCheck ?? [true, true, true],
    },
  };
}

/**
 * 运行时 Schema v4 校验
 */
export function validateAppStateV4(raw: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['根对象无效'] };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 4) {
    errors.push(`schemaVersion 必须为 4，实际为 ${String(obj.schemaVersion)}`);
  }
  if (!obj.userProfile || typeof obj.userProfile !== 'object') {
    errors.push('缺少 userProfile');
  }
  if (!Array.isArray(obj.exercises) || obj.exercises.length === 0) {
    errors.push('exercises 必须为非空数组');
  }
  if (!Array.isArray(obj.workouts)) {
    errors.push('workouts 必须为数组');
  }
  if (!Array.isArray(obj.nutritionLogs)) {
    errors.push('nutritionLogs 必须为数组');
  }
  if (!Array.isArray(obj.bodyMetrics)) {
    errors.push('bodyMetrics 必须为数组');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * v3 -> v4 无损数据迁移（Patch B §1）：
 * 升至 schemaVersion: 4，补齐 defaultNutritionMode、dayMode、mealModes，
 * 100% 保留全部历史 workouts、bodyMetrics、exercises、activeSession 与自定义视频链接。
 */
export function migrateFromV3ToV4(
  oldState: AppStateV3 | Record<string, unknown>
): AppStateV4 {
  const raw = oldState as Record<string, unknown>;
  const baseV3: AppStateV3 =
    raw.schemaVersion === 2
      ? migrateFromV2ToV3(raw)
      : (raw as unknown as AppStateV3);

  const defaultMode: NutritionTrackMode =
    baseV3.userProfile?.defaultNutritionMode === 'fresh_cook'
      ? 'fresh_cook'
      : 'quick_warm';

  const upgradedNutritionLogs: NutritionDayLog[] = (baseV3.nutritionLogs ?? []).map(
    (log) => ({
      ...log,
      dayMode:
        log.dayMode === 'fresh_cook' || log.dayMode === 'quick_warm'
          ? log.dayMode
          : defaultMode,
      mealModes: log.mealModes ? { ...log.mealModes } : {},
    })
  );

  return {
    schemaVersion: 4,
    userProfile: {
      ...DEFAULT_USER_PROFILE,
      ...(baseV3.userProfile ?? {}),
      defaultNutritionMode: defaultMode,
    },
    exercises: (baseV3.exercises ?? DEFAULT_EXERCISES).map((ex) => ({ ...ex })),
    workouts: [...(baseV3.workouts ?? [])],
    activeSession: baseV3.activeSession ? { ...baseV3.activeSession } : null,
    nutritionLogs: upgradedNutritionLogs,
    bodyMetrics: [...(baseV3.bodyMetrics ?? [])],
    settings: {
      ...(baseV3.settings ?? {
        theme: 'liquid_glass',
        barWeightKg: 20,
        availablePlatesKg: [20, 15, 10, 5, 2.5, 1.25],
        hapticsEnabled: true,
        wakeLockEnabled: true,
        soundEnabled: true,
        currentWeek: 2,
        consecutiveTrainDays: 0,
        nextDayType: 'push',
        deloadSelfCheck: [true, true, true],
      }),
    },
  };
}

export interface TopBackoffWarmupResult {
  protocol: string;
  sets: WarmupSet[];
  restAfterWarmupSec: number;
}

/**
 * 锁定版热身阶梯协议：
 * - top_backoff: empty×10 → 50%×5 → 75%×3 → 90%×1 → rest 120s
 * - hypertrophy_stretch: 50%×10 → 75%×5 → rest 60s
 */
export function calcTopBackoffWarmup(
  workingWeightKg: number,
  stepKg: number = 2.5,
  barWeightKg: number = 20,
  progressionType: 'top_backoff' | 'hypertrophy_stretch' = 'top_backoff'
): TopBackoffWarmupResult {
  if (progressionType === 'hypertrophy_stretch') {
    return {
      protocol: '50%×10 → 75%×5 → rest 60s',
      sets: [
        {
          weightKg: roundToStep(workingWeightKg * 0.5, stepKg),
          reps: 10,
          percent: 50,
          label: '50% 神经激活',
        },
        {
          weightKg: roundToStep(workingWeightKg * 0.75, stepKg),
          reps: 5,
          percent: 75,
          label: '75% 轨迹预载',
        },
      ],
      restAfterWarmupSec: 60,
    };
  }

  return {
    protocol: 'empty×10 → 50%×5 → 75%×3 → 90%×1 → rest 120s',
    sets: [
      {
        weightKg: Math.min(barWeightKg, workingWeightKg),
        reps: 10,
        percent: 0,
        label: '空杆激活',
      },
      {
        weightKg: roundToStep(workingWeightKg * 0.5, stepKg),
        reps: 5,
        percent: 50,
        label: '50% 轨迹建立',
      },
      {
        weightKg: roundToStep(workingWeightKg * 0.75, stepKg),
        reps: 3,
        percent: 75,
        label: '75% 神经预载',
      },
      {
        weightKg: roundToStep(workingWeightKg * 0.9, stepKg),
        reps: 1,
        percent: 90,
        label: '90% 峰值适应',
      },
    ],
    restAfterWarmupSec: 120,
  };
}

export interface TopBackoffPrescriptionInput {
  exercise: ExerciseDef;
  workouts: WorkoutLog[];
  barWeightKg?: number;
}

export interface TopBackoffPrescriptionResult {
  topSetWeightKg: number;
  backOffWeightKg: number;
  backOffSetCount: number;
  topSetReps: number;
  backOffReps: number;
  warmup: TopBackoffWarmupResult;
  plateauTriggered: boolean;
  action: 'initial' | 'increase_weight' | 'hold_build_reps' | 'micro_deload_or_swap';
  reasonZh: string;
}

/**
 * 锁定版 top_backoff 处方引擎：
 * - 1 顶组 + 2 back-off（-10% 经 stepKg 取整）
 * - plateauTrigger：连续 2 个 5 天微周期顶组重量与次数均无增长 → 触发微减载 -10%（步进取整）或建议切换变式
 */
export function calcTopBackoffPrescription(
  input: TopBackoffPrescriptionInput
): TopBackoffPrescriptionResult {
  const { exercise, workouts, barWeightKg = 20 } = input;
  const step = exercise.stepKg > 0 ? exercise.stepKg : 2.5;
  const backOffSetCount = Math.max(1, exercise.baseSets - 1);

  const history = workouts
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((w) => {
      const log = w.exerciseLogs.find(
        (l) => l.exerciseId === exercise.id && !l.substitutedFromId
      );
      if (!log) return null;
      const working = log.sets.filter((s) => s.type === 'working' && s.completed);
      if (working.length === 0) return null;
      const topSet = working[0];
      return { date: w.date, weightKg: topSet.weightKg, reps: topSet.reps, rir: topSet.rir };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (history.length === 0) {
    const topW = roundToStep(exercise.defaultWeightKg, step);
    const backW = roundToStep(topW * 0.9, step);
    return {
      topSetWeightKg: topW,
      backOffWeightKg: backW,
      backOffSetCount,
      topSetReps: exercise.repMin,
      backOffReps: Math.min(exercise.repMax, exercise.repMin + 2),
      warmup: calcTopBackoffWarmup(topW, step, barWeightKg, exercise.progressionType ?? 'top_backoff'),
      plateauTriggered: false,
      action: 'initial',
      reasonZh: `初始顶组 ${topW}kg，back-off -10% 为 ${backW}kg × ${backOffSetCount} 组`,
    };
  }

  const latest = history[history.length - 1];
  let plateauTriggered = false;
  if (history.length >= 2) {
    const prev = history[history.length - 2];
    const noWeightGain = latest.weightKg <= prev.weightKg;
    const noRepGain = latest.reps <= prev.reps;
    if (noWeightGain && noRepGain) {
      plateauTriggered = true;
    }
  }

  if (plateauTriggered) {
    const deloadTop = roundToStep(latest.weightKg * 0.9, step);
    const deloadBack = roundToStep(deloadTop * 0.9, step);
    const swapHint = exercise.substitutions[0] ? `或切换变式（${exercise.substitutions[0]}）` : '';
    return {
      topSetWeightKg: deloadTop,
      backOffWeightKg: deloadBack,
      backOffSetCount,
      topSetReps: exercise.repMin,
      backOffReps: Math.min(exercise.repMax, exercise.repMin + 2),
      warmup: calcTopBackoffWarmup(deloadTop, step, barWeightKg, exercise.progressionType ?? 'top_backoff'),
      plateauTriggered: true,
      action: 'micro_deload_or_swap',
      reasonZh: `连续 2 周期顶组无增长 → 触发微减载 -10% 至 ${deloadTop}kg${swapHint}`,
    };
  }

  const hitTopCap = latest.reps >= Math.max(exercise.repMin + 2, 7) && latest.rir >= 1;
  const nextTop = hitTopCap
    ? roundToStep(latest.weightKg + step, step)
    : roundToStep(latest.weightKg, step);
  const nextBack = roundToStep(nextTop * 0.9, step);

  return {
    topSetWeightKg: nextTop,
    backOffWeightKg: nextBack,
    backOffSetCount,
    topSetReps: hitTopCap ? exercise.repMin : Math.min(exercise.repMax, latest.reps + 1),
    backOffReps: Math.min(exercise.repMax, exercise.repMin + 2),
    warmup: calcTopBackoffWarmup(nextTop, step, barWeightKg, exercise.progressionType ?? 'top_backoff'),
    plateauTriggered: false,
    action: hitTopCap ? 'increase_weight' : 'hold_build_reps',
    reasonZh: hitTopCap
      ? `顶组达标 → 递增至 ${nextTop}kg，back-off -10% 为 ${nextBack}kg`
      : `维持顶组 ${nextTop}kg 冲刺次数，back-off -10% 为 ${nextBack}kg`,
  };
}

export interface MissedDayScheduleResult {
  nextDayIndex: number;
  shiftedByDays: number;
  doubledUp: false;
  ruleNote: string;
}

/**
 * missedDayRule（shift_forward_never_double_up）：
 * 漏练顺延整个 5 天周期，严禁同一天补练或合并两日主项。
 */
export function resolveMissedDaySchedule(
  currentDayIndex: number,
  missedDays: number = 1,
  cycleLengthDays: number = 5
): MissedDayScheduleResult {
  const safeCurrent = Math.min(cycleLengthDays, Math.max(1, Math.round(currentDayIndex)));
  const safeMissed = Math.max(0, Math.round(missedDays));
  return {
    nextDayIndex: safeCurrent,
    shiftedByDays: safeMissed,
    doubledUp: false,
    ruleNote:
      safeMissed > 0
        ? `周期整体顺延 ${safeMissed} 天，继续执行 Day ${safeCurrent}，严禁补双倍主项。`
        : `按计划执行 Day ${safeCurrent}。`,
  };
}

/**
 * 校验锁定版训练计划的恢复冲突安全约束：
 * - 任意训练日不得同时包含重型卧推（bench/incline press）与大重量过顶推举（OHP）
 * - Day 4 overhead_cable_tricep_ext 组数 <= 5 且 rirTarget === "1-2"
 */
export function validateTrainingPlanSafety(plan: ActiveTrainingPlan): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const labels = plan.days.map((d) => d.label);
  const expected = ['背', '胸', '腿', '肩臂', '休'];
  if (JSON.stringify(labels) !== JSON.stringify(expected)) {
    errors.push(`周期标签不匹配：期望 ${expected.join('/')}，实际 ${labels.join('/')}`);
  }

  const heavyBenchRegex = /(bench|incline_press|flat_db_or_machine_press)/i;
  const heavyOhpRegex = /(shoulder_press|overhead_press|overhead_db_press|ohp)/i;

  for (const day of plan.days) {
    if (day.isRestDay) continue;
    const hasHeavyBench = day.exercises.some(
      (e) => heavyBenchRegex.test(e.id) || /上斜.*卧推|平板.*卧推/.test(e.name)
    );
    const hasHeavyOhp = day.exercises.some(
      (e) => heavyOhpRegex.test(e.id) || /推举|肩推/.test(e.name)
    );
    if (hasHeavyBench && hasHeavyOhp) {
      errors.push(`Day ${day.dayIndex}（${day.label}）同时包含重型卧推与大重量过顶推举`);
    }
  }

  const day4 = plan.days.find((d) => d.dayIndex === 4);
  const tricepExt = day4?.exercises.find((e) => e.id === 'overhead_cable_tricep_ext');
  if (!tricepExt) {
    errors.push('Day 4 缺少 overhead_cable_tricep_ext');
  } else {
    if (tricepExt.sets > 5) {
      errors.push(`Day 4 overhead_cable_tricep_ext 组数超限：${tricepExt.sets} > 5`);
    }
    if (tricepExt.rirTarget !== '1-2') {
      errors.push(`Day 4 overhead_cable_tricep_ext rirTarget 应为 "1-2"，实际为 "${tricepExt.rirTarget}"`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * 100% 无损训练计划重置：
 * 仅替换/重置 activeTrainingPlan、默认动作库（保留既有 customVideoUrl）与 planTemplate/nextDayType；
 * 绝对不清空、不覆盖 workouts、bodyMetrics、nutritionLogs、userProfile。
 */
export function applyTrainingPlanReset(
  prevState: AppStateV4,
  plan: ActiveTrainingPlan = LOCKED_4ON_1OFF_PLAN
): AppStateV4 {
  const newExercises = buildExercisesFromPlan(plan, prevState.exercises);
  const firstTrainingDay =
    plan.days.find((d) => !d.isRestDay && d.code !== 'rest')?.code ?? 'back';

  return {
    ...prevState,
    schemaVersion: 4,
    userProfile: { ...prevState.userProfile },
    activeTrainingPlan: plan,
    exercises: newExercises,
    // 100% 完整保留用户历史数据
    workouts: prevState.workouts,
    bodyMetrics: prevState.bodyMetrics,
    nutritionLogs: prevState.nutritionLogs,
    activeSession: prevState.activeSession,
    settings: {
      ...prevState.settings,
      planTemplate: '4on_1off_locked',
      nextDayType: firstTrainingDay as AppStateV4['settings']['nextDayType'],
    },
  };
}

