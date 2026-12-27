import { describe, expect, it } from 'vitest';
import { LOCKED_4ON_1OFF_PLAN, LOCKED_PLAN_EXERCISES } from '../../data/activePlan';
import { DEFAULT_EXERCISES, SUBSTITUTION_CATALOG } from '../../data/exercises';
import { createSeedAppState, DORM_HYGIENE_RULES, getDayTrackPlan } from '../../data/nutrition';
import type { WorkoutLog } from '../../types/schema';
import {
  applyTrainingPlanReset,
  autoregulateNextSet,
  calcAdaptiveNutritionTargets,
  calcE1RM,
  calcNextPrescription,
  calcPlatesPerSide,
  calcTopBackoffPrescription,
  calcTopBackoffWarmup,
  calcWarmupRamp,
  calcWeeklyMuscleVolume,
  compute10DayReview,
  computeReadiness,
  evaluateDeloadTriggers,
  migrateFromV2ToV3,
  migrateFromV3ToV4,
  resolveMissedDaySchedule,
  roundToStep,
  validateAppStateV3,
  validateAppStateV4,
  validateTrainingPlanSafety,
} from '../algorithms';

const bench = DEFAULT_EXERCISES.find((e) => e.id === 'barbell_bench_press')!;
const pullup = DEFAULT_EXERCISES.find((e) => e.id === 'weighted_pullup')!;

describe('FitForge Pro v3.0 — 12 条必过核心单测矩阵', () => {
  it('1) roundToStep(61.23, 2.5) → 60；roundToStep(61.26, 2.5) → 62.5', () => {
    expect(roundToStep(61.23, 2.5)).toBe(60);
    expect(roundToStep(61.26, 2.5)).toBe(62.5);
  });

  it('2) calcPlatesPerSide(100, 20) → { plates: [20, 20], remainderKg: 0 }', () => {
    const res = calcPlatesPerSide(100, 20);
    expect(res.plates).toEqual([20, 20]);
    expect(res.remainderKg).toBe(0);
  });

  it('3) calcPlatesPerSide(67.5, 20) → { plates: [20, 2.5, 1.25], remainderKg: 0 }', () => {
    const res = calcPlatesPerSide(67.5, 20);
    expect(res.plates).toEqual([20, 2.5, 1.25]);
    expect(res.remainderKg).toBe(0);
  });

  it('4) calcWarmupRamp(100, 2.5) → [40kg×8, 60kg×5, 80kg×3, 90kg×1]', () => {
    const ramp = calcWarmupRamp(100, 2.5);
    expect(ramp.map((s) => ({ weightKg: s.weightKg, reps: s.reps }))).toEqual([
      { weightKg: 40, reps: 8 },
      { weightKg: 60, reps: 5 },
      { weightKg: 80, reps: 3 },
      { weightKg: 90, reps: 1 },
    ]);
  });

  it('5) calcE1RM(100, 1) → { epley: 100, brzycki: 100, average: 100 }', () => {
    expect(calcE1RM(100, 1)).toEqual({ epley: 100, brzycki: 100, average: 100 });
  });

  it('6) calcE1RM(100, 5) → Epley≈116.67, Brzycki≈112.50, average≈114.58', () => {
    const res = calcE1RM(100, 5);
    expect(res.epley).toBeCloseTo(116.67, 2);
    expect(res.brzycki).toBeCloseTo(112.5, 2);
    expect(res.average).toBeCloseTo(114.58, 2);
  });

  it('7) computeReadiness(consecutiveTrainDays=4) → status === "REST_SHIFT"', () => {
    const res = computeReadiness(
      { sleepHours: 8, soreness: 2, stress: 2, painJoints: [], consecutiveTrainDays: 4 },
      DEFAULT_EXERCISES
    );
    expect(res.status).toBe('REST_SHIFT');
  });

  it('8) computeReadiness(sleep=5, soreness=4, stress=4, painJoints=["shoulder"]) → RED 且卧推推荐无 shoulder 替代动作', () => {
    const res = computeReadiness(
      { sleepHours: 5, soreness: 4, stress: 4, painJoints: ['shoulder'], consecutiveTrainDays: 2 },
      DEFAULT_EXERCISES
    );
    expect(res.status).toBe('RED');
    const swapId = res.recommendedSwaps['barbell_bench_press'];
    expect(swapId).toBeTruthy();
    const swapDef =
      DEFAULT_EXERCISES.find((e) => e.id === swapId) ?? SUBSTITUTION_CATALOG[swapId!];
    expect(swapDef).toBeDefined();
    expect(swapDef.stressJoints).not.toContain('shoulder');
  });

  it('9) calcNextPrescription（3 组均 10 次满 repMax=10、RIR<=targetRir、stepKg=2.5）→ nextWeight = lastWeight + 2.5, targetReps = repMin', () => {
    const workouts: WorkoutLog[] = [
      {
        sessionId: 'w1',
        date: '2026-12-20',
        dayType: 'push',
        startedAt: '2026-12-20T10:00:00Z',
        completedAt: '2026-12-20T11:00:00Z',
        readinessStatus: 'GREEN',
        totalVolumeKg: 2400,
        prCount: 0,
        exerciseLogs: [
          {
            exerciseId: 'barbell_bench_press',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 80, reps: 10, rir: 2, completed: true },
              { setNumber: 2, type: 'working', weightKg: 80, reps: 10, rir: 2, completed: true },
              { setNumber: 3, type: 'working', weightKg: 80, reps: 10, rir: 1, completed: true },
            ],
          },
        ],
      },
    ];

    const res = calcNextPrescription({ exercise: bench, workouts });
    expect(res.nextWeightKg).toBe(82.5);
    expect(res.targetReps).toBe(bench.repMin);
    expect(res.action).toBe('increase_weight');
  });

  it('10) calcNextPrescription（连续 3 次 80kg 停滞无增长）→ nextWeight = 72.5, resetTriggered = true', () => {
    const makeLog = (date: string): WorkoutLog => ({
      sessionId: `w_${date}`,
      date,
      dayType: 'push',
      startedAt: `${date}T10:00:00Z`,
      completedAt: `${date}T11:00:00Z`,
      readinessStatus: 'GREEN',
      totalVolumeKg: 1920,
      prCount: 0,
      exerciseLogs: [
        {
          exerciseId: 'barbell_bench_press',
          sets: [
            { setNumber: 1, type: 'working', weightKg: 80, reps: 8, rir: 1, completed: true },
            { setNumber: 2, type: 'working', weightKg: 80, reps: 8, rir: 1, completed: true },
            { setNumber: 3, type: 'working', weightKg: 80, reps: 7, rir: 0, completed: true },
          ],
        },
      ],
    });

    const workouts = [makeLog('2026-12-05'), makeLog('2026-12-10'), makeLog('2026-12-15')];
    const res = calcNextPrescription({ exercise: bench, workouts });
    expect(res.nextWeightKg).toBe(72.5);
    expect(res.resetTriggered).toBe(true);
    expect(res.action).toBe('reset');
  });

  it('11) calcNextPrescription（仅替代动作有历史）→ 历史严格隔离，不混入原动作处方', () => {
    const workouts: WorkoutLog[] = [
      {
        sessionId: 'w_sub',
        date: '2026-12-20',
        dayType: 'push',
        startedAt: '2026-12-20T10:00:00Z',
        completedAt: '2026-12-20T11:00:00Z',
        readinessStatus: 'GREEN',
        totalVolumeKg: 1800,
        prCount: 0,
        exerciseLogs: [
          {
            exerciseId: 'incline_db_press',
            substitutedFromId: 'barbell_bench_press',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 30, reps: 12, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 30, reps: 12, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 30, reps: 12, rir: 1, completed: true },
            ],
          },
        ],
      },
    ];

    const res = calcNextPrescription({ exercise: bench, workouts });
    expect(res.action).toBe('initial');
    expect(res.nextWeightKg).toBe(bench.defaultWeightKg);
  });

  it('12) calcWeeklyMuscleVolume（卧推 4 组）→ 胸 +4.0、三角肌前束 +2.0、肱三头肌外侧头 +2.0', () => {
    const refMs = Date.parse('2026-12-25T12:00:00Z');
    const workouts: WorkoutLog[] = [
      {
        sessionId: 'w_vol',
        date: '2026-12-23',
        dayType: 'push',
        startedAt: '2026-12-23T10:00:00Z',
        completedAt: '2026-12-23T11:00:00Z',
        readinessStatus: 'GREEN',
        totalVolumeKg: 2400,
        prCount: 0,
        exerciseLogs: [
          {
            exerciseId: 'barbell_bench_press',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 75, reps: 8, rir: 2, completed: true },
              { setNumber: 2, type: 'working', weightKg: 75, reps: 8, rir: 2, completed: true },
              { setNumber: 3, type: 'working', weightKg: 75, reps: 8, rir: 2, completed: true },
              { setNumber: 4, type: 'working', weightKg: 75, reps: 7, rir: 1, completed: true },
            ],
          },
        ],
      },
    ];

    const report = calcWeeklyMuscleVolume(workouts, DEFAULT_EXERCISES, refMs);
    expect(report.byGroup.chest.effectiveSets).toBe(4.0);
    expect(report.byMuscle.chest_mid).toBe(4.0);
    expect(report.byMuscle.chest_upper).toBe(4.0);
    expect(report.byMuscle.delt_ant).toBe(2.0);
    expect(report.byMuscle.triceps_lat).toBe(2.0);
  });
});

describe('FitForge Pro v3.0 — 附加核心算法与数据迁移单测', () => {
  it('autoregulateNextSet（RIR 偏低触发 -5% 减重与延长休息 +30s）', () => {
    const res = autoregulateNextSet({
      weightKg: 80,
      reps: 7,
      rir: 0,
      repMin: 6,
      repMax: 10,
      targetRir: 2,
      stepKg: 2.5,
      restSeconds: 150,
    });
    expect(res.action).toBe('reduce_load');
    expect(res.suggestedWeightKg).toBe(75); // roundToStep(76, 2.5) = 75
    expect(res.suggestedRestSeconds).toBe(180);
  });

  it('evaluateDeloadTriggers（3 触发器命中 2 条返回 shouldDeload: true）', () => {
    const res = evaluateDeloadTriggers({
      currentWeek: 3,
      coreE1rmDropStreak: 2,
      redDaysLast7: 2,
      avgSleepLast7: 7.2,
      painReportsLast10: 0,
      rirDriftLast10: 0.5,
    });
    expect(res.triggeredCount).toBe(2);
    expect(res.shouldDeload).toBe(true);
  });

  it('compute10DayReview（腰围降且 e1RM 升返回保持当前热量建议）', () => {
    const refMs = Date.parse('2026-12-25T12:00:00Z');
    const res = compute10DayReview({
      referenceTimeMs: refMs,
      bodyMetrics: [
        { date: '2026-12-16', waistCm: 81.8 },
        { date: '2026-12-25', waistCm: 81.2 },
      ],
      workouts: [
        {
          sessionId: 'prev',
          date: '2026-12-10',
          dayType: 'push',
          startedAt: '2026-12-10T10:00:00Z',
          completedAt: '2026-12-10T11:00:00Z',
          readinessStatus: 'GREEN',
          totalVolumeKg: 2000,
          prCount: 0,
          exerciseLogs: [
            {
              exerciseId: 'barbell_bench_press',
              sets: [
                { setNumber: 1, type: 'working', weightKg: 75, reps: 6, rir: 2, completed: true },
              ],
            },
          ],
        },
        {
          sessionId: 'cur',
          date: '2026-12-22',
          dayType: 'push',
          startedAt: '2026-12-22T10:00:00Z',
          completedAt: '2026-12-22T11:00:00Z',
          readinessStatus: 'GREEN',
          totalVolumeKg: 2200,
          prCount: 1,
          exerciseLogs: [
            {
              exerciseId: 'barbell_bench_press',
              sets: [
                { setNumber: 1, type: 'working', weightKg: 80, reps: 6, rir: 2, completed: true },
              ],
            },
          ],
        },
      ],
      nutritionLogs: [
        {
          date: '2026-12-24',
          isTrainingDay: true,
          proteinG: 146,
          caloriesKcal: 2300,
          leafyGreensG: 300,
          fishServing: true,
          calciumSeparated: true,
          vitCWithBeef: true,
          iodineSource: true,
          sodiumControlled: true,
          steps: 9000,
          sleepHours: 7.8,
        },
      ],
    });
    expect(res.waistChangeCm).toBeLessThan(0);
    expect(res.coreE1rmChangePct).toBeGreaterThan(0);
    expect(res.recommendationZh).toContain('保持当前热量');
  });

  it('migrateFromV2ToV3（旧数据无损升级补齐 schemaVersion=3、stressJoints、allowLengthenedPartials）', () => {
    const legacyV2 = {
      schemaVersion: 2,
      userProfile: { weightKg: 74 },
      exercises: [
        {
          id: 'barbell_bench_press',
          nameZh: '平板杠铃卧推',
        },
      ],
      workouts: [],
      nutritionLogs: [],
      bodyMetrics: [{ date: '2026-12-20', waistCm: 81.5 }],
    };

    const migrated = migrateFromV2ToV3(legacyV2);
    expect(migrated.schemaVersion).toBe(3);
    expect(migrated.exercises[0].stressJoints).toEqual(['shoulder', 'wrist', 'elbow']);
    expect(migrated.exercises[0].allowLengthenedPartials).toBe(false);
    expect(migrated.bodyMetrics).toHaveLength(1);
    expect(validateAppStateV3(migrated).valid).toBe(true);
  });

  it('自重+负重动作（weighted_pullup）仅对 addedLoadKg 执行步进，绝不扣减体重', () => {
    const workouts: WorkoutLog[] = [
      {
        sessionId: 'w_pull',
        date: '2026-12-20',
        dayType: 'pull',
        startedAt: '2026-12-20T10:00:00Z',
        completedAt: '2026-12-20T11:00:00Z',
        readinessStatus: 'GREEN',
        totalVolumeKg: 2500,
        prCount: 0,
        exerciseLogs: [
          {
            exerciseId: 'weighted_pullup',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 84, addedLoadKg: 10, reps: 10, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 84, addedLoadKg: 10, reps: 10, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 84, addedLoadKg: 10, reps: 10, rir: 1, completed: true },
            ],
          },
        ],
      },
    ];
    const res = calcNextPrescription({
      exercise: pullup,
      workouts,
      userBodyweightKg: 74,
    });
    expect(res.nextAddedLoadKg).toBe(12.5);
    expect(res.nextWeightKg).toBe(86.5);
  });

  it('防幻觉视频协议：22 个内置动作全部不含臆造视频 ID 或 BV 号', () => {
    expect(DEFAULT_EXERCISES).toHaveLength(22);
    for (const ex of DEFAULT_EXERCISES) {
      expect(ex.tutorial.status).toBe('search_fallback');
      expect(ex.tutorial.url).not.toMatch(/watch\?v=|youtu\.be\/|\/video\/BV/i);
      if (ex.secondaryTutorial) {
        expect(ex.secondaryTutorial.status).toBe('search_fallback');
        expect(ex.secondaryTutorial.url).not.toMatch(/watch\?v=|youtu\.be\/|\/video\/BV/i);
      }
    }
  });

  it('calcAdaptiveNutritionTargets（体重变化与腰围/力量联动自动调节热量碳水）', () => {
    const base = calcAdaptiveNutritionTargets({
      weightKg: 74,
      waistChangeCm: -0.4,
      coreE1rmChangePct: 2.5,
      isTrainingDay: true,
    });
    expect(base.mode).toBe('maintain');
    expect(base.proteinTargetG).toEqual([143, 149]);

    const plateau = calcAdaptiveNutritionTargets({
      weightKg: 74,
      waistChangeCm: 0,
      coreE1rmChangePct: 0,
      isTrainingDay: true,
    });
    expect(plateau.mode).toBe('boost_carbs');
    expect(plateau.kcalDelta).toBe(120);
    expect(plateau.carbsDeltaG).toBe(30);

    const heavier = calcAdaptiveNutritionTargets({
      weightKg: 78,
      waistChangeCm: 0.4,
      coreE1rmChangePct: 1.5,
      isTrainingDay: false,
    });
    expect(heavier.mode).toBe('trim_rest_carbs');
    expect(heavier.proteinTargetG[0]).toBeGreaterThan(base.proteinTargetG[0]);
    expect(heavier.kcalDelta).toBe(-100);
  });
});

describe('FitForge Pro v3.1 Patch B — Schema v3→v4 无损迁移与双轨食谱验收', () => {
  it('migrateFromV3ToV4（无损升级补齐 schemaVersion=4、defaultNutritionMode 与 dayMode，完整保留训练/体测/自定义视频链接）', () => {
    const legacyV3 = {
      schemaVersion: 3,
      userProfile: {
        weightKg: 74,
        heightCm: 178,
        age: 21,
        goal: '30d_recomp',
        cyclePattern: '4_on_1_off',
        proteinTargetG: [143, 149],
        trainKcalRange: [2280, 2380],
        restKcalTarget: 1960,
        dietaryRestrictions: ['no_tuna'],
        cookingEquipment: ['dorm_low_power_electric_pot'],
        theme: 'liquid_glass',
        plateInventoryKg: [20, 15, 10, 5, 2.5, 1.25],
        barbellWeightKg: 20,
      },
      exercises: DEFAULT_EXERCISES.map((ex, idx) =>
        idx === 0 ? { ...ex, customVideoUrl: 'https://www.bilibili.com/video/BV1testCustom' } : ex
      ),
      workouts: [
        {
          sessionId: 'w_keep_1',
          date: '2026-12-24',
          dayType: 'push',
          startedAt: '2026-12-24T10:00:00Z',
          completedAt: '2026-12-24T11:00:00Z',
          readinessStatus: 'GREEN',
          totalVolumeKg: 3120,
          prCount: 1,
          exerciseLogs: [
            {
              exerciseId: 'barbell_bench_press',
              sets: [{ setNumber: 1, type: 'working', weightKg: 80, reps: 8, rir: 2, completed: true }],
            },
          ],
        },
      ],
      nutritionLogs: [
        {
          date: '2026-12-24',
          isTrainingDay: true,
          proteinG: 146,
          caloriesKcal: 2330,
          leafyGreensG: 300,
          fishServing: true,
          calciumSeparated: true,
          vitCWithBeef: true,
          iodineSource: true,
          sodiumControlled: true,
          steps: 9200,
          sleepHours: 7.8,
        },
      ],
      bodyMetrics: [{ date: '2026-12-24', weightKg: 73.8, waistCm: 81.1 }],
      activeSession: {
        sessionId: 'active_1',
        dayType: 'pull',
        startedAt: '2026-12-25T09:00:00Z',
        restEndTimestamp: 1766655000000,
        exerciseLogs: [],
      },
    };

    const migrated = migrateFromV3ToV4(legacyV3);
    expect(migrated.schemaVersion).toBe(4);
    expect(migrated.userProfile.defaultNutritionMode).toBe('quick_warm');
    expect(migrated.nutritionLogs[0].dayMode).toBe('quick_warm');
    expect(migrated.workouts).toHaveLength(1);
    expect(migrated.workouts[0].sessionId).toBe('w_keep_1');
    expect(migrated.bodyMetrics).toHaveLength(1);
    expect(migrated.bodyMetrics[0].waistCm).toBe(81.1);
    expect(migrated.exercises[0].customVideoUrl).toBe('https://www.bilibili.com/video/BV1testCustom');
    expect(migrated.activeSession?.restEndTimestamp).toBe(1766655000000);
    expect(validateAppStateV4(migrated).valid).toBe(true);
  });

  it('D3 双轨切换（quick_warm → fresh_cook）：购物清单完全独立切换为鲜三文鱼/菌菇/菠菜，零金枪鱼且等宏量', () => {
    const quickD3 = getDayTrackPlan(3, 'quick_warm');
    const freshD3 = getDayTrackPlan(3, 'fresh_cook');

    expect(quickD3.mode).toBe('quick_warm');
    expect(freshD3.mode).toBe('fresh_cook');
    expect(freshD3.groceryList).not.toEqual(quickD3.groceryList);

    const freshGroceryNames = freshD3.groceryList.map((item) => item.name);
    const freshGroceryText = freshGroceryNames.join(' ');
    expect(freshGroceryText).toContain('三文鱼');
    expect(freshGroceryText).toContain('菌菇');
    expect(freshGroceryText).toContain('菠菜');

    const stripNote = (s: string) => s.replace(/[（(][^）)]*[）)]/g, '');
    expect(freshGroceryNames.every((n) => !stripNote(n).includes('金枪鱼'))).toBe(true);
    expect(quickD3.groceryList.every((i) => !stripNote(i.name).includes('金枪鱼'))).toBe(true);

    expect(quickD3.targetProteinG).toBeGreaterThanOrEqual(143);
    expect(quickD3.targetProteinG).toBeLessThanOrEqual(149);
    expect(freshD3.targetProteinG).toBeGreaterThanOrEqual(143);
    expect(freshD3.targetProteinG).toBeLessThanOrEqual(149);
    expect(quickD3.targetKcal).toBeGreaterThanOrEqual(2280);
    expect(quickD3.targetKcal).toBeLessThanOrEqual(2380);
    expect(freshD3.targetKcal).toBeGreaterThanOrEqual(2280);
    expect(freshD3.targetKcal).toBeLessThanOrEqual(2380);
    expect(DORM_HYGIENE_RULES.length).toBeGreaterThanOrEqual(3);
  });

  it('D5 休息日双轨热量均为 ~1960 kcal 且 7 天双轨全零金枪鱼食材', () => {
    const quickD5 = getDayTrackPlan(5, 'quick_warm');
    const freshD5 = getDayTrackPlan(5, 'fresh_cook');

    expect(quickD5.isTrainingDay).toBe(false);
    expect(freshD5.isTrainingDay).toBe(false);
    expect(quickD5.targetKcal).toBeGreaterThanOrEqual(1900);
    expect(quickD5.targetKcal).toBeLessThanOrEqual(2020);
    expect(freshD5.targetKcal).toBeGreaterThanOrEqual(1900);
    expect(freshD5.targetKcal).toBeLessThanOrEqual(2020);
    expect(quickD5.targetProteinG).toBeGreaterThanOrEqual(143);
    expect(quickD5.targetProteinG).toBeLessThanOrEqual(149);
    expect(freshD5.targetProteinG).toBeGreaterThanOrEqual(143);
    expect(freshD5.targetProteinG).toBeLessThanOrEqual(149);

    const stripNote = (s: string) => s.replace(/[（(][^）)]*[）)]/g, '');
    for (let day = 1; day <= 7; day++) {
      for (const mode of ['quick_warm', 'fresh_cook'] as const) {
        const plan = getDayTrackPlan(day, mode);
        const allItems = [
          ...plan.lunchItems,
          ...plan.dinnerItems,
          ...plan.groceryList.map((g) => g.name),
        ];
        expect(allItems.every((s) => !stripNote(s).includes('金枪鱼'))).toBe(true);
      }
    }
  });
});

describe('FitForge Pro 训练计划重置导入包 — 5 项强制验收单测', () => {
  it('1) days.map(d => d.label) 严格等于 ["背", "胸", "腿", "肩臂", "休"]', () => {
    expect(LOCKED_4ON_1OFF_PLAN.schemaVersion).toBe(4);
    expect(LOCKED_4ON_1OFF_PLAN.days.map((d) => d.label)).toEqual(['背', '胸', '腿', '肩臂', '休']);
    expect(LOCKED_4ON_1OFF_PLAN.days[4].isRestDay).toBe(true);
    expect(LOCKED_4ON_1OFF_PLAN.days[4].recoveryTargets?.caloriesKcal).toBe(1960);
  });

  it('2) 任意训练日不得同时包含重型平板/上斜卧推与大重量过顶推举（Day 2 严禁 OHP）', () => {
    const safety = validateTrainingPlanSafety(LOCKED_4ON_1OFF_PLAN);
    expect(safety.valid).toBe(true);
    expect(safety.errors).toEqual([]);

    const day2 = LOCKED_4ON_1OFF_PLAN.days.find((d) => d.dayIndex === 2)!;
    expect(day2.label).toBe('胸');
    const hasOhpOnDay2 = day2.exercises.some(
      (e) => /shoulder_press|overhead_press|ohp/i.test(e.id) || /推举|肩推/.test(e.name)
    );
    expect(hasOhpOnDay2).toBe(false);
  });

  it('3) Day 4 overhead_cable_tricep_ext 组数 <= 5 且 rirTarget === "1-2"', () => {
    const day4 = LOCKED_4ON_1OFF_PLAN.days.find((d) => d.dayIndex === 4)!;
    const tricep = day4.exercises.find((e) => e.id === 'overhead_cable_tricep_ext')!;
    expect(tricep).toBeDefined();
    expect(tricep.sets).toBeLessThanOrEqual(5);
    expect(tricep.rirTarget).toBe('1-2');
  });

  it('4) top_backoff 热身阶梯、back-off -10% 步进取整、plateauTrigger 与 missedDayRule 计算正确', () => {
    const warmup = calcTopBackoffWarmup(100, 2.5, 20, 'top_backoff');
    expect(warmup.protocol).toBe('empty×10 → 50%×5 → 75%×3 → 90%×1 → rest 120s');
    expect(warmup.restAfterWarmupSec).toBe(120);
    expect(warmup.sets.map((s) => ({ weightKg: s.weightKg, reps: s.reps }))).toEqual([
      { weightKg: 20, reps: 10 },
      { weightKg: 50, reps: 5 },
      { weightKg: 75, reps: 3 },
      { weightKg: 90, reps: 1 },
    ]);

    const squat = LOCKED_PLAN_EXERCISES.find((e) => e.id === 'hack_or_highbar_squat')!;
    const initPresc = calcTopBackoffPrescription({
      exercise: squat,
      workouts: [],
      barWeightKg: 20,
    });
    expect(initPresc.topSetWeightKg).toBe(100);
    expect(initPresc.backOffWeightKg).toBe(90); // -10% 经 2.5kg 取整
    expect(initPresc.backOffSetCount).toBe(2);

    // plateauTrigger: 连续 2 周期顶组无增长 → 微减载 -10%
    const stagnantWorkouts: WorkoutLog[] = [
      {
        sessionId: 'sq_1',
        date: '2026-12-15',
        dayType: 'legs',
        startedAt: '2026-12-15T10:00:00Z',
        completedAt: '2026-12-15T11:00:00Z',
        readinessStatus: 'GREEN',
        totalVolumeKg: 2100,
        prCount: 0,
        exerciseLogs: [
          {
            exerciseId: 'hack_or_highbar_squat',
            sets: [{ setNumber: 1, type: 'working', weightKg: 100, reps: 6, rir: 1, completed: true }],
          },
        ],
      },
      {
        sessionId: 'sq_2',
        date: '2026-12-20',
        dayType: 'legs',
        startedAt: '2026-12-20T10:00:00Z',
        completedAt: '2026-12-20T11:00:00Z',
        readinessStatus: 'GREEN',
        totalVolumeKg: 2100,
        prCount: 0,
        exerciseLogs: [
          {
            exerciseId: 'hack_or_highbar_squat',
            sets: [{ setNumber: 1, type: 'working', weightKg: 100, reps: 6, rir: 1, completed: true }],
          },
        ],
      },
    ];
    const plateauPresc = calcTopBackoffPrescription({
      exercise: squat,
      workouts: stagnantWorkouts,
      barWeightKg: 20,
    });
    expect(plateauPresc.plateauTriggered).toBe(true);
    expect(plateauPresc.action).toBe('micro_deload_or_swap');
    expect(plateauPresc.topSetWeightKg).toBe(90);

    // missedDayRule: 顺延不补双倍
    const missed = resolveMissedDaySchedule(2, 1, 5);
    expect(missed.nextDayIndex).toBe(2);
    expect(missed.shiftedByDays).toBe(1);
    expect(missed.doubledUp).toBe(false);
  });

  it('5) 重置导入后原有 workouts、bodyMetrics、nutritionLogs 数量与内容零变化，且保留 customVideoUrl', () => {
    const before = createSeedAppState();
    before.exercises = before.exercises.map((ex) =>
      ex.id === 'romanian_deadlift'
        ? { ...ex, customVideoUrl: 'https://www.bilibili.com/video/BV1userCustomRDL' }
        : ex
    );
    const snapshotWorkouts = JSON.stringify(before.workouts);
    const snapshotMetrics = JSON.stringify(before.bodyMetrics);
    const snapshotNutrition = JSON.stringify(before.nutritionLogs);

    const after = applyTrainingPlanReset(before, LOCKED_4ON_1OFF_PLAN);
    expect(after.schemaVersion).toBe(4);
    expect(after.activeTrainingPlan?.programName).toBe(LOCKED_4ON_1OFF_PLAN.programName);
    expect(after.workouts).toHaveLength(before.workouts.length);
    expect(JSON.stringify(after.workouts)).toBe(snapshotWorkouts);
    expect(after.bodyMetrics).toHaveLength(before.bodyMetrics.length);
    expect(JSON.stringify(after.bodyMetrics)).toBe(snapshotMetrics);
    expect(after.nutritionLogs).toHaveLength(before.nutritionLogs.length);
    expect(JSON.stringify(after.nutritionLogs)).toBe(snapshotNutrition);
    expect(
      after.exercises.find((e) => e.id === 'romanian_deadlift')?.customVideoUrl
    ).toBe('https://www.bilibili.com/video/BV1userCustomRDL');
  });
});


