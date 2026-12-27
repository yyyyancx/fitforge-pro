import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { AuroraBackground } from './components/AuroraBackground';
import { BottomNav, type NavTab } from './components/BottomNav';
import { LOCKED_4ON_1OFF_PLAN } from './data/activePlan';
import { DEFAULT_EXERCISES } from './data/exercises';
import { createSeedAppState } from './data/nutrition';
import {
  applyTrainingPlanReset,
  calcE1RM,
  calcNextPrescription,
  calcTopBackoffPrescription,
  computeReadiness,
} from './engine/algorithms';
import {
  WakeLockController,
  configureStatusBar,
  hideSplashSafe,
  playRestCompleteTone,
  subscribeAppResume,
  triggerHaptic,
} from './services/native';
import {
  loadAppState,
  saveActiveSessionSnapshot,
  saveAppState,
} from './services/storage';
import type {
  ActiveSession,
  AppSettings,
  AppStateV4,
  DayType,
  ExerciseLog,
  MuscleId,
  NutritionDayLog,
  ReadinessInput,
  ReadinessResult,
  WorkoutLog,
} from './types/schema';
import { ExercisesView } from './views/ExercisesView';
import { NutritionView } from './views/NutritionView';
import { ProgressView } from './views/ProgressView';
import { SearchDiagnoseView } from './views/SearchDiagnoseView';
import { WorkoutView } from './views/WorkoutView';

const NEXT_DAY_MAP: Record<DayType, DayType> = {
  back: 'chest',
  chest: 'legs',
  legs: 'shoulders_arms',
  shoulders_arms: 'back',
  push: 'pull',
  pull: 'legs',
  upper: 'push',
};

function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const App: React.FC = () => {
  const [state, setState] = useState<AppStateV4>(() => createSeedAppState());
  const [activeTab, setActiveTab] = useState<NavTab>('workout');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [muscleFilter, setMuscleFilter] = useState<MuscleId | null>(null);
  const [pendingRecovery, setPendingRecovery] = useState<ActiveSession | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [readinessInput, setReadinessInput] = useState<ReadinessInput>({
    sleepHours: 7.5,
    soreness: 2,
    stress: 2,
    painJoints: [],
    consecutiveTrainDays: 0,
  });

  // Background-safe timestamp countdown state
  const [restRemainingSec, setRestRemainingSec] = useState<number>(0);
  const [restJustFinished, setRestJustFinished] = useState<boolean>(false);
  const lastFiredEndTsRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockController>(new WakeLockController());

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Initial load + crash recovery detection
  useEffect(() => {
    let mounted = true;
    loadAppState().then(({ state: loaded, recoveredSession }) => {
      if (!mounted) return;
      setState({ ...loaded, activeSession: null });
      setReadinessInput((prev) => ({
        ...prev,
        consecutiveTrainDays: loaded.settings.consecutiveTrainDays,
      }));
      if (recoveredSession) {
        setPendingRecovery(recoveredSession);
      }
      configureStatusBar(loaded.settings.theme);
      hideSplashSafe();
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist helper
  const commitState = useCallback((updater: (prev: AppStateV4) => AppStateV4) => {
    setState((prev) => {
      const next = updater(prev);
      saveAppState(next).catch(() => {});
      return next;
    });
  }, []);

  // Sync status bar with theme
  useEffect(() => {
    configureStatusBar(state.settings.theme);
  }, [state.settings.theme]);

  // Screen Wake Lock management during active workout
  useEffect(() => {
    const wl = wakeLockRef.current;
    const shouldHold = Boolean(state.activeSession) && state.settings.wakeLockEnabled;
    if (shouldHold) {
      wl.request().catch(() => {});
    } else {
      wl.release().catch(() => {});
    }

    const onVis = () => {
      wl.handleVisibilityChange().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [state.activeSession, state.settings.wakeLockEnabled]);

  // Background-safe absolute timestamp countdown timer (250ms poll + visibility/appStateChange recalc)
  const restEndTs = state.activeSession?.restEndTimestamp ?? null;

  const recalcRest = useCallback(() => {
    if (!restEndTs) {
      setRestRemainingSec(0);
      return;
    }
    const rem = Math.max(0, Math.ceil((restEndTs - Date.now()) / 1000));
    setRestRemainingSec(rem);
    if (rem === 0 && lastFiredEndTsRef.current !== restEndTs) {
      lastFiredEndTsRef.current = restEndTs;
      setRestJustFinished(true);
      triggerHaptic('heavy', state.settings.hapticsEnabled);
      playRestCompleteTone(state.settings.soundEnabled);
      showToast('组间休息结束，准备开始下一组！');
    }
  }, [restEndTs, state.settings.hapticsEnabled, state.settings.soundEnabled, showToast]);

  useEffect(() => {
    if (!restEndTs) {
      setRestRemainingSec(0);
      return;
    }
    setRestJustFinished(false);
    recalcRest();
    const timer = window.setInterval(recalcRest, 250);
    const unsub = subscribeAppResume(recalcRest);
    return () => {
      window.clearInterval(timer);
      unsub();
    };
  }, [restEndTs, recalcRest]);

  const readiness: ReadinessResult = useMemo(
    () =>
      state.activeSession?.readiness ??
      computeReadiness(readinessInput, state.exercises),
    [state.activeSession, readinessInput, state.exercises]
  );

  const buildSessionExercises = useCallback(
    (dayType: DayType, rd: ReadinessResult, compact3Mode: boolean): ExerciseLog[] => {
      let list = state.exercises.filter((e) => e.dayType === dayType);
      if (compact3Mode) {
        list = list.slice(0, 3);
      }
      return list.map((ex) => {
        const swapId = rd.recommendedSwaps[ex.id];
        const effectiveEx =
          (swapId ? state.exercises.find((e) => e.id === swapId) : null) ?? ex;
        if (effectiveEx.progressionType === 'top_backoff') {
          const tb = calcTopBackoffPrescription({
            exercise: effectiveEx,
            workouts: state.workouts,
            barWeightKg: state.settings.barWeightKg,
          });
          const totalSets = Math.max(2, effectiveEx.baseSets + rd.setsAdjustment);
          return {
            exerciseId: effectiveEx.id,
            substitutedFromId: effectiveEx.id !== ex.id ? ex.id : undefined,
            sets: Array.from({ length: totalSets }, (_, idx) => ({
              setNumber: idx + 1,
              type: 'working' as const,
              weightKg: idx === 0 ? tb.topSetWeightKg : tb.backOffWeightKg,
              reps: idx === 0 ? tb.topSetReps : tb.backOffReps,
              rir: Math.max(0, Math.min(4, effectiveEx.targetRir + rd.rirAdjustment)),
              completed: false,
            })),
          };
        }
        const presc = calcNextPrescription({
          exercise: effectiveEx,
          workouts: state.workouts,
          userBodyweightKg: state.userProfile.weightKg,
          readinessStatus: rd.status,
          soreness: readinessInput.soreness,
        });
        return {
          exerciseId: effectiveEx.id,
          substitutedFromId: effectiveEx.id !== ex.id ? ex.id : undefined,
          sets: Array.from({ length: presc.targetSets }, (_, idx) => ({
            setNumber: idx + 1,
            type: 'working' as const,
            weightKg: presc.nextWeightKg,
            addedLoadKg: presc.nextAddedLoadKg,
            reps: presc.targetReps,
            rir: presc.targetRir,
            completed: false,
          })),
        };
      });
    },
    [state.exercises, state.workouts, state.userProfile.weightKg, readinessInput.soreness]
  );

  const handleStartSession = useCallback(
    (dayType: DayType, compact3Mode: boolean = false, overrideReadiness?: ReadinessResult) => {
      const rd = overrideReadiness ?? computeReadiness(readinessInput, state.exercises);
      const exerciseLogs = buildSessionExercises(dayType, rd, compact3Mode);
      const session: ActiveSession = {
        sessionId: `sess_${Date.now()}`,
        dayType,
        startedAt: new Date().toISOString(),
        readiness: rd,
        exerciseLogs,
        restEndTimestamp: null,
        activeExerciseIndex: 0,
        currentWeek: state.settings.currentWeek,
      };
      commitState((prev) => ({ ...prev, activeSession: session }));
      saveActiveSessionSnapshot(session).catch(() => {});
      triggerHaptic('medium', state.settings.hapticsEnabled);
      showToast(compact3Mode ? '已开启 25 分钟精简三动作训练！' : '训练已开始，实时双层防崩溃保护已激活');
    },
    [
      readinessInput,
      state.exercises,
      state.settings.currentWeek,
      state.settings.hapticsEnabled,
      buildSessionExercises,
      commitState,
      showToast,
    ]
  );

  const handleUpdateSession = useCallback(
    (session: ActiveSession) => {
      commitState((prev) => ({ ...prev, activeSession: session }));
      saveActiveSessionSnapshot(session).catch(() => {});
    },
    [commitState]
  );

  const handleCompleteSet = useCallback(
    (exerciseIdx: number, setIdx: number, autoMsg?: string) => {
      const session = state.activeSession;
      if (!session) return;

      const exLog = session.exerciseLogs[exerciseIdx];
      const exDef = state.exercises.find((e) => e.id === exLog?.exerciseId);
      const restSec = exDef?.restSeconds ?? 90;

      const nextLogs = session.exerciseLogs.map((log, eIdx) => {
        if (eIdx !== exerciseIdx) return log;
        return {
          ...log,
          sets: log.sets.map((s, sIdx) =>
            sIdx === setIdx
              ? { ...s, completed: true, completedAt: new Date().toISOString() }
              : s
          ),
        };
      });

      const allSetsInExDone = nextLogs[exerciseIdx].sets.every((s) => s.completed);
      const nextExIdx =
        allSetsInExDone && exerciseIdx + 1 < nextLogs.length ? exerciseIdx + 1 : exerciseIdx;

      const updated: ActiveSession = {
        ...session,
        exerciseLogs: nextLogs,
        activeExerciseIndex: nextExIdx,
        restEndTimestamp: Date.now() + restSec * 1000,
      };

      commitState((prev) => ({ ...prev, activeSession: updated }));
      saveActiveSessionSnapshot(updated).catch(() => {});
      triggerHaptic('medium', state.settings.hapticsEnabled);
      if (autoMsg) {
        showToast(autoMsg);
      } else if (allSetsInExDone) {
        showToast('该动作全部完成！已自动切换至下一动作并开始休息计时');
      }
    },
    [state.activeSession, state.exercises, state.settings.hapticsEnabled, commitState, showToast]
  );

  const handleResetRestTimer = useCallback(
    (seconds: number | null) => {
      const session = state.activeSession;
      if (!session) {
        if (seconds) {
          showToast('请先点击「开始训练」激活休息计时');
        }
        return;
      }
      const nextTs = seconds ? Date.now() + seconds * 1000 : null;
      lastFiredEndTsRef.current = null;
      setRestJustFinished(false);
      handleUpdateSession({ ...session, restEndTimestamp: nextTs });
    },
    [state.activeSession, handleUpdateSession, showToast]
  );

  const handleFinishSession = useCallback(() => {
    const session = state.activeSession;
    if (!session) return;

    let totalVolumeKg = 0;
    let prCount = 0;

    for (const log of session.exerciseLogs) {
      const completed = log.sets.filter((s) => s.type === 'working' && s.completed);
      if (completed.length === 0) continue;

      let prevBestE1rm = 0;
      for (const w of state.workouts) {
        const oldLog = w.exerciseLogs.find((l) => l.exerciseId === log.exerciseId);
        if (!oldLog) continue;
        for (const s of oldLog.sets) {
          if (s.type === 'working' && s.completed) {
            prevBestE1rm = Math.max(prevBestE1rm, calcE1RM(s.weightKg, s.reps).average);
          }
        }
      }

      let curBest = 0;
      for (const s of completed) {
        totalVolumeKg += s.weightKg * s.reps;
        curBest = Math.max(curBest, calcE1RM(s.weightKg, s.reps).average);
      }
      if (prevBestE1rm > 0 && curBest > prevBestE1rm + 0.25) {
        prCount++;
      }
    }

    const finishedLog: WorkoutLog = {
      sessionId: session.sessionId,
      date: todayIsoDate(),
      dayType: session.dayType,
      startedAt: session.startedAt,
      completedAt: new Date().toISOString(),
      readinessStatus: session.readiness.status,
      soreness: readinessInput.soreness,
      painJoints: session.readiness.painJoints,
      exerciseLogs: session.exerciseLogs,
      totalVolumeKg: Math.round(totalVolumeKg),
      prCount,
    };

    const nextConsecutive = (state.settings.consecutiveTrainDays + 1) % 5;

    commitState((prev) => ({
      ...prev,
      activeSession: null,
      workouts: [...prev.workouts, finishedLog],
      settings: {
        ...prev.settings,
        consecutiveTrainDays: nextConsecutive,
        nextDayType: NEXT_DAY_MAP[session.dayType],
      },
    }));
    saveActiveSessionSnapshot(null).catch(() => {});
    setRestRemainingSec(0);
    setRestJustFinished(false);
    triggerHaptic(prCount > 0 ? 'success' : 'heavy', state.settings.hapticsEnabled);
    showToast(
      prCount > 0
        ? `训练完成！总容量 ${Math.round(totalVolumeKg)}kg，刷新 ${prCount} 项 PR！`
        : `训练完成！总容量 ${Math.round(totalVolumeKg)}kg，已计入 4-on-1-off 周期`
    );
    setActiveTab('progress');
  }, [
    state.activeSession,
    state.workouts,
    state.settings.consecutiveTrainDays,
    state.settings.hapticsEnabled,
    readinessInput.soreness,
    commitState,
    showToast,
  ]);

  const handleUpdateTodayNutrition = useCallback(
    (patch: Partial<NutritionDayLog>) => {
      const today = todayIsoDate();
      commitState((prev) => {
        const idx = prev.nutritionLogs.findIndex((n) => n.date === today);
        if (idx >= 0) {
          const nextLogs = [...prev.nutritionLogs];
          nextLogs[idx] = { ...nextLogs[idx], ...patch };
          return { ...prev, nutritionLogs: nextLogs };
        }
        const latest = prev.nutritionLogs[prev.nutritionLogs.length - 1];
        const fresh: NutritionDayLog = {
          date: today,
          isTrainingDay: latest?.isTrainingDay ?? true,
          proteinG: latest?.proteinG ?? 145,
          caloriesKcal: latest?.caloriesKcal ?? 2280,
          leafyGreensG: latest?.leafyGreensG ?? 300,
          fishServing: false,
          calciumSeparated: true,
          vitCWithBeef: true,
          iodineSource: true,
          sodiumControlled: true,
          steps: 8600,
          sleepHours: 7.8,
          ...patch,
        };
        return { ...prev, nutritionLogs: [...prev.nutritionLogs, fresh] };
      });
      triggerHaptic('light', state.settings.hapticsEnabled);
    },
    [commitState, state.settings.hapticsEnabled]
  );

  const handleAddWaistMetric = useCallback(
    (waistCm: number) => {
      const today = todayIsoDate();
      commitState((prev) => {
        const filtered = prev.bodyMetrics.filter((m) => m.date !== today);
        return {
          ...prev,
          bodyMetrics: [...filtered, { date: today, waistCm, weightKg: prev.userProfile.weightKg }],
        };
      });
      triggerHaptic('success', state.settings.hapticsEnabled);
      showToast(`已记录今日空腹腰围 ${waistCm} cm`);
    },
    [commitState, state.settings.hapticsEnabled, showToast]
  );

  const handleSaveCustomVideo = useCallback(
    (exerciseId: string, url: string | undefined) => {
      commitState((prev) => ({
        ...prev,
        exercises: prev.exercises.map((ex) =>
          ex.id === exerciseId ? { ...ex, customVideoUrl: url } : ex
        ),
      }));
      showToast(url ? '已置顶个人视频链接' : '已恢复默认权威搜索链接');
    },
    [commitState, showToast]
  );

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      commitState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [commitState]
  );

  const handleUpdateProfile = useCallback(
    (patch: Partial<AppStateV4['userProfile']>) => {
      commitState((prev) => ({
        ...prev,
        userProfile: { ...prev.userProfile, ...patch },
      }));
    },
    [commitState]
  );

  const handleImportState = useCallback(
    (imported: AppStateV4) => {
      commitState(() => imported);
      showToast('备份已通过校验并成功恢复（schemaVersion: 4）');
    },
    [commitState, showToast]
  );

  const recoveredCompletedSets = pendingRecovery
    ? pendingRecovery.exerciseLogs.reduce(
        (sum, l) => sum + l.sets.filter((s) => s.completed).length,
        0
      )
    : 0;

  const isLightMode = state.settings.theme === 'light_high_contrast';

  const bgVariant =
    activeTab === 'exercises' && selectedExerciseId
      ? 'detail'
      : activeTab === 'progress'
        ? 'progress'
        : activeTab === 'nutrition'
          ? 'nutrition'
          : activeTab === 'search'
            ? 'search'
            : 'workout';

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden ${
        isLightMode ? 'theme-light' : 'text-white'
      }`}
    >
      <AuroraBackground variant={bgVariant} lightMode={isLightMode} />

      {/* Main Mobile Viewport Container */}
      <main
        className="relative z-10 mx-auto min-h-screen max-w-[460px] px-4"
        style={{ paddingTop: 'max(14px, env(safe-area-inset-top))' }}
      >
        {activeTab === 'workout' && (
          <WorkoutView
            state={state}
            activeSession={state.activeSession}
            readiness={readiness}
            restRemainingSec={restRemainingSec}
            restJustFinished={restJustFinished}
            onStartSession={(dt, compact) => handleStartSession(dt, compact)}
            onUpdateSession={handleUpdateSession}
            onCompleteSet={handleCompleteSet}
            onFinishSession={handleFinishSession}
            onOpenExerciseDetail={(id) => {
              setSelectedExerciseId(id);
              setActiveTab('exercises');
            }}
            onOpenDiagnosis={() => setActiveTab('search')}
            onOpenNutrition={() => setActiveTab('nutrition')}
            onResetRestTimer={handleResetRestTimer}
            onSelectPlanTemplate={(tpl) => {
              if (tpl === '4on_1off_locked') {
                commitState((prev) => applyTrainingPlanReset(prev, LOCKED_4ON_1OFF_PLAN));
                showToast('已无损激活：增肌增力最终锁定版（背/胸/腿/肩臂/休）');
              } else {
                commitState((prev) => {
                  const customUrlMap = new Map(
                    prev.exercises
                      .filter((e) => e.customVideoUrl)
                      .map((e) => [e.id, e.customVideoUrl!])
                  );
                  const legacyExercises = DEFAULT_EXERCISES.map((ex) =>
                    customUrlMap.has(ex.id)
                      ? { ...ex, customVideoUrl: customUrlMap.get(ex.id) }
                      : ex
                  );
                  return {
                    ...prev,
                    exercises: legacyExercises,
                    settings: {
                      ...prev.settings,
                      planTemplate: tpl,
                      nextDayType: tpl === 'upper_lower' ? 'upper' : 'push',
                    },
                  };
                });
                showToast('已切换训练计划模板（历史记录 100% 保留）');
              }
            }}
            onSelectNextDayType={(dt) => handleUpdateSettings({ nextDayType: dt })}
          />
        )}

        {activeTab === 'exercises' && (
          <ExercisesView
            state={state}
            selectedExerciseId={selectedExerciseId}
            muscleFilter={muscleFilter}
            onSelectExercise={(id) => setSelectedExerciseId(id)}
            onClearMuscleFilter={() => setMuscleFilter(null)}
            onSetMuscleFilter={(m) => setMuscleFilter(m)}
            onSaveCustomVideo={handleSaveCustomVideo}
            onSwapInWorkout={(fromId, toId) => {
              if (!state.activeSession) return;
              const nextLogs = state.activeSession.exerciseLogs.map((l) =>
                l.exerciseId === fromId
                  ? { ...l, substitutedFromId: fromId, exerciseId: toId }
                  : l
              );
              handleUpdateSession({ ...state.activeSession, exerciseLogs: nextLogs });
              showToast('已替换本次训练中的关节友好动作');
            }}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            state={state}
            onAddWaistMetric={handleAddWaistMetric}
            onImportState={handleImportState}
            onUpdateSettings={handleUpdateSettings}
            onUpdateProfile={handleUpdateProfile}
            onNotify={showToast}
          />
        )}

        {activeTab === 'nutrition' && (
          <NutritionView
            state={state}
            onUpdateTodayNutrition={handleUpdateTodayNutrition}
            onUpdateBodyStats={(weightKg, waistCm) => {
              handleUpdateProfile({ weightKg });
              handleAddWaistMetric(waistCm);
              showToast(`已更新体重 ${weightKg}kg / 腰围 ${waistCm}cm，已自动重算饮食目标！`);
            }}
          />
        )}

        {activeTab === 'search' && (
          <SearchDiagnoseView
            state={state}
            readinessInput={readinessInput}
            onChangeReadinessInput={setReadinessInput}
            onApplyReadinessAndStart={(rd, compact) => {
              if (rd.status === 'REST_SHIFT') {
                showToast('已连续训练 4 天，建议今日执行休息日食谱与恢复步行！');
                setActiveTab('nutrition');
                return;
              }
              handleStartSession(state.settings.nextDayType, Boolean(compact), rd);
              setActiveTab('workout');
            }}
            onSelectExercise={(id) => {
              setSelectedExerciseId(id);
              setActiveTab('exercises');
            }}
            onOpenNutrition={() => setActiveTab('nutrition')}
          />
        )}
      </main>

      {/* Inset Floating Liquid Glass Bottom Nav + Detached Search Orb */}
      <BottomNav
        activeTab={activeTab}
        onSelect={(tab) => {
          triggerHaptic('light', state.settings.hapticsEnabled);
          setActiveTab(tab);
        }}
        hasActiveRest={restRemainingSec > 0}
      />

      {/* Crash Recovery Dialog (Spec §3.3) */}
      {pendingRecovery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5 backdrop-blur-md">
          <div className="glass-card w-full max-w-[380px] p-5">
            <div className="flex items-center gap-2 text-cyan-300">
              <RotateCcw className="h-5 w-5" />
              <h2 className="text-lg font-bold text-white">检测到未完结的训练会话</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-200">
              已从本地双层存储（localStorage + IndexedDB）找回上次中断的训练记录，保留已录{' '}
              <strong className="text-cyan-300">{recoveredCompletedSets} 组</strong>
              {pendingRecovery.restEndTimestamp ? ' 与后台安全休息倒计时' : ''}。
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  commitState((prev) => ({ ...prev, activeSession: pendingRecovery }));
                  setPendingRecovery(null);
                  setActiveTab('workout');
                  showToast('已恢复上次训练进度与计时器');
                }}
                className="cta-complete-set min-h-[48px] flex-1 text-sm font-bold text-white"
              >
                恢复上次训练
              </button>
              <button
                type="button"
                onClick={() => {
                  saveActiveSessionSnapshot(null).catch(() => {});
                  commitState((prev) => ({ ...prev, activeSession: null }));
                  setPendingRecovery(null);
                  showToast('已归档放弃未完结会话');
                }}
                className="glass-pill min-h-[48px] px-4 text-xs font-semibold text-slate-200"
              >
                归档放弃
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Glass Toast */}
      {toastMsg && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 top-4 z-50 mx-auto flex max-w-[420px] justify-center px-4"
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
          <div className="glass-pill flex items-center gap-2 border-cyan-300/45 bg-slate-950/75 px-4 py-2.5 text-xs font-medium text-white shadow-2xl">
            <Sparkles className="h-4 w-4 shrink-0 text-cyan-300" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
