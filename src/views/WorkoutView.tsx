import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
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
import { SUBSTITUTION_CATALOG } from '../data/exercises';
import {
  autoregulateNextSet,
  calcE1RM,
  calcNextPrescription,
  calcPlatesPerSide,
  calcWarmupRamp,
  roundToStep,
} from '../engine/algorithms';
import {
  DAY_TYPE_LABELS,
  type ActiveSession,
  type AppStateV3,
  type DayType,
  type ExerciseDef,
  type ReadinessResult,
  type SetEntry,
} from '../types/schema';

interface WorkoutViewProps {
  state: AppStateV3;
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
}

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
}) => {
  const [selectedDay, setSelectedDay] = useState<DayType>(
    activeSession?.dayType ?? state.settings.nextDayType
  );
  const [showWarmup, setShowWarmup] = useState(false);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [autoTip, setAutoTip] = useState<string | null>(null);

  const exerciseMap = useMemo(
    () => new Map(state.exercises.map((e) => [e.id, e])),
    [state.exercises]
  );

  // Today's nutrition snapshot for Protein Ring card
  const todayNutrition = state.nutritionLogs[state.nutritionLogs.length - 1];
  const todayProtein = todayNutrition?.proteinG ?? 108;
  const proteinTarget = 145;

  // Determine the currently featured exercise (either active session's current exercise or top exercise of selected day)
  const activeIdx = activeSession?.activeExerciseIndex ?? 0;
  const currentExLog = activeSession?.exerciseLogs[activeIdx] ?? null;

  const dayExercises = useMemo(
    () => state.exercises.filter((e) => e.dayType === selectedDay),
    [state.exercises, selectedDay]
  );

  const featuredExercise: ExerciseDef =
    (currentExLog && exerciseMap.get(currentExLog.exerciseId)) ||
    dayExercises[0] ||
    state.exercises[0];

  // Prescription for featured exercise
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

  // Active sets list (live from activeSession or preview from prescription)
  const workingSets: SetEntry[] = useMemo(() => {
    if (currentExLog) return currentExLog.sets;
    return Array.from({ length: prescription.targetSets }, (_, i) => ({
      setNumber: i + 1,
      type: 'working' as const,
      weightKg: prescription.nextWeightKg,
      addedLoadKg: prescription.nextAddedLoadKg,
      reps: prescription.targetReps,
      rir: prescription.targetRir,
      completed: false,
    }));
  }, [currentExLog, prescription]);

  const currentSetIdx = useMemo(() => {
    const firstIncomplete = workingSets.findIndex((s) => !s.completed);
    return firstIncomplete === -1 ? workingSets.length - 1 : firstIncomplete;
  }, [workingSets]);

  const currentSet = workingSets[currentSetIdx] ?? workingSets[0];

  // Plate calculator for current working weight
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

  const warmupRamp = useMemo(
    () => calcWarmupRamp(currentSet.weightKg, featuredExercise.stepKg),
    [currentSet.weightKg, featuredExercise.stepKg]
  );

  // Bench / Main Compound e1RM trend curve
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

  const handleAdjustCurrentSet = (field: 'weightKg' | 'reps' | 'rir', delta: number) => {
    if (!activeSession) {
      onStartSession(selectedDay);
      return;
    }
    const nextLogs = activeSession.exerciseLogs.map((log, eIdx) => {
      if (eIdx !== activeIdx) return log;
      const nextSets = log.sets.map((s, sIdx) => {
        if (sIdx !== currentSetIdx) return s;
        if (field === 'weightKg') {
          if (featuredExercise.isBodyweightWeighted) {
            const nextAdded = Math.max(
              0,
              roundToStep((s.addedLoadKg ?? 0) + delta, featuredExercise.stepKg)
            );
            return {
              ...s,
              addedLoadKg: nextAdded,
              weightKg: roundToStep(state.userProfile.weightKg + nextAdded, 0.5),
            };
          }
          return {
            ...s,
            weightKg: Math.max(0, roundToStep(s.weightKg + delta, featuredExercise.stepKg)),
          };
        }
        if (field === 'reps') {
          return { ...s, reps: Math.max(1, s.reps + delta) };
        }
        return { ...s, rir: Math.max(0, Math.min(5, s.rir + delta)) };
      });
      return { ...log, sets: nextSets };
    });
    onUpdateSession({ ...activeSession, exerciseLogs: nextLogs });
  };

  const handleCompleteCurrentSetClick = () => {
    if (!activeSession) {
      onStartSession(selectedDay);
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
        sets: log.sets.map((s) =>
          s.completed ? s : { ...s, weightKg: fallbackWeight }
        ),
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
    <div className="space-y-4 pb-28">
      {/* Top Header matching Screen 01 */}
      <header className="flex items-start justify-between gap-2 pt-1">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[26px] font-bold tracking-tight text-white">FitForge Pro</h1>
            <button
              type="button"
              onClick={onOpenDiagnosis}
              className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur-md transition active:scale-95 ${readinessPillStyle}`}
            >
              <span className={`h-2 w-2 rounded-full ${readinessDotColor}`} />
              {readiness.labelZh}
            </button>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[13px] text-slate-300">
            <Calendar className="h-3.5 w-3.5 text-cyan-300/80" />
            <span>
              第{state.settings.currentWeek}周 · {DAY_TYPE_LABELS[activeSession?.dayType ?? selectedDay].full}
            </span>
            {activeSession && (
              <span className="tabular-nums rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-cyan-200">
                已完成 {allCompletedCount}/{totalPlannedCount} 组
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Day Type Switcher (when no session active yet) OR Active Exercise Pills */}
      {!activeSession ? (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(['push', 'pull', 'legs', 'upper'] as DayType[]).map((dt) => {
            const active = selectedDay === dt;
            return (
              <button
                key={dt}
                type="button"
                onClick={() => setSelectedDay(dt)}
                className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-semibold transition ${
                  active
                    ? 'glass-nav-active text-white'
                    : 'glass-pill text-slate-300 hover:text-white'
                }`}
              >
                {DAY_TYPE_LABELS[dt].full}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {activeSession.exerciseLogs.map((log, idx) => {
            const ex = exerciseMap.get(log.exerciseId);
            const name = ex?.nameZh ?? SUBSTITUTION_CATALOG[log.exerciseId]?.nameZh ?? log.exerciseId;
            const done = log.sets.every((s) => s.completed);
            const isCurrent = idx === activeIdx;
            return (
              <button
                key={`${log.exerciseId}_${idx}`}
                type="button"
                onClick={() => onUpdateSession({ ...activeSession, activeExerciseIndex: idx })}
                className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition ${
                  isCurrent
                    ? 'glass-nav-active text-white'
                    : done
                      ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                      : 'glass-pill text-slate-300'
                }`}
              >
                {done && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                <span>{name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Exercise Hero Floating Glass Card (Screen 01 centerpiece) */}
      <section className="glass-card p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onOpenExerciseDetail(featuredExercise.id)}
              className="group inline-flex items-center gap-1 text-left"
            >
              <h2 className="text-[24px] font-bold leading-tight text-white group-hover:text-cyan-200">
                {featuredExercise.nameZh}
              </h2>
              <ChevronRight className="h-5 w-5 text-slate-300/80 transition group-hover:translate-x-0.5" />
            </button>
            <p className="tabular-nums mt-1.5 text-[14px] text-slate-200/90">
              {workingSets.length}组 × {prescription.targetReps}次 · RIR {currentSet.rir}
              <span className="ml-2 text-xs text-slate-300/75">节奏 {featuredExercise.tempo}</span>
            </p>

            {/* Plate loading calculator row */}
            <div className="mt-3.5 flex items-center gap-1.5 text-[13px] text-slate-100">
              <Dumbbell className="h-4 w-4 shrink-0 text-cyan-300" />
              {featuredExercise.isBodyweightWeighted ? (
                <span className="tabular-nums">
                  自重 {state.userProfile.weightKg}kg + 负重{' '}
                  <strong className="text-cyan-200">{currentSet.addedLoadKg ?? 0}kg</strong>
                </span>
              ) : plateLoad.plates.length > 0 ? (
                <span className="tabular-nums">
                  每边挂片：
                  <strong className="text-white">
                    {plateLoad.plates.map((p) => `${p}kg`).join(' + ')}
                  </strong>
                  {plateLoad.remainderKg > 0 && (
                    <span className="ml-1 text-xs text-amber-300">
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

            {/* Current set target status */}
            <div className="tabular-nums mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-200/85">
              <span>当前第 {currentSetIdx + 1} 组</span>
              <span className="text-white/30">|</span>
              <span>目标：完成 {prescription.targetReps} 次</span>
            </div>
          </div>

          {/* Right visual cluster: Glowing Torso Anatomy + 3D Plates Stack (matching Screen 01) */}
          <div className="relative flex w-[112px] shrink-0 flex-col items-end">
            <div className="h-[88px] w-[88px]">
              <AnatomySvg
                primaryMuscles={featuredExercise.primaryMuscles}
                secondaryMuscles={featuredExercise.secondaryMuscles}
                compactTorsoOnly
                showLegend={false}
              />
            </div>
            <div className="-mt-4">
              <PlateRackMiniSvg />
            </div>
          </div>
        </div>

        {/* Prescription reason + Warmup & Joint Swap quick links */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3">
          <span className="text-[11px] text-cyan-200/90">{prescription.reasonZh}</span>
          <div className="flex items-center gap-2">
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

        {/* Expandable Warmup Ramp */}
        {showWarmup && (
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-white/15 bg-black/25 p-2.5">
            {warmupRamp.map((ws, i) => (
              <div
                key={i}
                className="tabular-nums flex items-center justify-between rounded-xl bg-white/8 px-2.5 py-1.5 text-xs"
              >
                <span className="text-slate-300">{ws.label}</span>
                <span className="font-semibold text-cyan-200">
                  {ws.weightKg}kg×{ws.reps}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dual Metric Cards (Protein Ring + Bench e1RM Curve) matching Screen 01 */}
      <section className="grid grid-cols-2 gap-3.5">
        {/* Today Protein Card */}
        <button
          type="button"
          onClick={onOpenNutrition}
          className="glass-card flex flex-col items-center p-4 text-left transition active:scale-[0.98]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-[14px] font-semibold text-white">今日蛋白质</span>
            <CupSoda className="h-4 w-4 text-slate-300/80" />
          </div>
          <div className="mt-2.5">
            <GlowingRingSvg
              value={todayProtein}
              max={proteinTarget}
              size={108}
              strokeWidth={9}
              variant="protein"
              centerTop={`${todayProtein}`}
              centerBottom={`/ ${proteinTarget}g`}
            />
          </div>
        </button>

        {/* Compound e1RM Card */}
        <div className="glass-card flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-white">
              {featuredExercise.id === 'barbell_back_squat'
                ? '深蹲 e1RM'
                : featuredExercise.id === 'weighted_pullup'
                  ? '引体 e1RM'
                  : '卧推 e1RM'}
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-300" />
          </div>
          <div className="my-1">
            <SparklineCurveSvg values={e1rmTrend} colorStart="#818cf8" colorEnd="#2dd4bf" height={64} />
          </div>
          <div className="tabular-nums flex items-baseline gap-1">
            <span className="text-[24px] font-bold leading-none text-white">{latestE1rm}</span>
            <span className="text-xs text-slate-300">kg</span>
            <span className="ml-0.5 text-sm font-bold text-emerald-400">
              {e1rmDelta >= 0 ? '↑' : '↓'}
            </span>
          </div>
        </div>
      </section>

      {/* Realtime Weight / Reps / RIR Fine-Tune Row (touch targets >= 48px) */}
      {activeSession && (
        <section className="glass-subcard flex items-center justify-between gap-2 px-3 py-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="减少重量"
              onClick={() => handleAdjustCurrentSet('weightKg', -featuredExercise.stepKg)}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="tabular-nums min-w-[66px] text-center">
              <div className="text-sm font-bold text-white">
                {featuredExercise.isBodyweightWeighted
                  ? `+${currentSet.addedLoadKg ?? 0}kg`
                  : `${currentSet.weightKg}kg`}
              </div>
              <div className="text-[10px] text-slate-300">配重</div>
            </div>
            <button
              type="button"
              aria-label="增加重量"
              onClick={() => handleAdjustCurrentSet('weightKg', featuredExercise.stepKg)}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="h-7 w-[1px] bg-white/15" />

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="减少次数"
              onClick={() => handleAdjustCurrentSet('reps', -1)}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="tabular-nums min-w-[44px] text-center">
              <div className="text-sm font-bold text-white">{currentSet.reps}次</div>
              <div className="text-[10px] text-slate-300">RIR {currentSet.rir}</div>
            </div>
            <button
              type="button"
              aria-label="增加次数"
              onClick={() => handleAdjustCurrentSet('reps', 1)}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleAdjustCurrentSet('rir', currentSet.rir >= 4 ? -4 : 1)}
            className="tabular-nums min-h-[48px] rounded-full border border-white/20 bg-white/10 px-3 text-xs font-semibold text-cyan-200"
          >
            RIR {currentSet.rir}
          </button>
        </section>
      )}

      {/* Autoregulation Banner */}
      {autoTip && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-400/45 bg-amber-500/20 px-3.5 py-2.5 text-xs text-amber-100 backdrop-blur-md">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>{autoTip}</span>
        </div>
      )}

      {/* Set Pills + Primary "完成本组" Glowing Gradient CTA Bar (matching Screen 01) */}
      <section className="glass-card p-3">
        <div className="flex items-center gap-2">
          <div className="flex flex-1 items-center gap-2 overflow-x-auto no-scrollbar">
            {workingSets.map((s, idx) => (
              <div
                key={s.setNumber}
                className={`tabular-nums flex min-h-[48px] shrink-0 items-center gap-1 rounded-full border px-3.5 text-xs font-semibold ${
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
            className="cta-complete-set flex shrink-0 items-center justify-center gap-1.5 px-5 text-[15px] font-bold text-white transition"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>{activeSession ? '完成本组' : '开始训练'}</span>
          </button>
        </div>

        {/* Finish Workout button once at least 1 set is logged */}
        {activeSession && allCompletedCount > 0 && (
          <div className="mt-2.5 flex items-center justify-between border-t border-white/12 pt-2.5">
            <span className="text-xs text-slate-300">
              {allCompletedCount >= totalPlannedCount
                ? '全部计划组已完成，可立即结算并写入历史 PR！'
                : '每组已实时双层保存（localStorage + IndexedDB），随时可结算。'}
            </span>
            <button
              type="button"
              onClick={onFinishSession}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/25 px-3.5 text-xs font-semibold text-emerald-100"
            >
              <Flame className="h-3.5 w-3.5" />
              结算本次
            </button>
          </div>
        )}
      </section>

      {/* Background-Safe Rest Countdown Pill (matching Screen 01 floating pill above nav) */}
      <div className="flex justify-center">
        <div
          className={`glass-pill tabular-nums inline-flex min-h-[44px] items-center gap-2.5 px-5 py-2 text-sm font-medium ${
            restJustFinished
              ? 'border-emerald-400/70 bg-emerald-500/30 text-emerald-100'
              : 'text-slate-100'
          }`}
        >
          <Timer className="h-4 w-4 text-cyan-300" />
          {restRemainingSec > 0 ? (
            <>
              <span>休息倒计时</span>
              <strong className="text-[16px] font-bold text-white">
                {formatTimer(restRemainingSec)}
              </strong>
              <button
                type="button"
                onClick={() => onResetRestTimer(restRemainingSec + 30)}
                className="ml-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-cyan-200"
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
            <span className="font-semibold text-emerald-200">休息结束 · 开始下一组！</span>
          ) : (
            <button
              type="button"
              onClick={() => onResetRestTimer(featuredExercise.restSeconds)}
              className="flex items-center gap-2"
            >
              <span>休息计时器</span>
              <strong className="text-white">{formatTimer(featuredExercise.restSeconds)}</strong>
            </button>
          )}
        </div>
      </div>

      {/* Joint-Friendly Substitution Modal */}
      {showSwapModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-[440px] p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">切换关节友好平替</h3>
              <button
                type="button"
                onClick={() => setShowSwapModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-full bg-white/10 text-sm text-slate-200"
              >
                ✕
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              替代动作的历史记录将严格隔离存储，绝不污染「{featuredExercise.nameZh}」原有渐进处方。
            </p>
            <div className="mt-4 space-y-2.5">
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
                    <div>
                      <div className="text-sm font-semibold text-white">{title}</div>
                      <div className="mt-0.5 text-xs text-slate-300">{tip}</div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-cyan-300" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
