import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ChevronRight,
  ExternalLink,
  Link2,
  Play,
  RotateCcw,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { AnatomySvg } from '../components/AnatomySvg';
import { KeyframeSvg } from '../components/KeyframeSvg';
import { SUBSTITUTION_CATALOG } from '../data/exercises';
import { calcWeeklyMuscleVolume } from '../engine/algorithms';
import {
  DAY_TYPE_LABELS,
  JOINT_LABELS_ZH,
  MUSCLE_GROUP_LANDMARKS,
  MUSCLE_METADATA,
  type AppStateV3,
  type DayType,
  type ExerciseDef,
  type MuscleId,
} from '../types/schema';

interface ExercisesViewProps {
  state: AppStateV3;
  selectedExerciseId: string | null;
  muscleFilter: MuscleId | null;
  onSelectExercise: (id: string | null) => void;
  onClearMuscleFilter: () => void;
  onSetMuscleFilter: (m: MuscleId | null) => void;
  onSaveCustomVideo: (exerciseId: string, url: string | undefined) => void;
  onSwapInWorkout?: (fromId: string, toId: string) => void;
}

const STEP_LABELS = ['起始位', '慢落拉伸', '推起锁定'] as const;

export const ExercisesView: React.FC<ExercisesViewProps> = ({
  state,
  selectedExerciseId,
  muscleFilter,
  onSelectExercise,
  onClearMuscleFilter,
  onSetMuscleFilter,
  onSaveCustomVideo,
  onSwapInWorkout,
}) => {
  const [dayFilter, setDayFilter] = useState<'all' | DayType>('all');
  const [inspectedMuscle, setInspectedMuscle] = useState<MuscleId | null>(null);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [showCustomUrlForm, setShowCustomUrlForm] = useState(false);
  const [showSwapSheet, setShowSwapSheet] = useState(false);

  const weeklyVolume = useMemo(
    () => calcWeeklyMuscleVolume(state.workouts, state.exercises, Date.now()),
    [state.workouts, state.exercises]
  );

  const selectedExercise: ExerciseDef | null = useMemo(
    () => state.exercises.find((e) => e.id === selectedExerciseId) ?? null,
    [state.exercises, selectedExerciseId]
  );

  const filteredExercises = useMemo(() => {
    return state.exercises.filter((ex) => {
      if (dayFilter !== 'all' && ex.dayType !== dayFilter) return false;
      if (
        muscleFilter &&
        !ex.primaryMuscles.includes(muscleFilter) &&
        !ex.secondaryMuscles.includes(muscleFilter)
      ) {
        return false;
      }
      return true;
    });
  }, [state.exercises, dayFilter, muscleFilter]);

  const handleSaveCustomUrl = (ex: ExerciseDef) => {
    const trimmed = customUrlInput.trim();
    if (!trimmed) {
      setUrlError('请输入以 https:// 开头的有效视频链接');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setUrlError('仅支持 http:// 或 https:// 协议链接');
        return;
      }
      onSaveCustomVideo(ex.id, parsed.toString());
      setUrlError(null);
      setCustomUrlInput('');
      setShowCustomUrlForm(false);
    } catch {
      setUrlError('URL 格式不合法，请检查后重试');
    }
  };

  // ================= DETAIL VIEW (Strict match to Screen 02: 02_动作详情页.jpg) =================
  if (selectedExercise) {
    const primaryNames = selectedExercise.primaryMuscles
      .map((m) => MUSCLE_METADATA[m].nameZh)
      .join('/');
    const secondaryNames = selectedExercise.secondaryMuscles
      .map((m) => MUSCLE_METADATA[m].nameZh)
      .join('/');

    const inspectedMeta = inspectedMuscle ? MUSCLE_METADATA[inspectedMuscle] : null;
    const inspectedGroupStat = inspectedMeta ? weeklyVolume.byGroup[inspectedMeta.group] : null;

    return (
      <div className="space-y-4 pb-28">
        {/* Top bar matching Screen 02 */}
        <header className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => {
              onSelectExercise(null);
              setInspectedMuscle(null);
            }}
            aria-label="返回动作库"
            className="glass-pill flex h-12 w-12 items-center justify-center text-white active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex flex-col items-center">
            <span className="text-[11px] font-medium text-slate-300">FitForge Pro</span>
            <div className="mt-0.5 flex items-center gap-2">
              <h1 className="text-[20px] font-bold text-white">{selectedExercise.nameZh}</h1>
              <span className="rounded-full border border-orange-400/50 bg-orange-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-orange-100">
                {DAY_TYPE_LABELS[selectedExercise.dayType].badge}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCustomUrlInput(selectedExercise.customVideoUrl ?? '');
              setShowCustomUrlForm((v) => !v);
            }}
            aria-label="自定义置顶视频链接"
            className="glass-pill flex h-12 w-12 items-center justify-center text-white active:scale-95"
          >
            <Link2 className="h-5 w-5" />
          </button>
        </header>

        {/* Anterior & Posterior Dual Anatomy Highlight Glass Card */}
        <section className="glass-card p-4">
          <AnatomySvg
            primaryMuscles={selectedExercise.primaryMuscles}
            secondaryMuscles={selectedExercise.secondaryMuscles}
            selectedMuscle={inspectedMuscle}
            onSelectMuscle={(m) => setInspectedMuscle(m)}
            showLegend
          />

          {/* Primary / Secondary Glow Pills (matching Screen 02) */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="glass-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5 text-rose-400" />
              主发力：{primaryNames}
            </span>
            <span className="glass-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              协同：{secondaryNames}
            </span>
          </div>

          {/* Interactive Muscle Volume Popover when tapping any SVG Path */}
          {inspectedMuscle && inspectedMeta && inspectedGroupStat && (
            <div className="mt-3 flex items-center justify-between rounded-2xl border border-cyan-300/35 bg-slate-950/65 p-3 text-xs backdrop-blur-md">
              <div>
                <div className="font-bold text-white">
                  {inspectedMeta.nameZh}（{MUSCLE_GROUP_LANDMARKS[inspectedMeta.group].nameZh}）
                </div>
                <div className="tabular-nums mt-0.5 text-slate-300">
                  本周有效组：<strong className="text-cyan-300">{inspectedGroupStat.effectiveSets}</strong>{' '}
                  · MEV {inspectedGroupStat.mev} / MAV {inspectedGroupStat.mavMin}-{inspectedGroupStat.mavMax} / MRV{' '}
                  {inspectedGroupStat.mrv}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSetMuscleFilter(inspectedMuscle);
                  onSelectExercise(null);
                }}
                className="rounded-full bg-cyan-500/25 px-3 py-1.5 font-semibold text-cyan-100"
              >
                筛选动作
              </button>
            </div>
          )}
        </section>

        {/* 3-Step Keyframe Illustration Strip (matching Screen 02) */}
        <section className="grid grid-cols-3 gap-2.5">
          {selectedExercise.cues.map((cue, idx) => {
            const stepNum = (idx + 1) as 1 | 2 | 3;
            const badgeColor =
              stepNum === 1
                ? 'bg-sky-500 text-white'
                : stepNum === 2
                  ? 'bg-orange-500 text-white'
                  : 'bg-emerald-500 text-white';
            return (
              <div key={idx} className="glass-subcard flex flex-col justify-between p-2.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${badgeColor}`}
                  >
                    {stepNum}
                  </span>
                  <span className="text-xs font-bold text-white">{STEP_LABELS[idx]}</span>
                </div>
                <div className="my-1.5">
                  <KeyframeSvg pattern={selectedExercise.pattern} step={stepNum} />
                </div>
                <p className="text-[11px] leading-snug text-slate-200/90">{cue}</p>
              </div>
            );
          })}
        </section>

        {/* Compensation Error -> Fix & Technical Metadata */}
        <section className="glass-subcard p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              常见代偿纠错
            </span>
            <span className="tabular-nums text-slate-300">
              {selectedExercise.repMin}-{selectedExercise.repMax}次 · 休息 {selectedExercise.restSeconds}s ·{' '}
              {selectedExercise.allowLengthenedPartials ? '支持长位半程' : '标准全行程'}
            </span>
          </div>
          <div className="mt-2.5 space-y-2">
            {selectedExercise.compensations.map((c, i) => (
              <div key={i} className="rounded-xl bg-white/8 px-3 py-2 text-xs">
                <span className="font-semibold text-rose-300">误：{c.error}</span>
                <span className="mx-1.5 text-white/40">→</span>
                <span className="text-emerald-200">纠：{c.fix}</span>
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-300">
            <span>受压关节：</span>
            {selectedExercise.stressJoints.map((j) => (
              <span key={j} className="rounded-full bg-white/10 px-2 py-0.5 text-slate-200">
                {JOINT_LABELS_ZH[j]}
              </span>
            ))}
          </div>
        </section>

        {/* Video Tutorial Card (Anti-Hallucination Protocol + Custom Pinned URL) */}
        <section className="glass-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
                <Play className="h-3.5 w-3.5 fill-white text-white" />
              </span>
              <h2 className="text-[15px] font-bold text-white">视频讲解</h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-300">
              <WifiOff className="h-3 w-3" />
              离线可看上方 3 步 SVG 图解
            </span>
          </div>

          {/* Pinned Custom User URL if set */}
          {selectedExercise.customVideoUrl && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-emerald-400/45 bg-emerald-500/15 px-3 py-2.5">
              <a
                href={selectedExercise.customVideoUrl}
                target="_blank"
                rel="noreferrer"
                className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium text-white"
              >
                <ExternalLink className="h-4 w-4 shrink-0 text-emerald-300" />
                <span className="truncate">个人置顶教程链接</span>
              </a>
              <div className="flex items-center gap-1.5">
                <span className="rounded-full border border-emerald-400/55 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  个人置顶
                </span>
                <button
                  type="button"
                  onClick={() => onSaveCustomVideo(selectedExercise.id, undefined)}
                  aria-label="恢复默认视频链接"
                  className="rounded-full bg-white/10 p-1.5 text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Authoritative Whitelisted Search Fallback Links */}
          <div className="mt-3 divide-y divide-white/12">
            {[selectedExercise.tutorial, selectedExercise.secondaryTutorial]
              .filter((t): t is NonNullable<typeof t> => Boolean(t))
              .map((tut, i) => (
                <a
                  key={i}
                  href={tut.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[52px] items-center justify-between gap-2 py-2.5 transition hover:opacity-90"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-white">
                      {tut.titleZh ?? `${tut.channelName} · ${selectedExercise.nameZh}`}
                    </div>
                    <div className="text-[11px] text-slate-300">权威白名单：{tut.channelName}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        tut.status === 'verified_direct'
                          ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200'
                          : 'border-sky-400/55 bg-sky-500/20 text-sky-200'
                      }`}
                    >
                      {tut.status === 'verified_direct' ? '已核验直链' : '关键词直达'}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                </a>
              ))}
          </div>

          {/* Custom Video URL Pinning Form */}
          {showCustomUrlForm && (
            <div className="mt-3 rounded-2xl border border-white/20 bg-black/30 p-3">
              <label className="block text-xs font-medium text-slate-200">
                粘贴自定义教程链接（YouTube / B站，自动置顶保存）
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="url"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://www.bilibili.com/video/..."
                  className="min-h-[44px] flex-1 rounded-xl border border-white/20 bg-white/10 px-3 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSaveCustomUrl(selectedExercise)}
                  className="min-h-[44px] rounded-xl bg-cyan-500 px-3.5 text-xs font-bold text-slate-950"
                >
                  置顶
                </button>
              </div>
              {urlError && <p className="mt-1.5 text-xs text-rose-300">{urlError}</p>}
            </div>
          )}
        </section>

        {/* Glowing "切换关节友好平替" Pill CTA (matching Screen 02) */}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setShowSwapSheet(true)}
            className="cta-swap-glow inline-flex items-center gap-2 px-7 py-3 text-[15px] font-semibold text-white transition active:scale-95"
          >
            <ArrowLeftRight className="h-4 w-4 text-orange-300" />
            切换关节友好平替
          </button>
        </div>

        {showSwapSheet && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="glass-card w-full max-w-[440px] p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">推荐关节友好平替</h3>
                <button
                  type="button"
                  onClick={() => setShowSwapSheet(false)}
                  className="min-h-[40px] min-w-[40px] rounded-full bg-white/10 text-sm text-white"
                >
                  ✕
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                {selectedExercise.substitutions.map((subId) => {
                  const full = state.exercises.find((e) => e.id === subId);
                  const cat = SUBSTITUTION_CATALOG[subId];
                  return (
                    <button
                      key={subId}
                      type="button"
                      onClick={() => {
                        if (onSwapInWorkout) onSwapInWorkout(selectedExercise.id, subId);
                        if (full) onSelectExercise(full.id);
                        setShowSwapSheet(false);
                      }}
                      className="glass-subcard flex w-full items-center justify-between p-3.5 text-left"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {full?.nameZh ?? cat?.nameZh ?? subId}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-300">
                          {cat?.tipZh ?? `点击查看详情并用于本次训练`}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-orange-300" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= EXERCISE LIBRARY LIST VIEW =================
  return (
    <div className="space-y-4 pb-28">
      <header className="pt-1">
        <span className="text-xs font-medium text-cyan-200/80">FitForge Pro · 22 个离线动作库</span>
        <h1 className="mt-0.5 text-[26px] font-bold text-white">动作教学与解剖</h1>
        <p className="mt-1 text-xs text-slate-300">
          点击任意动作查看前后双视图 SVG 肌群高亮、3 步关键帧与关节平替
        </p>
      </header>

      {/* Split Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {(['all', 'push', 'pull', 'legs', 'upper'] as const).map((tab) => {
          const active = dayFilter === tab;
          const label =
            tab === 'all' ? '全部 (22)' : DAY_TYPE_LABELS[tab].full.replace(/^Day \d /, '');
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setDayFilter(tab)}
              className={`min-h-[42px] shrink-0 rounded-full px-4 text-xs font-semibold transition ${
                active ? 'glass-nav-active text-white' : 'glass-pill text-slate-300'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Active Muscle Filter Badge */}
      {muscleFilter && (
        <div className="flex items-center justify-between rounded-2xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2 text-xs text-cyan-100">
          <span>当前肌群筛选：{MUSCLE_METADATA[muscleFilter].nameZh}</span>
          <button
            type="button"
            onClick={onClearMuscleFilter}
            className="rounded-full bg-white/15 px-2.5 py-1 font-semibold text-white"
          >
            清除
          </button>
        </div>
      )}

      {/* Exercise Cards */}
      <div className="space-y-3">
        {filteredExercises.map((ex) => {
          const prim = ex.primaryMuscles.map((m) => MUSCLE_METADATA[m].nameZh).join(' · ');
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => onSelectExercise(ex.id)}
              className="glass-card flex w-full items-center justify-between gap-3 p-4 text-left transition active:scale-[0.98]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[16px] font-bold text-white">{ex.nameZh}</span>
                  <span className="shrink-0 rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                    {DAY_TYPE_LABELS[ex.dayType].short}
                  </span>
                  {ex.isBodyweightWeighted && (
                    <span className="shrink-0 rounded-full bg-violet-500/25 px-2 py-0.5 text-[10px] text-violet-200">
                      自重+负重
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs text-slate-300">主发力：{prim}</div>
                <div className="tabular-nums mt-1.5 flex items-center gap-2.5 text-[11px] text-slate-300/80">
                  <span>
                    {ex.baseSets}~{ex.maxSets}组 × {ex.repMin}-{ex.repMax}次
                  </span>
                  <span>·</span>
                  <span>RIR {ex.targetRir}</span>
                  <span>·</span>
                  <span>步进 {ex.stepKg}kg</span>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
