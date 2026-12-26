import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Download,
  Dumbbell,
  Edit3,
  FileSpreadsheet,
  Info,
  Moon,
  Settings2,
  Share2,
  ShieldCheck,
  Sun,
  Trophy,
  Upload,
} from 'lucide-react';
import {
  GlowingRingSvg,
  MultiE1rmChartSvg,
  SparklineCurveSvg,
  VolumeBarsSvg,
} from '../components/ChartsSvg';
import { ModalPortal } from '../components/ModalPortal';
import { OneRmCalculatorModal } from '../components/OneRmCalculatorModal';
import {
  calcE1RM,
  calcWeeklyMuscleVolume,
  compute10DayReview,
  evaluateDeloadTriggers,
} from '../engine/algorithms';
import { exportFileOffline, shareTextOrBackup, triggerHaptic } from '../services/native';
import {
  buildExportJson,
  buildNutritionCsv,
  buildWorkoutsCsv,
  parseAndDiffImport,
  type ImportDiffPreview,
} from '../services/storage';
import type { AppSettings, AppStateV4, UserProfile } from '../types/schema';

interface ProgressViewProps {
  state: AppStateV4;
  onAddWaistMetric: (waistCm: number, weightKg?: number) => void;
  onImportState: (newState: AppStateV4) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onNotify: (msg: string) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  state,
  onAddWaistMetric,
  onImportState,
  onUpdateSettings,
  onUpdateProfile,
  onNotify,
}) => {
  const [range, setRange] = useState<'30d' | '90d' | 'all'>('30d');
  const [showDataDrawer, setShowDataDrawer] = useState(false);
  const [showOneRmModal, setShowOneRmModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showWaistInput, setShowWaistInput] = useState(false);
  const [waistDraft, setWaistDraft] = useState(
    String(state.bodyMetrics[state.bodyMetrics.length - 1]?.waistCm ?? 81.2)
  );
  const [importPreview, setImportPreview] = useState<ImportDiffPreview | null>(null);
  const [lastExportHash, setLastExportHash] = useState<string | null>(null);

  const [profileDraft, setProfileDraft] = useState({
    weightKg: String(state.userProfile.weightKg),
    proteinMin: String(state.userProfile.proteinTargetG[0]),
    proteinMax: String(state.userProfile.proteinTargetG[1]),
    trainKcalMin: String(state.userProfile.trainKcalTarget[0]),
    trainKcalMax: String(state.userProfile.trainKcalTarget[1]),
    restKcal: String(state.userProfile.restKcalTarget),
    barWeightKg: String(state.settings.barWeightKg),
    currentWeek: String(state.settings.currentWeek),
    consecutiveTrainDays: String(state.settings.consecutiveTrainDays),
  });

  const openProfileModal = () => {
    setProfileDraft({
      weightKg: String(state.userProfile.weightKg),
      proteinMin: String(state.userProfile.proteinTargetG[0]),
      proteinMax: String(state.userProfile.proteinTargetG[1]),
      trainKcalMin: String(state.userProfile.trainKcalTarget[0]),
      trainKcalMax: String(state.userProfile.trainKcalTarget[1]),
      restKcal: String(state.userProfile.restKcalTarget),
      barWeightKg: String(state.settings.barWeightKg),
      currentWeek: String(state.settings.currentWeek),
      consecutiveTrainDays: String(state.settings.consecutiveTrainDays),
    });
    setShowProfileModal(true);
  };

  const handleSaveProfile = () => {
    const w = Math.max(30, Number((parseFloat(profileDraft.weightKg) || 74).toFixed(1)));
    const pMin = Math.max(50, Math.round(parseFloat(profileDraft.proteinMin) || 143));
    const pMax = Math.max(pMin, Math.round(parseFloat(profileDraft.proteinMax) || 149));
    const kMin = Math.max(1200, Math.round(parseFloat(profileDraft.trainKcalMin) || 2280));
    const kMax = Math.max(kMin, Math.round(parseFloat(profileDraft.trainKcalMax) || 2380));
    const rKcal = Math.max(1200, Math.round(parseFloat(profileDraft.restKcal) || 1960));
    const barW = Math.max(5, Number((parseFloat(profileDraft.barWeightKg) || 20).toFixed(1)));
    const wk = Math.min(6, Math.max(1, parseInt(profileDraft.currentWeek, 10) || 1));
    const streak = Math.min(4, Math.max(0, parseInt(profileDraft.consecutiveTrainDays, 10) || 0));

    onUpdateProfile({
      weightKg: w,
      proteinTargetG: [pMin, pMax],
      trainKcalTarget: [kMin, kMax],
      restKcalTarget: rKcal,
    });
    onUpdateSettings({
      barWeightKg: barW,
      currentWeek: wk,
      consecutiveTrainDays: streak,
    });
    setShowProfileModal(false);
    onNotify('个人基线与周期参数已更新');
  };

  const nowMs = Date.now();

  const filteredWorkouts = useMemo(() => {
    if (range === 'all') return state.workouts;
    const days = range === '30d' ? 30 : 90;
    const cutoff = nowMs - days * 86400_000;
    return state.workouts.filter((w) => Date.parse(`${w.date}T12:00:00Z`) >= cutoff);
  }, [state.workouts, range, nowMs]);

  const coreSeries = useMemo(() => {
    const collect = (id: string, fallback: number[]) => {
      const vals: number[] = [];
      for (const w of filteredWorkouts) {
        const log = w.exerciseLogs.find((l) => l.exerciseId === id);
        if (!log) continue;
        const best = Math.max(
          ...log.sets
            .filter((s) => s.type === 'working' && s.completed)
            .map((s) => calcE1RM(s.weightKg, s.reps).average),
          0
        );
        if (best > 0) vals.push(Number(best.toFixed(1)));
      }
      return vals.length >= 2 ? vals.slice(-6) : fallback;
    };

    const bench = collect('barbell_bench_press', [86.0, 88.0, 90.5, 92.5]);
    const squat = collect('barbell_back_squat', [106.0, 109.0, 112.5, 115.0]);
    const pull = collect('weighted_pullup', [88.0, 90.0, 92.0, 95.0]);

    const latestPullLog = [...filteredWorkouts]
      .reverse()
      .flatMap((w) => w.exerciseLogs)
      .find((l) => l.exerciseId === 'weighted_pullup');
    const latestPullAdded =
      latestPullLog?.sets.find((s) => s.completed)?.addedLoadKg ?? 12.5;

    const labels =
      filteredWorkouts.length >= 4
        ? [
            filteredWorkouts[0].date.slice(5),
            filteredWorkouts[Math.floor(filteredWorkouts.length / 3)].date.slice(5),
            filteredWorkouts[Math.floor((filteredWorkouts.length * 2) / 3)].date.slice(5),
            filteredWorkouts[filteredWorkouts.length - 1].date.slice(5),
          ]
        : ['11-01', '11-10', '11-20', '11-30'];

    return {
      labels,
      bench,
      squat,
      pull,
      latestBench: bench[bench.length - 1] ?? 92.5,
      latestSquat: squat[squat.length - 1] ?? 115.0,
      latestPullAdded,
    };
  }, [filteredWorkouts]);

  const waistValues = useMemo(
    () => state.bodyMetrics.map((m) => m.waistCm),
    [state.bodyMetrics]
  );
  const latestWaist = waistValues[waistValues.length - 1] ?? 81.2;
  const waistDelta =
    waistValues.length >= 2
      ? Number((latestWaist - waistValues[Math.max(0, waistValues.length - 4)]).toFixed(1))
      : -0.6;

  const completedIn30 = useMemo(() => {
    const cutoff = nowMs - 30 * 86400_000;
    return state.workouts.filter((w) => Date.parse(`${w.date}T12:00:00Z`) >= cutoff).length;
  }, [state.workouts, nowMs]);
  const completionPct = Math.min(100, Math.round((completedIn30 / 24) * 100));
  const totalPrs = useMemo(
    () => state.workouts.reduce((sum, w) => sum + (w.prCount || 0), 0),
    [state.workouts]
  );

  const weeklyVolume = useMemo(
    () => calcWeeklyMuscleVolume(state.workouts, state.exercises, nowMs),
    [state.workouts, state.exercises, nowMs]
  );

  const review10d = useMemo(
    () =>
      compute10DayReview({
        bodyMetrics: state.bodyMetrics,
        workouts: state.workouts,
        nutritionLogs: state.nutritionLogs,
        proteinMinTargetG: state.userProfile.proteinTargetG[0],
        referenceTimeMs: nowMs,
      }),
    [state.bodyMetrics, state.workouts, state.nutritionLogs, state.userProfile.proteinTargetG, nowMs]
  );

  const deloadEval = useMemo(() => {
    const last7Cutoff = nowMs - 7 * 86400_000;
    const redDays = state.workouts.filter(
      (w) => Date.parse(`${w.date}T12:00:00Z`) >= last7Cutoff && w.readinessStatus === 'RED'
    ).length;
    const recentNut = state.nutritionLogs.slice(-7);
    const avgSleep =
      recentNut.length > 0
        ? recentNut.reduce((s, n) => s + n.sleepHours, 0) / recentNut.length
        : 7.5;
    const painReports = state.workouts
      .slice(-10)
      .filter((w) => (w.painJoints?.length ?? 0) > 0).length;

    return evaluateDeloadTriggers({
      currentWeek: state.settings.currentWeek,
      coreE1rmDropStreak: 0,
      redDaysLast7: redDays,
      avgSleepLast7: avgSleep,
      painReportsLast10: painReports,
      rirDriftLast10: 0,
    });
  }, [state.workouts, state.nutritionLogs, state.settings.currentWeek, nowMs]);

  const cycleSlots = useMemo(() => {
    const seq = ['推', '拉', '腿', '上肢', '休'] as const;
    return Array.from({ length: 25 }, (_, i) => {
      const label = seq[i % 5];
      const isRest = label === '休';
      const done = i < Math.min(25, Math.max(20, completedIn30 + 3));
      return { idx: i, label, isRest, done };
    });
  }, [completedIn30]);

  const handleExportJson = async () => {
    const json = await buildExportJson(state);
    const parsed = JSON.parse(json) as { sha256: string };
    setLastExportHash(parsed.sha256);
    const filename = `FitForge-Pro-v3-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const res = await exportFileOffline(filename, json, 'application/json');
    triggerHaptic('success', state.settings.hapticsEnabled);
    onNotify(
      res.method === 'native_documents'
        ? `已离线保存至 Documents/FitForgePro/${filename}`
        : `已导出备份 ${filename}（含 SHA-256 校验和）`
    );
  };

  const handleExportCsv = async (kind: 'workouts' | 'nutrition') => {
    const csv = kind === 'workouts' ? buildWorkoutsCsv(state) : buildNutritionCsv(state);
    const filename = `FitForge-${kind}-${new Date().toISOString().slice(0, 10)}.csv`;
    await exportFileOffline(filename, csv, 'text/csv;charset=utf-8');
    triggerHaptic('light', state.settings.hapticsEnabled);
    onNotify(`已导出 ${filename}`);
  };

  const handleShareReview = async () => {
    const report = [
      '【FitForge Pro v3.0 · 10 日重塑复盘报告】',
      `• 空腹腰围：${latestWaist} cm（10 日变化 ${review10d.waistChangeCm >= 0 ? '+' : ''}${review10d.waistChangeCm} cm）`,
      `• 四大复合 e1RM 环比：${review10d.coreE1rmChangePct >= 0 ? '+' : ''}${review10d.coreE1rmChangePct}%`,
      `• 蛋白质达成率：${review10d.proteinAdherencePct}%`,
      `• 训练完成率：${review10d.workoutCompletionPct}% · 平均睡眠 ${review10d.avgSleepHours}h`,
      `• 决策建议：${review10d.recommendationZh}`,
    ].join('\n');
    const res = await shareTextOrBackup('FitForge Pro 10日复盘报告', report);
    onNotify(res === 'shared' ? '已调起系统分享' : '复盘报告已复制到剪贴板');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const preview = await parseAndDiffImport(text, state);
    setImportPreview(preview);
    e.target.value = '';
  };

  return (
    <div className="space-y-4 pb-36">
      {/* Header */}
      <header className="flex items-start justify-between gap-2 pt-1">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Dumbbell className="h-3.5 w-3.5 text-cyan-300" />
            <span>FitForge Pro</span>
          </div>
          <h1 className="mt-0.5 text-[26px] font-bold leading-tight text-white">进度数据</h1>
          <button
            type="button"
            onClick={openProfileModal}
            className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-cyan-200"
          >
            <span>
              {state.userProfile.weightKg}kg · W{state.settings.currentWeek} · 练四休一
            </span>
            <Edit3 className="h-3 w-3" />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOneRmModal(true)}
            className="glass-pill inline-flex h-11 items-center gap-1.5 px-3 text-xs font-semibold text-amber-100 active:scale-95"
          >
            <Calculator className="h-4 w-4 text-amber-300" />
            1RM
          </button>
          <button
            type="button"
            onClick={() => setShowDataDrawer(true)}
            aria-label="数据备份、迁移与设置"
            className="glass-pill flex h-11 w-11 items-center justify-center text-white active:scale-95"
          >
            <Settings2 className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Time Range Segmented Pill */}
      <div className="glass-pill flex items-center p-1">
        {(
          [
            { id: '30d', label: '30天' },
            { id: '90d', label: '90天' },
            { id: 'all', label: '全部' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setRange(item.id)}
            className={`min-h-[36px] flex-1 rounded-full text-xs font-semibold transition ${
              range === item.id ? 'glass-nav-active text-white' : 'text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Core Exercises e1RM Multi-Line SVG Curve Card */}
      <section className="glass-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-[15px] font-bold text-white">核心力量趋势（推算极限 1RM）</h2>
              <Info className="h-3.5 w-3.5 text-cyan-300/80" />
            </div>
            <p className="mt-0.5 text-[11px] text-slate-300">
              根据平时举的重量和次数推算单次最大重量，曲线向上 = 力量在涨
            </p>
          </div>
          <div className="tabular-nums flex flex-wrap items-center gap-1 text-[10px] font-semibold">
            <span className="rounded-md bg-blue-500/75 px-2 py-0.5 text-white">
              卧推 {coreSeries.latestBench}kg ↑
            </span>
            <span className="rounded-md bg-orange-500/80 px-2 py-0.5 text-white">
              深蹲 {coreSeries.latestSquat}kg ↑
            </span>
            <span className="rounded-md bg-emerald-500/75 px-2 py-0.5 text-white">
              引体 +{coreSeries.latestPullAdded}kg ↑
            </span>
          </div>
        </div>
        <div className="mt-2">
          <MultiE1rmChartSvg
            labels={coreSeries.labels}
            bench={coreSeries.bench}
            squat={coreSeries.squat}
            pullup={coreSeries.pull}
          />
        </div>
      </section>

      {/* Dual Metric Cards: Fasting Waistline + Workout Completion Rate Ring */}
      <section className="grid grid-cols-2 gap-3">
        <div className="glass-card flex flex-col justify-between p-3.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[13px] font-semibold text-white">空腹腰围</span>
            <button
              type="button"
              onClick={() => setShowWaistInput((v) => !v)}
              className="rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-cyan-200"
            >
              +记录
            </button>
          </div>
          <p className="mt-0.5 text-[10px] text-slate-300/85">减脂最准指标，早起空腹量</p>
          <div className="tabular-nums mt-1 flex items-baseline gap-1">
            <span className="text-[24px] font-bold leading-none text-white">{latestWaist}</span>
            <span className="text-xs text-slate-300">cm</span>
          </div>
          <div className="my-1">
            <SparklineCurveSvg
              values={waistValues}
              colorStart="#38bdf8"
              colorEnd="#67e8f9"
              height={46}
            />
          </div>
          <div className="tabular-nums text-[11px] text-slate-200/85">
            {waistDelta <= 0 ? '↘' : '↗'} 较两周前 {waistDelta > 0 ? `+${waistDelta}` : waistDelta}cm
          </div>

          {showWaistInput && (
            <div className="mt-2 flex gap-1.5">
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={waistDraft}
                onChange={(e) => setWaistDraft(e.target.value)}
                className="tabular-nums min-w-0 flex-1 rounded-lg border border-white/25 bg-black/30 px-2 py-1 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  const val = parseFloat(waistDraft);
                  if (Number.isFinite(val) && val > 40 && val < 150) {
                    onAddWaistMetric(val);
                    setShowWaistInput(false);
                  }
                }}
                className="shrink-0 rounded-lg bg-cyan-400 px-2.5 text-xs font-bold text-slate-950"
              >
                存
              </button>
            </div>
          )}
        </div>

        <div className="glass-card flex flex-col items-center justify-between p-3.5">
          <div className="w-full text-left">
            <div className="text-[13px] font-semibold text-white">本月出勤率</div>
            <p className="mt-0.5 text-[10px] text-slate-300/85">30天计划共24练</p>
          </div>
          <div className="my-1">
            <GlowingRingSvg
              value={completionPct}
              max={100}
              size={94}
              strokeWidth={8}
              variant="completion"
              centerTop={`${completionPct}%`}
            />
          </div>
          <div className="tabular-nums flex items-center gap-1 text-[11px] text-slate-200/90">
            <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300" />
            <span>已完成 {completedIn30} / 24 练</span>
          </div>
        </div>
      </section>

      {/* 4-on-1-off 30-Day Cycle Heatmap Card */}
      <section className="glass-card p-4">
        <div>
          <h2 className="text-[15px] font-bold text-white">练四休一打卡日历</h2>
          <p className="mt-0.5 text-[11px] text-slate-300">
            连续练 4 天（推/拉/腿/上肢）后强制休 1 天，绿色越多越稳定
          </p>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {cycleSlots.map((slot) => (
            <div
              key={slot.idx}
              className={`flex h-9 items-center justify-center rounded-xl border text-xs font-semibold ${
                slot.isRest
                  ? 'border-white/20 bg-white/10 text-slate-300'
                  : slot.done
                    ? 'border-emerald-300/60 bg-emerald-400/35 text-white shadow-[0_0_12px_rgba(52,211,153,0.28)]'
                    : 'border-white/15 bg-white/8 text-slate-400'
              }`}
            >
              {slot.label}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-200/90">
          <Trophy className="h-4 w-4 text-amber-300" />
          <span>
            已连续完成 {Math.max(1, Math.floor(completedIn30 / 4))} 个小周期 · 刷新 {totalPrs} 次个人纪录
          </span>
        </div>
      </section>

      {/* Weekly Muscle Group Volume Bars */}
      <section className="glass-card p-4">
        <div className="mb-3">
          <h2 className="text-[15px] font-bold text-white">本周各部位练了多少组</h2>
          <p className="mt-0.5 text-[11px] text-slate-300">
            帮你看每个部位是练少了、刚刚好还是练超量（主发力算 1 组，辅助带到算 0.5 组）
          </p>
        </div>
        <VolumeBarsSvg stats={Object.values(weeklyVolume.byGroup)} />
      </section>

      {/* 10-Day Review + Deload Self-Check Card */}
      <section className="glass-card p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-bold text-white">每 10 天效果复盘与加减餐建议</h2>
            <p className="mt-0.5 text-[11px] text-slate-300">
              每两轮「练四休一」自动对照腰围和力量，告诉你下周该加饭还是保持
            </p>
          </div>
          <button
            type="button"
            onClick={handleShareReview}
            className="glass-pill inline-flex min-h-[34px] shrink-0 items-center gap-1.5 px-3 text-xs font-semibold text-cyan-200"
          >
            <Share2 className="h-3.5 w-3.5" />
            分享
          </button>
        </div>

        <div className="tabular-nums mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="glass-subcard p-2.5">
            <div className="text-[11px] text-slate-300">10天腰围</div>
            <div className="mt-0.5 text-sm font-bold text-cyan-200">
              {review10d.waistChangeCm > 0 ? `+${review10d.waistChangeCm}` : review10d.waistChangeCm}cm
            </div>
          </div>
          <div className="glass-subcard p-2.5">
            <div className="text-[11px] text-slate-300">力量变化</div>
            <div className="mt-0.5 text-sm font-bold text-emerald-300">
              {review10d.coreE1rmChangePct >= 0 ? '+' : ''}
              {review10d.coreE1rmChangePct}%
            </div>
          </div>
          <div className="glass-subcard p-2.5">
            <div className="text-[11px] text-slate-300">蛋白达标</div>
            <div className="mt-0.5 text-sm font-bold text-white">
              {review10d.proteinAdherencePct}%
            </div>
          </div>
        </div>

        <p className="mt-3 rounded-2xl border border-cyan-300/30 bg-cyan-500/12 p-3 text-xs leading-relaxed text-cyan-50">
          💡 {review10d.recommendationZh}
        </p>

        <div className="mt-3 border-t border-white/12 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white">
              疲劳自检与恢复周提醒（第 {state.settings.currentWeek}/6 周）
            </span>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                deloadEval.shouldDeload
                  ? 'bg-amber-500/25 text-amber-200'
                  : 'bg-emerald-500/20 text-emerald-200'
              }`}
            >
              {deloadEval.shouldDeload ? '建议本周减量恢复' : '身体恢复良好'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-300">
            连续练 5 周后第 6 周自动降量防受伤；勾选下面 3 项确认是否已恢复：
          </p>
          <div className="mt-2.5 space-y-1.5">
            {deloadEval.selfCheckQuestions.map((q, idx) => {
              const checked = state.settings.deloadSelfCheck[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const next: [boolean, boolean, boolean] = [...state.settings.deloadSelfCheck];
                    next[idx] = !next[idx];
                    onUpdateSettings({ deloadSelfCheck: next });
                  }}
                  className="flex w-full items-center gap-2 rounded-xl bg-white/6 px-3 py-2 text-left text-xs text-slate-200"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      checked
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : 'border-white/30'
                    }`}
                  >
                    {checked ? '✓' : ''}
                  </span>
                  <span>{q}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Edit Personal Baseline & Cycle Modal (Portal z-[999]) */}
      <ModalPortal
        open={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        title="修改个人基线与训练周期"
        subtitle="体重、蛋白/热量目标、杠铃空杆与当前训练周均可自定义"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { key: 'weightKg', label: '当前体重 (kg)' },
                { key: 'barWeightKg', label: '杠铃空杆重量 (kg)' },
                { key: 'proteinMin', label: '蛋白下限 (g)' },
                { key: 'proteinMax', label: '蛋白上限 (g)' },
                { key: 'trainKcalMin', label: '训练日热量下限' },
                { key: 'trainKcalMax', label: '训练日热量上限' },
                { key: 'restKcal', label: '休息日热量目标' },
                { key: 'currentWeek', label: '当前训练周 (1~6)' },
              ] as const
            ).map((f) => (
              <div key={f.key} className="glass-subcard p-2.5">
                <label className="block text-[11px] text-slate-300">{f.label}</label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={profileDraft[f.key]}
                  onChange={(e) =>
                    setProfileDraft((prev) => ({ ...prev, [f.key]: e.target.value }))
                  }
                  className="tabular-nums mt-1 w-full bg-transparent text-base font-bold text-white focus:outline-none"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveProfile}
            className="cta-complete-set w-full text-sm font-bold text-white"
          >
            保存基线设置
          </button>
        </div>
      </ModalPortal>

      {/* Backup, Import/Diff, Schema Migration & Settings Drawer (Portal z-[999]) */}
      <ModalPortal
        open={showDataDrawer}
        onClose={() => {
          setShowDataDrawer(false);
          setImportPreview(null);
        }}
        title="备份导出 · Schema v3 与设置"
        subtitle="离线导出 JSON/CSV、v2→v3 迁移与系统偏好"
      >
        <div className="space-y-4">
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setShowDataDrawer(false);
                openProfileModal();
              }}
              className="glass-subcard flex min-h-[46px] w-full items-center justify-between px-3.5 text-xs font-semibold text-white"
            >
              <span>修改体重 / 热量蛋白目标 / 当前训练周</span>
              <Edit3 className="h-4 w-4 text-cyan-300" />
            </button>

            <div className="glass-subcard flex items-center justify-between p-3">
              <div className="flex items-center gap-2 text-xs text-white">
                {state.settings.theme === 'liquid_glass' ? (
                  <Moon className="h-4 w-4 text-cyan-300" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-400" />
                )}
                <span>视觉风格（默认高透液态玻璃）</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    theme:
                      state.settings.theme === 'liquid_glass'
                        ? 'light_high_contrast'
                        : 'liquid_glass',
                  })
                }
                className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white"
              >
                {state.settings.theme === 'liquid_glass' ? '液态玻璃' : '高对比浅色'}
              </button>
            </div>

            <div className="glass-subcard flex items-center justify-between p-3 text-xs">
              <span className="text-white">训练中屏幕常亮 (Wake Lock)</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ wakeLockEnabled: !state.settings.wakeLockEnabled })
                }
                className={`rounded-full px-3 py-1 font-semibold ${
                  state.settings.wakeLockEnabled
                    ? 'bg-emerald-500/30 text-emerald-100'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {state.settings.wakeLockEnabled ? '已开启' : '已关闭'}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">
              离线数据导出（schemaVersion: 3 + SHA-256 校验）
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/50 bg-cyan-500/20 text-sm font-semibold text-white"
            >
              <Download className="h-4 w-4" />
              导出全量 JSON 备份 (v3)
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleExportCsv('workouts')}
                className="glass-subcard flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-semibold text-white"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-300" />
                训练记录 CSV
              </button>
              <button
                type="button"
                onClick={() => handleExportCsv('nutrition')}
                className="glass-subcard flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-semibold text-white"
              >
                <FileSpreadsheet className="h-4 w-4 text-orange-300" />
                饮食打卡 CSV
              </button>
            </div>
            {lastExportHash && (
              <div className="break-all rounded-xl bg-black/30 p-2 text-[10px] text-slate-300">
                SHA-256: {lastExportHash}
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-white/12 pt-4">
            <div className="text-xs font-semibold text-slate-300">
              导入备份 / v2 → v3 无损迁移
            </div>
            <label className="glass-subcard flex min-h-[48px] cursor-pointer items-center justify-center gap-2 text-sm font-semibold text-white">
              <Upload className="h-4 w-4 text-cyan-300" />
              <span>选择 JSON 备份文件（先校验并预览差异）</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>

            {importPreview && (
              <div className="rounded-2xl border border-white/20 bg-black/35 p-3 text-xs">
                {importPreview.valid && importPreview.summary && importPreview.candidateState ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                      <ShieldCheck className="h-4 w-4" />
                      Schema v4 校验通过
                      {importPreview.migratedFromLegacy && '（已自动执行旧版本→v4 无损迁移）'}
                    </div>
                    <div className="tabular-nums text-slate-200">
                      训练记录：{importPreview.summary.workoutsCount} 条（Δ{' '}
                      {importPreview.summary.workoutsDelta >= 0 ? '+' : ''}
                      {importPreview.summary.workoutsDelta}）
                      <br />
                      饮食记录：{importPreview.summary.nutritionCount} 条（Δ{' '}
                      {importPreview.summary.nutritionDelta >= 0 ? '+' : ''}
                      {importPreview.summary.nutritionDelta}）
                      <br />
                      腰围指标：{importPreview.summary.metricsCount} 条
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onImportState(importPreview.candidateState!);
                        setImportPreview(null);
                        setShowDataDrawer(false);
                      }}
                      className="min-h-[44px] w-full rounded-xl bg-emerald-500 font-bold text-slate-950"
                    >
                      确认导入并覆盖本地数据
                    </button>
                  </div>
                ) : (
                  <div className="text-rose-300">
                    校验失败：{importPreview.errors.join('；')}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </ModalPortal>

      {/* 1RM Strength Evaluator Modal */}
      <OneRmCalculatorModal
        open={showOneRmModal}
        onClose={() => setShowOneRmModal(false)}
        exercises={state.exercises}
        bodyweightKg={state.userProfile.weightKg}
      />
    </div>
  );
};
