import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  CupSoda,
  Dumbbell,
  Flame,
  Minus,
  Plus,
  Sparkles,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { AnatomySvg } from '../components/AnatomySvg';
import { GlowingRingSvg, PlateRackMiniSvg, SparklineCurveSvg } from '../components/ChartsSvg';
import { ModalPortal } from '../components/ModalPortal';
import { OneRmCalculatorModal } from '../components/OneRmCalculatorModal';
import { SUBSTITUTION_CATALOG } from '../data/exercises';
import {
  autoregulateNextSet,
  calcE1RM,
  calcNextPrescription,
  calcPlatesPerSide,
  calcTopBackoffPrescription,
  calcTopBackoffWarmup,
  calcWarmupRamp,
  roundToStep,
} from '../engine/algorithms';
import {
  DAY_TYPE_LABELS,
  type ActiveSession,
  type AppStateV4,
  type DayType,
  type ExerciseDef,
  type PlanTemplateId,
  type ReadinessResult,
  type SetEntry,
} from '../types/schema';

interface WorkoutViewProps {
  state: AppStateV4;
  activeSession: ActiveSession | null;
  readiness: ReadinessResult;
  restRemainingSec: number;
  restJustFinished: boolean;
  onStartSession: (dayType: DayType, compact3Mode?: boolean) => void;
  onUpdateSession: (session: ActiveSession) => void;
  onCompleteSet: (exerciseIdx: number, setIdx: number, autoMsg?: string) => void;
  onFinishSession: () => void;
  onOpenExerciseDetail: (exerciseId: string) => void;
  onOpenDiagnosis: () => void;
  onOpenNutrition: () => void;
  onResetRestTimer: (seconds: number | null) => void;
  onSelectPlanTemplate: (template: PlanTemplateId) => void;
  onSelectNextDayType: (dayType: DayType) => void;
}

export const PLAN_TEMPLATES: {
  id: PlanTemplateId;
  name: string;
  desc: string;
  days: DayType[];
  compact?: boolean;
}[] = [
  {
    id: '4on_1off_locked',
    name: '增肌增力最终锁定版：练四休一（背/胸/腿/肩臂/休）',
    desc: '背/胸/腿/肩臂/休（21动作 · top+back-off -10% · Day2禁重OHP · Day4三头封顶5组）',
    days: ['back', 'chest', 'legs', 'shoulders_arms'],
  },
  {
    id: '4on_1off_standard',
    name: '练四休一 · 经典 Push/Pull/Legs/Upper',
    desc: 'Push / Pull / Legs / Upper（22动作经典版，30天6轮微周期）',
    days: ['push', 'pull', 'legs', 'upper'],
  },
  {
    id: '4on_1off_compact',
    name: '练四休一 · 25分钟精简三动作版',
    desc: '每次精选前 3 个核心复合主项，适合课业繁忙日快速完成',
    days: ['push', 'pull', 'legs', 'upper'],
    compact: true,
  },
  {
    id: 'ppl_3day',
    name: '推拉腿三分化 (PPL)',
    desc: 'Push / Pull / Legs 循环，每次专注单一肌群链条',
    days: ['push', 'pull', 'legs'],
  },
  {
    id: 'upper_lower',
    name: '上下肢分化 (Upper / Lower)',
    desc: '上肢强化日 + 下肢腿日交替，高频率双渐进',
    days: ['upper', 'legs'],
  },
];

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  state,
  activeSession,
  readiness,
  restRemainingSec,
  restJustFinished,
  onStartSession,
  onUpdateSession,
  onCompleteSet,
  onFinishSession,
  onOpenExerciseDetail,
  onOpenDiagnosis,
  onOpenNutrition,
  onResetRestTimer,
  onSelectPlanTemplate,
  onSelectNextDayType,
}) => {
  const currentPlanId: PlanTemplateId = state.settings.planTemplate ?? '4on_1off_locked';
  const currentPlan =
    PLAN_TEMPLATES.find((p) => p.id === currentPlanId) ?? PLAN_TEMPLATES[0];

  const [selectedDay, setSelectedDay] = useState<DayType>(() => {
    const initial = activeSession?.dayType ?? state.settings.nextDayType;
    return currentPlan.days.includes(initial) ? initial : currentPlan.days[0];
  });
  const [showRestDayCard, setShowRestDayCard] = useState(false);
  const [showWarmup, setShowWarmup] = useState(false);
  const [showPlanList, setShowPlanList] = useState(true);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showOneRmModal, setShowOneRmModal] = useState(false);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [autoTip, setAutoTip] = useState<string | null>(null);
  const [previewDayInModal, setPreviewDayInModal] = useState<DayType>(selectedDay);

  const exerciseMap = useMemo(
    () => new Map(state.exercises.map((e) => [e.id, e])),
    [state.exercises]
  );

  // Today's nutrition snapshot for Protein Ring card
  const todayNutrition = state.nutritionLogs[state.nutritionLogs.length - 1];
  const todayProtein = todayNutrition?.proteinG ?? 108;
  const proteinTarget = state.userProfile.proteinTargetG[1] ?? 145;

  const dayExercises = useMemo(() => {
    const list = state.exercises.filter((e) => e.dayType === selectedDay);
    return currentPlan.compact ? list.slice(0, 3) : list;
  }, [state.exercises, selectedDay, currentPlan.compact]);

  const activeIdx = activeSession?.activeExerciseIndex ?? 0;
  const currentExLog = activeSession?.exerciseLogs[activeIdx] ?? null;

  const featuredExercise: ExerciseDef =
    (currentExLog && exerciseMap.get(currentExLog.exerciseId)) ||
    dayExercises[0] ||
    state.exercises[0];

  const prescription = useMemo(
    () =>
      calcNextPrescription({
        exercise: featuredExercise,
        workouts: state.workouts,
        userBodyweightKg: state.userProfile.weightKg,
        readinessStatus: readiness.status,
      }),
    [featuredExercise, state.workouts, state.userProfile.weightKg, readiness.status]
  );

  const topBackoff = useMemo(
    () =>
      featuredExercise.progressionType === 'top_backoff'
        ? calcTopBackoffPrescription({
            exercise: featuredExercise,
            workouts: state.workouts,
            barWeightKg: state.settings.barWeightKg,
          })
        : null,
    [featuredExercise, state.workouts, state.settings.barWeightKg]
  );

  const workingSets: SetEntry[] = useMemo(() => {
    if (currentExLog) return currentExLog.sets;
    if (topBackoff) {
      return Array.from({ length: featuredExercise.baseSets }, (_, i) => ({
        setNumber: i + 1,
        type: 'working' as const,
        weightKg: i === 0 ? topBackoff.topSetWeightKg : topBackoff.backOffWeightKg,
        reps: i === 0 ? topBackoff.topSetReps : topBackoff.backOffReps,
        rir: featuredExercise.targetRir,
        completed: false,
      }));
    }
    return Array.from({ length: prescription.targetSets }, (_, i) => ({
      setNumber: i + 1,
      type: 'working' as const,
      weightKg: prescription.nextWeightKg,
      addedLoadKg: prescription.nextAddedLoadKg,
      reps: prescription.targetReps,
      rir: prescription.targetRir,
      completed: false,
    }));
  }, [currentExLog, prescription, topBackoff, featuredExercise]);

  const currentSetIdx = useMemo(() => {
    const firstIncomplete = workingSets.findIndex((s) => !s.completed);
    return firstIncomplete === -1 ? workingSets.length - 1 : firstIncomplete;
  }, [workingSets]);

  const currentSet = workingSets[currentSetIdx] ?? workingSets[0];

  const plateLoad = useMemo(() => {
    const w = featuredExercise.isBodyweightWeighted
      ? currentSet.addedLoadKg ?? prescription.nextAddedLoadKg ?? 10
      : currentSet.weightKg;
    return calcPlatesPerSide(w, state.settings.barWeightKg, state.settings.availablePlatesKg);
  }, [
    featuredExercise.isBodyweightWeighted,
    currentSet,
    prescription.nextAddedLoadKg,
    state.settings.barWeightKg,
    state.settings.availablePlatesKg,
  ]);

  const warmupRamp = useMemo(() => {
    if (featuredExercise.progressionType) {
      return calcTopBackoffWarmup(
        currentSet.weightKg,
        featuredExercise.stepKg,
        state.settings.barWeightKg,
        featuredExercise.progressionType
      ).sets;
    }
    return calcWarmupRamp(currentSet.weightKg, featuredExercise.stepKg);
  }, [
    currentSet.weightKg,
    featuredExercise.stepKg,
    featuredExercise.progressionType,
    state.settings.barWeightKg,
  ]);

  const e1rmTrend = useMemo(() => {
    const targetId = featuredExercise.isMainCompound
      ? featuredExercise.id
      : 'barbell_bench_press';
    const points: number[] = [];
    for (const w of state.workouts) {
      const log = w.exerciseLogs.find((l) => l.exerciseId === targetId);
      if (!log) continue;
      const best = Math.max(
        ...log.sets
          .filter((s) => s.type === 'working' && s.completed)
          .map((s) => calcE1RM(s.weightKg, s.reps).average),
        0
      );
      if (best > 0) points.push(Number(best.toFixed(1)));
    }
    if (points.length === 0) return [86.5, 89.0, 88.0, 91.2, 92.5];
    return points.slice(-6);
  }, [featuredExercise, state.workouts]);

  const latestE1rm = e1rmTrend[e1rmTrend.length - 1] ?? 92.5;
  const e1rmDelta =
    e1rmTrend.length >= 2 ? Number((latestE1rm - e1rmTrend[e1rmTrend.length - 2]).toFixed(1)) : 1.5;

  const readinessPillStyle =
    readiness.status === 'GREEN'
      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
      : readiness.status === 'YELLOW'
        ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
        : 'border-rose-400/55 bg-rose-500/25 text-rose-100';

  const readinessDotColor =
    readiness.status === 'GREEN'
      ? 'bg-emerald-400'
      : readiness.status === 'YELLOW'
        ? 'bg-amber-400'
        : 'bg-rose-400';

  const updateCurrentSetExact = (patch: Partial<SetEntry>) => {
    if (!activeSession) {
      onStartSession(selectedDay, Boolean(currentPlan.compact));
      return;
    }
    const nextLogs = activeSession.exerciseLogs.map((log, eIdx) => {
      if (eIdx !== activeIdx) return log;
      const nextSets = log.sets.map((s, sIdx) => {
        if (sIdx !== currentSetIdx) return s;
        return { ...s, ...patch };
      });
      return { ...log, sets: nextSets };
    });
    onUpdateSession({ ...activeSession, exerciseLogs: nextLogs });
  };

  const handleAdjustCurrentSet = (field: 'weightKg' | 'reps' | 'rir', delta: number) => {
    if (!activeSession) {
      onStartSession(selectedDay, Boolean(currentPlan.compact));
      return;
    }
    if (field === 'weightKg') {
      if (featuredExercise.isBodyweightWeighted) {
        const nextAdded = Math.max(
          0,
          roundToStep((currentSet.addedLoadKg ?? 0) + delta, featuredExercise.stepKg)
        );
        updateCurrentSetExact({
          addedLoadKg: nextAdded,
          weightKg: roundToStep(state.userProfile.weightKg + nextAdded, 0.5),
        });
      } else {
        updateCurrentSetExact({
          weightKg: Math.max(0, roundToStep(currentSet.weightKg + delta, featuredExercise.stepKg)),
        });
      }
      return;
    }
    if (field === 'reps') {
      updateCurrentSetExact({ reps: Math.max(1, currentSet.reps + delta) });
      return;
    }
    updateCurrentSetExact({ rir: Math.max(0, Math.min(5, currentSet.rir + delta)) });
  };

  const handleAddOrRemoveSet = (delta: 1 | -1) => {
    if (!activeSession) {
      onStartSession(selectedDay, Boolean(currentPlan.compact));
      return;
    }
    const nextLogs = activeSession.exerciseLogs.map((log, eIdx) => {
      if (eIdx !== activeIdx) return log;
      if (delta === 1) {
        const last = log.sets[log.sets.length - 1] ?? currentSet;
        return {
          ...log,
          sets: [
            ...log.sets,
            {
              setNumber: log.sets.length + 1,
              type: 'working' as const,
              weightKg: last.weightKg,
              addedLoadKg: last.addedLoadKg,
              reps: last.reps,
              rir: last.rir,
              completed: false,
            },
          ],
        };
      }
      if (log.sets.length <= 1) return log;
      return { ...log, sets: log.sets.slice(0, -1) };
    });
    onUpdateSession({ ...activeSession, exerciseLogs: nextLogs });
  };

  const handleCompleteCurrentSetClick = () => {
    if (!activeSession) {
      onStartSession(selectedDay, Boolean(currentPlan.compact));
      return;
    }

    const auto = autoregulateNextSet({
      weightKg: currentSet.weightKg,
      reps: currentSet.reps,
      rir: currentSet.rir,
      repMin: featuredExercise.repMin,
      repMax: featuredExercise.repMax,
      targetRir: featuredExercise.targetRir,
      stepKg: featuredExercise.stepKg,
      restSeconds: featuredExercise.restSeconds,
    });

    if (auto.action !== 'maintain') {
      setAutoTip(auto.messageZh);
    } else {
      setAutoTip(null);
    }

    onCompleteSet(activeIdx, currentSetIdx, auto.action !== 'maintain' ? auto.messageZh : undefined);
  };

  const handleSwapExercise = (subId: string) => {
    if (!activeSession) {
      setShowSwapModal(false);
      return;
    }
    const targetDef = exerciseMap.get(subId);
    const nextLogs = activeSession.exerciseLogs.map((log, idx) => {
      if (idx !== activeIdx) return log;
      const newExId = targetDef ? targetDef.id : subId;
      const fallbackWeight = targetDef ? targetDef.defaultWeightKg : currentSet.weightKg;
      return {
        ...log,
        substitutedFromId: log.substitutedFromId ?? log.exerciseId,
        exerciseId: newExId,
        sets: log.sets.map((s) => (s.completed ? s : { ...s, weightKg: fallbackWeight })),
      };
    });
    onUpdateSession({ ...activeSession, exerciseLogs: nextLogs });
    setShowSwapModal(false);
  };

  const allCompletedCount = activeSession
    ? activeSession.exerciseLogs.reduce(
        (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
        0
      )
    : 0;
  const totalPlannedCount = activeSession
    ? activeSession.exerciseLogs.reduce((sum, ex) => sum + ex.sets.length, 0)
    : 0;

  return (
    <div className="space-y-4 pb-36">
      {/* Top Header */}
      <header className="space-y-2 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-[24px] font-bold tracking-tight text-white">FitForge Pro</h1>
            <button
              type="button"
              onClick={onOpenDiagnosis}
              className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md transition active:scale-95 ${readinessPillStyle}`}
            >
              <span className={`h-2 w-2 rounded-full ${readinessDotColor}`} />
              {readiness.labelZh}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-300">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-cyan-300/80" />
            <span>
              第{state.settings.currentWeek}周 · {DAY_TYPE_LABELS[activeSession?.dayType ?? selectedDay].full}
            </span>
          </div>

          {/* Plan Selector & 1RM Evaluator Quick Pills */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPreviewDayInModal(selectedDay);
                setShowPlanModal(true);
              }}
              className="glass-pill inline-flex min-h-[32px] items-center gap-1 px-3 text-[11px] font-semibold text-cyan-100 active:scale-95"
            >
              <ClipboardList className="h-3.5 w-3.5 text-cyan-300" />
              训练计划
            </button>
            <button
              type="button"
              onClick={() => setShowOneRmModal(true)}
              className="glass-pill inline-flex min-h-[32px] items-center gap-1 px-3 text-[11px] font-semibold text-amber-100 active:scale-95"
            >
              <Calculator className="h-3.5 w-3.5 text-amber-300" />
              1RM 评估
            </button>
          </div>
        </div>
      </header>

      {/* Split Day Switcher (Always accessible when not mid-session) */}
      {!activeSession && (
        <div className="space-y-2">
          <div
            className={`grid gap-1.5 ${
              currentPlanId === '4on_1off_locked' ? 'grid-cols-5' : 'grid-cols-4'
            }`}
          >
            {currentPlan.days.map((dt) => {
              const active = !showRestDayCard && selectedDay === dt;
              return (
                <button
                  key={dt}
                  type="button"
                  onClick={() => {
                    setShowRestDayCard(false);
                    setSelectedDay(dt);
                    onSelectNextDayType(dt);
                  }}
                  className={`min-h-[38px] rounded-full px-2 text-xs font-semibold transition ${
                    active ? 'glass-nav-active text-white' : 'glass-pill text-slate-200'
                  }`}
                >
                  {DAY_TYPE_LABELS[dt].short}
                </button>
              );
            })}
            {currentPlanId === '4on_1off_locked' && (
              <button
                type="button"
                onClick={() => setShowRestDayCard((v) => !v)}
                className={`min-h-[38px] rounded-full px-2 text-xs font-semibold transition ${
                  showRestDayCard
                    ? 'glass-nav-active text-white'
                    : 'glass-pill text-emerald-200'
                }`}
              >
                休
              </button>
            )}
          </div>

          {showRestDayCard && currentPlanId === '4on_1off_locked' && (
            <div className="glass-card border-emerald-400/35 p-3.5 text-xs text-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-200">
                  Day 5 休 · 主动恢复与营养补库
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                  练四休一锁定周期
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="glass-subcard px-2.5 py-1.5">
                  🚶 日步数：<strong className="text-white">8,000–10,000 步</strong>
                </div>
                <div className="glass-subcard px-2.5 py-1.5">
                  😴 睡眠：<strong className="text-white">7.5–8.0 小时</strong>
                </div>
                <div className="glass-subcard px-2.5 py-1.5">
                  🔥 热量：<strong className="text-amber-200">~1960 kcal</strong>
                </div>
                <div className="glass-subcard px-2.5 py-1.5">
                  🥩 蛋白：<strong className="text-cyan-200">143–149 g</strong>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                📌 <strong>漏练铁律</strong>：若因故漏练某日，整个练四休一周期顺延一天，严禁连续补练或合并两日主项。
              </p>
            </div>
          )}
        </div>
      )}

      {/* Main Exercise Hero Floating Glass Card */}
      <section className="glass-card overflow-hidden p-4">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onOpenExerciseDetail(featuredExercise.id)}
              className="group inline-flex max-w-full items-center gap-1 text-left"
            >
              <h2 className="truncate text-[21px] font-bold leading-tight text-white group-hover:text-cyan-200">
                {featuredExercise.nameZh}
              </h2>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-300/80" />
            </button>

            <p className="tabular-nums mt-1 text-[13px] text-slate-200/90">
              {workingSets.length}组 × {currentSet.reps}次 · RIR {currentSet.rir}
              <span className="ml-1.5 text-[11px] text-slate-300/75">
                节奏 {featuredExercise.tempo}
              </span>
            </p>

            {/* Plate loading calculator row */}
            <div className="mt-2.5 flex items-start gap-1.5 text-[12px] text-slate-100">
              <Dumbbell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
              {featuredExercise.isBodyweightWeighted ? (
                <span className="tabular-nums leading-snug">
                  自重 {state.userProfile.weightKg}kg + 负重{' '}
                  <strong className="text-cyan-200">{currentSet.addedLoadKg ?? 0}kg</strong>
                </span>
              ) : plateLoad.plates.length > 0 ? (
                <span className="tabular-nums leading-snug">
                  每边挂片：
                  <strong className="text-white">
                    {plateLoad.plates.map((p) => `${p}kg`).join(' + ')}
                  </strong>
                  {plateLoad.remainderKg > 0 && (
                    <span className="ml-1 text-[11px] text-amber-300">
                      (差 {plateLoad.remainderKg}kg)
                    </span>
                  )}
                </span>
              ) : (
                <span className="tabular-nums">
                  当前配重：<strong className="text-white">{currentSet.weightKg}kg</strong>
                </span>
              )}
            </div>

            <div className="tabular-nums mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate-200/85">
              <span>当前第 {currentSetIdx + 1} 组</span>
              <span className="text-white/30">|</span>
              <span>目标：{prescription.targetReps} 次</span>
            </div>
          </div>

          {/* Right visual cluster: Realistic Torso Anatomy + Plates Stack */}
          <div className="flex w-[92px] shrink-0 flex-col items-center">
            <div className="h-[84px] w-[84px]">
              <AnatomySvg
                primaryMuscles={featuredExercise.primaryMuscles}
                secondaryMuscles={featuredExercise.secondaryMuscles}
                compactTorsoOnly
                showLegend={false}
              />
            </div>
            <div className="-mt-3 scale-90">
              <PlateRackMiniSvg />
            </div>
          </div>
        </div>

        {/* Prescription reason + Warmup & Joint Swap quick links */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3">
          <span className="min-w-0 flex-1 text-[11px] leading-snug text-cyan-200/90">
            {prescription.reasonZh}
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowWarmup((v) => !v)}
              className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-100"
            >
              {showWarmup ? '收起热身' : '热身阶梯'}
            </button>
            <button
              type="button"
              onClick={() => setShowSwapModal(true)}
              className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-100"
            >
              <ArrowLeftRight className="h-3 w-3" />
              平替
            </button>
          </div>
        </div>

        {showWarmup && (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-white/15 bg-black/25 p-2.5">
            {warmupRamp.map((ws, i) => (
              <div
                key={i}
                className="tabular-nums flex items-center justify-between rounded-xl bg-white/8 px-2.5 py-1.5 text-[11px]"
              >
                <span className="truncate text-slate-300">{ws.label}</span>
                <span className="shrink-0 font-semibold text-cyan-200">
                  {ws.weightKg}kg×{ws.reps}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Responsive 2-Row Set Editor (ZERO OVERFLOW on 320px-430px phones, supports direct typing + stepper) */}
      <section className="glass-card space-y-2.5 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">
            第 {currentSetIdx + 1} 组参数调节（可直接点击数字输入）
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleAddOrRemoveSet(-1)}
              className="rounded-full border border-white/15 bg-white/8 px-2 py-0.5 text-[11px] text-slate-300"
            >
              -1组
            </button>
            <button
              type="button"
              onClick={() => handleAddOrRemoveSet(1)}
              className="rounded-full border border-cyan-300/35 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200"
            >
              +1组
            </button>
          </div>
        </div>

        {/* Row 1: Weight & Reps in clean 2-column grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Weight box */}
          <div className="glass-subcard flex items-center justify-between gap-1 px-2 py-1.5">
            <button
              type="button"
              aria-label="减少重量"
              onClick={() => handleAdjustCurrentSet('weightKg', -featuredExercise.stepKg)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-white active:scale-95"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="min-w-0 flex-1 text-center">
              <input
                type="number"
                inputMode="decimal"
                step={featuredExercise.stepKg}
                aria-label="配重公斤"
                value={
                  featuredExercise.isBodyweightWeighted
                    ? currentSet.addedLoadKg ?? 0
                    : currentSet.weightKg
                }
                onChange={(e) => {
                  const val = Math.max(0, parseFloat(e.target.value) || 0);
                  if (featuredExercise.isBodyweightWeighted) {
                    updateCurrentSetExact({
                      addedLoadKg: val,
                      weightKg: roundToStep(state.userProfile.weightKg + val, 0.5),
                    });
                  } else {
                    updateCurrentSetExact({ weightKg: val });
                  }
                }}
                className="tabular-nums w-full bg-transparent text-center text-base font-bold text-white focus:outline-none"
              />
              <div className="text-[10px] text-slate-300">
                {featuredExercise.isBodyweightWeighted ? '附加负重(kg)' : '配重(kg)'}
              </div>
            </div>
            <button
              type="button"
              aria-label="增加重量"
              onClick={() => handleAdjustCurrentSet('weightKg', featuredExercise.stepKg)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-white active:scale-95"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Reps box */}
          <div className="glass-subcard flex items-center justify-between gap-1 px-2 py-1.5">
            <button
              type="button"
              aria-label="减少次数"
              onClick={() => handleAdjustCurrentSet('reps', -1)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-white active:scale-95"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="min-w-0 flex-1 text-center">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={50}
                aria-label="完成次数"
                value={currentSet.reps}
                onChange={(e) => {
                  const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                  updateCurrentSetExact({ reps: val });
                }}
                className="tabular-nums w-full bg-transparent text-center text-base font-bold text-white focus:outline-none"
              />
              <div className="text-[10px] text-slate-300">次数 (Reps)</div>
            </div>
            <button
              type="button"
              aria-label="增加次数"
              onClick={() => handleAdjustCurrentSet('reps', 1)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-white active:scale-95"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Row 2: RIR Selector Pills with plain-Chinese hint */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-300">
            <span>保留次数 (RIR)：做完这组还能再勉强做几次</span>
            <span className="text-cyan-200">0=力竭 · 2=留2次余力</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => updateCurrentSetExact({ rir: v })}
                className={`tabular-nums min-h-[34px] rounded-xl border text-xs font-bold transition ${
                  currentSet.rir === v
                    ? 'border-cyan-300 bg-cyan-500/30 text-white'
                    : 'border-white/15 bg-white/8 text-slate-300'
                }`}
              >
                {v === 0 ? '0 力竭' : `${v} 次`}
              </button>
            ))}
          </div>
        </div>

        {/* Autoregulation Banner */}
        {autoTip && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-400/45 bg-amber-500/20 px-3 py-2 text-xs text-amber-100">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{autoTip}</span>
          </div>
        )}

        {/* Set Pills + Primary "完成本组" Glowing Gradient CTA */}
        <div className="flex items-center gap-2 pt-0.5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
            {workingSets.map((s, idx) => (
              <div
                key={s.setNumber}
                className={`tabular-nums flex min-h-[44px] shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold ${
                  s.completed
                    ? 'border-emerald-400/40 bg-white/12 text-white'
                    : idx === currentSetIdx
                      ? 'border-cyan-300/55 bg-cyan-400/18 text-cyan-100'
                      : 'border-white/15 bg-white/6 text-slate-300'
                }`}
              >
                <span>
                  {featuredExercise.isBodyweightWeighted
                    ? `+${s.addedLoadKg ?? 0}kg`
                    : `${s.weightKg}kg`}
                  ×{s.reps}
                </span>
                {s.completed && <Check className="h-3.5 w-3.5 text-emerald-400" />}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCompleteCurrentSetClick}
            className="cta-complete-set flex shrink-0 items-center justify-center gap-1.5 px-5 text-[14px] font-bold text-white transition"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>{activeSession ? '完成本组' : '开始训练'}</span>
          </button>
        </div>

        {activeSession && allCompletedCount > 0 && (
          <div className="flex items-center justify-between gap-2 border-t border-white/12 pt-2.5">
            <span className="text-[11px] text-slate-300">
              已完成 {allCompletedCount}/{totalPlannedCount} 组 · 实时双层防崩溃已保存
            </span>
            <button
              type="button"
              onClick={onFinishSession}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/25 px-3.5 text-xs font-semibold text-emerald-100"
            >
              <Flame className="h-3.5 w-3.5" />
              结算本次
            </button>
          </div>
        )}
      </section>

      {/* Background-Safe Rest Countdown Pill */}
      <div className="flex justify-center">
        <div
          className={`glass-pill tabular-nums inline-flex min-h-[42px] items-center gap-2 px-4 py-1.5 text-sm font-medium ${
            restJustFinished
              ? 'border-emerald-400/70 bg-emerald-500/30 text-emerald-100'
              : 'text-slate-100'
          }`}
        >
          <Timer className="h-4 w-4 text-cyan-300" />
          {restRemainingSec > 0 ? (
            <>
              <span className="text-xs">休息倒计时</span>
              <strong className="text-[15px] font-bold text-white">
                {formatTimer(restRemainingSec)}
              </strong>
              <button
                type="button"
                onClick={() => onResetRestTimer(restRemainingSec + 30)}
                className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-cyan-200"
              >
                +30s
              </button>
              <button
                type="button"
                onClick={() => onResetRestTimer(null)}
                className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-slate-300"
              >
                跳过
              </button>
            </>
          ) : restJustFinished ? (
            <span className="text-xs font-semibold text-emerald-200">休息结束 · 开始下一组！</span>
          ) : (
            <button
              type="button"
              onClick={() => onResetRestTimer(featuredExercise.restSeconds)}
              className="flex items-center gap-2 text-xs"
            >
              <span>休息计时器</span>
              <strong className="text-white">{formatTimer(featuredExercise.restSeconds)}</strong>
            </button>
          )}
        </div>
      </div>

      {/* Today's Full Workout Plan Overview Card (SOLVES: 无法查看今日完整训练计划) */}
      <section className="glass-card p-4">
        <button
          type="button"
          onClick={() => setShowPlanList((v) => !v)}
          className="flex w-full items-center justify-between text-left"
        >
          <div>
            <h3 className="text-[15px] font-bold text-white">
              今日完整训练计划（{(activeSession ? activeSession.exerciseLogs : dayExercises).length} 个动作）
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-300">{currentPlan.name}</p>
          </div>
          {showPlanList ? (
            <ChevronUp className="h-5 w-5 text-slate-300" />
          ) : (
            <ChevronDown className="h-5 w-5 text-slate-300" />
          )}
        </button>

        {showPlanList && (
          <div className="mt-3 space-y-2">
            {(activeSession
              ? activeSession.exerciseLogs.map((log, idx) => ({
                  id: log.exerciseId,
                  nameZh:
                    exerciseMap.get(log.exerciseId)?.nameZh ??
                    SUBSTITUTION_CATALOG[log.exerciseId]?.nameZh ??
                    log.exerciseId,
                  setsDone: log.sets.filter((s) => s.completed).length,
                  setsTotal: log.sets.length,
                  weightKg: log.sets[0]?.weightKg ?? 0,
                  reps: log.sets[0]?.reps ?? 8,
                  isCurrent: idx === activeIdx,
                  idx,
                }))
              : dayExercises.map((ex, idx) => ({
                  id: ex.id,
                  nameZh: ex.nameZh,
                  setsDone: 0,
                  setsTotal: ex.baseSets,
                  weightKg: ex.defaultWeightKg,
                  reps: ex.repMin,
                  isCurrent: ex.id === featuredExercise.id,
                  idx,
                }))
            ).map((item) => (
              <div
                key={`${item.id}_${item.idx}`}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition ${
                  item.isCurrent
                    ? 'border-cyan-300/60 bg-cyan-500/15'
                    : 'border-white/14 bg-white/6'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (activeSession) {
                      onUpdateSession({ ...activeSession, activeExerciseIndex: item.idx });
                    } else {
                      onOpenExerciseDetail(item.id);
                    }
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/12 text-[11px] font-bold text-cyan-200">
                      {item.idx + 1}
                    </span>
                    <span className="truncate text-sm font-semibold text-white">
                      {item.nameZh}
                    </span>
                  </div>
                  <div className="tabular-nums mt-0.5 pl-7 text-[11px] text-slate-300">
                    {item.setsDone}/{item.setsTotal} 组 · {item.weightKg}kg × {item.reps}次
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenExerciseDetail(item.id)}
                  className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-cyan-200"
                >
                  教学
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dual Metric Cards (Protein Ring + Compound e1RM Curve) */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onOpenNutrition}
          className="glass-card flex flex-col items-center p-3.5 text-left transition active:scale-[0.98]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-[13px] font-semibold text-white">今日蛋白质</span>
            <CupSoda className="h-4 w-4 text-slate-300/80" />
          </div>
          <div className="mt-2">
            <GlowingRingSvg
              value={todayProtein}
              max={proteinTarget}
              size={98}
              strokeWidth={8}
              variant="protein"
              centerTop={`${todayProtein}`}
              centerBottom={`/ ${proteinTarget}g`}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setShowOneRmModal(true)}
          className="glass-card flex flex-col justify-between p-3.5 text-left transition active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-white">
              {featuredExercise.id === 'barbell_back_squat'
                ? '深蹲 e1RM'
                : featuredExercise.id === 'weighted_pullup'
                  ? '引体 e1RM'
                  : '卧推 e1RM'}
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-300" />
          </div>
          <div className="my-1">
            <SparklineCurveSvg
              values={e1rmTrend}
              colorStart="#818cf8"
              colorEnd="#2dd4bf"
              height={58}
            />
          </div>
          <div className="tabular-nums flex items-baseline justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-[22px] font-bold leading-none text-white">{latestE1rm}</span>
              <span className="text-xs text-slate-300">kg</span>
              <span className="text-xs font-bold text-emerald-400">
                {e1rmDelta >= 0 ? '↑' : '↓'}
              </span>
            </div>
            <span className="text-[10px] text-cyan-200">测1RM &gt;</span>
          </div>
        </button>
      </section>

      {/* Plan Selector & Full Plan Preview Modal (Portal z-[999]) */}
      <ModalPortal
        open={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        title="选择与查看训练计划"
        subtitle="切换分化模板并预览每日动作明细"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            {PLAN_TEMPLATES.map((tpl) => {
              const active = tpl.id === currentPlanId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onSelectPlanTemplate(tpl.id);
                    if (!tpl.days.includes(selectedDay)) {
                      setSelectedDay(tpl.days[0]);
                      setPreviewDayInModal(tpl.days[0]);
                      onSelectNextDayType(tpl.days[0]);
                    }
                  }}
                  className={`w-full rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-cyan-300/70 bg-cyan-500/20'
                      : 'border-white/15 bg-white/8 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{tpl.name}</span>
                    {active && (
                      <span className="rounded-full bg-cyan-400 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                        当前使用
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{tpl.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="border-t border-white/14 pt-3">
            <div className="mb-2 text-xs font-semibold text-slate-200">查看各分化日动作安排</div>
            <div className="grid grid-cols-4 gap-1.5">
              {currentPlan.days.map((dt) => (
                <button
                  key={dt}
                  type="button"
                  onClick={() => setPreviewDayInModal(dt)}
                  className={`min-h-[36px] rounded-xl text-xs font-semibold ${
                    previewDayInModal === dt
                      ? 'bg-cyan-500/30 text-white border border-cyan-300/60'
                      : 'bg-white/8 text-slate-300 border border-white/12'
                  }`}
                >
                  {DAY_TYPE_LABELS[dt].short}日
                </button>
              ))}
            </div>

            <div className="mt-2.5 space-y-1.5">
              {(currentPlan.compact
                ? state.exercises.filter((e) => e.dayType === previewDayInModal).slice(0, 3)
                : state.exercises.filter((e) => e.dayType === previewDayInModal)
              ).map((ex, i) => (
                <div
                  key={ex.id}
                  className="glass-subcard flex items-center justify-between px-3 py-2 text-xs"
                >
                  <span className="font-medium text-white">
                    {i + 1}. {ex.nameZh}
                  </span>
                  <span className="tabular-nums text-cyan-200">
                    {ex.baseSets}组 × {ex.repMin}-{ex.repMax}次
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedDay(previewDayInModal);
                onSelectNextDayType(previewDayInModal);
                onStartSession(previewDayInModal, Boolean(currentPlan.compact));
                setShowPlanModal(false);
              }}
              className="cta-complete-set mt-4 w-full text-sm font-bold text-white"
            >
              立即开始「{DAY_TYPE_LABELS[previewDayInModal].full}」训练
            </button>
          </div>
        </div>
      </ModalPortal>

      {/* Joint-Friendly Substitution Modal (Portal z-[999]) */}
      <ModalPortal
        open={showSwapModal}
        onClose={() => setShowSwapModal(false)}
        title="切换关节友好平替"
        subtitle={`替代动作历史独立存储，不污染「${featuredExercise.nameZh}」渐进处方`}
      >
        <div className="space-y-2.5">
          {featuredExercise.substitutions.map((subId) => {
            const fullEx = exerciseMap.get(subId);
            const meta = SUBSTITUTION_CATALOG[subId];
            const title = fullEx?.nameZh ?? meta?.nameZh ?? subId;
            const tip =
              meta?.tipZh ??
              (fullEx ? `受压关节：${fullEx.stressJoints.join(' / ')}` : '同目标肌群平替动作');
            return (
              <button
                key={subId}
                type="button"
                onClick={() => handleSwapExercise(subId)}
                className="glass-subcard flex w-full items-center justify-between p-3.5 text-left transition hover:border-cyan-300/50 active:scale-[0.98]"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-sm font-semibold text-white">{title}</div>
                  <div className="mt-0.5 text-xs text-slate-300">{tip}</div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-cyan-300" />
              </button>
            );
          })}
        </div>
      </ModalPortal>

      {/* 1RM Strength Evaluator Modal (Portal z-[999]) */}
      <OneRmCalculatorModal
        open={showOneRmModal}
        onClose={() => setShowOneRmModal(false)}
        exercises={state.exercises}
        initialExerciseId={featuredExercise.id}
        initialWeightKg={currentSet.weightKg}
        initialReps={currentSet.reps}
        bodyweightKg={state.userProfile.weightKg}
        onApplyWorkingWeight={(load, reps) => {
          updateCurrentSetExact({ weightKg: load, reps });
        }}
      />
    </div>
  );
};
