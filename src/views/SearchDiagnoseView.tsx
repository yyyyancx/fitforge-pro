import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronRight,
  Clock,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { XIAOXIANG_7DAY_MENU } from '../data/nutrition';
import { computeReadiness } from '../engine/algorithms';
import {
  JOINT_LABELS_ZH,
  MUSCLE_METADATA,
  type AppStateV3,
  type JointId,
  type ReadinessInput,
  type ReadinessResult,
} from '../types/schema';

interface SearchDiagnoseViewProps {
  state: AppStateV3;
  readinessInput: ReadinessInput;
  onChangeReadinessInput: (next: ReadinessInput) => void;
  onApplyReadinessAndStart: (result: ReadinessResult, compact3Mode?: boolean) => void;
  onSelectExercise: (exerciseId: string) => void;
  onOpenNutrition: () => void;
}

const QUICK_CATEGORIES = [
  { id: 'chest', label: '胸部' },
  { id: 'back', label: '背部' },
  { id: 'legs', label: '腿部' },
  { id: 'arms_shoulders', label: '肩臂' },
  { id: 'elbow_safe', label: '肘痛平替' },
  { id: 'dorm_quick', label: '低功率快手菜' },
] as const;

const COMMON_JOINTS: JointId[] = ['shoulder', 'elbow', 'wrist', 'lower_back', 'knee'];

export const SearchDiagnoseView: React.FC<SearchDiagnoseViewProps> = ({
  state,
  readinessInput,
  onChangeReadinessInput,
  onApplyReadinessAndStart,
  onSelectExercise,
  onOpenNutrition,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const liveReadiness = useMemo(
    () => computeReadiness(readinessInput, state.exercises),
    [readinessInput, state.exercises]
  );

  // Convert sleepHours (4.5~9.5) to visual /10 display matching Screen 05
  const sleepOutOf10 = Math.min(10, Math.max(1, Math.round((readinessInput.sleepHours / 9) * 10)));
  const sorenessLabel =
    readinessInput.soreness <= 2 ? '轻度' : readinessInput.soreness === 3 ? '中度' : '偏高';
  const energyLabel =
    readinessInput.stress <= 2 ? '充沛' : readinessInput.stress === 3 ? '一般' : '疲惫';

  const toggleJoint = (j: JointId) => {
    const exists = readinessInput.painJoints.includes(j);
    const next = exists
      ? readinessInput.painJoints.filter((x) => x !== j)
      : [...readinessInput.painJoints, j];
    onChangeReadinessInput({ ...readinessInput, painJoints: next });
  };

  // Search + quick category results
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q && !activeCategory) return [];

    if (activeCategory === 'dorm_quick') {
      return XIAOXIANG_7DAY_MENU.map((m) => ({
        kind: 'meal' as const,
        id: m.code,
        title: `${m.code} · ${m.greensDish} + ${m.warmSoup}`,
        sub: m.dormPotTip,
      }));
    }

    const exMatches = state.exercises
      .filter((ex) => {
        if (activeCategory === 'chest') {
          return ex.primaryMuscles.some((m) => m.startsWith('chest'));
        }
        if (activeCategory === 'back') {
          return ex.primaryMuscles.some(
            (m) => m === 'lats' || m === 'rhomboids' || m.startsWith('traps')
          );
        }
        if (activeCategory === 'legs') {
          return ex.dayType === 'legs';
        }
        if (activeCategory === 'arms_shoulders') {
          return ex.primaryMuscles.some(
            (m) =>
              m.startsWith('delt') ||
              m.startsWith('triceps') ||
              m === 'biceps' ||
              m === 'brachialis'
          );
        }
        if (activeCategory === 'elbow_safe') {
          return !ex.stressJoints.includes('elbow');
        }
        if (!q) return false;
        const musclesStr = [...ex.primaryMuscles, ...ex.secondaryMuscles]
          .map((m) => MUSCLE_METADATA[m].nameZh)
          .join(' ');
        return (
          ex.nameZh.toLowerCase().includes(q) ||
          ex.nameEn.toLowerCase().includes(q) ||
          musclesStr.toLowerCase().includes(q) ||
          ex.substitutions.some((s) => s.toLowerCase().includes(q))
        );
      })
      .map((ex) => ({
        kind: 'exercise' as const,
        id: ex.id,
        title: ex.nameZh,
        sub: `主发力：${ex.primaryMuscles.map((m) => MUSCLE_METADATA[m].nameZh).join(' / ')} · 关节：${ex.stressJoints.map((j) => JOINT_LABELS_ZH[j]).join('/')}`,
      }));

    const mealMatches = q
      ? XIAOXIANG_7DAY_MENU.filter(
          (m) =>
            m.greensDish.toLowerCase().includes(q) ||
            m.warmSoup.toLowerCase().includes(q) ||
            m.dormPotTip.toLowerCase().includes(q) ||
            '暖食 小象 电煮锅 三文鱼'.includes(q)
        ).map((m) => ({
          kind: 'meal' as const,
          id: m.code,
          title: `${m.code} 暖食 · ${m.greensDish}`,
          sub: m.warmSoup,
        }))
      : [];

    return [...exMatches, ...mealMatches];
  }, [query, activeCategory, state.exercises]);

  const verdictStyle =
    liveReadiness.status === 'GREEN'
      ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-100'
      : liveReadiness.status === 'YELLOW'
        ? 'border-amber-400/55 bg-amber-500/20 text-amber-100'
        : 'border-rose-400/60 bg-rose-500/25 text-rose-100';

  return (
    <div className="space-y-4 pb-28">
      {/* Header matching Screen 05 */}
      <header className="pt-1">
        <span className="text-xs font-medium text-slate-300">FitForge Pro</span>
        <h1 className="mt-0.5 text-[28px] font-bold leading-tight text-white">搜索与诊断</h1>
        <p className="mt-0.5 text-[13px] text-slate-300">练前10秒 · 自动调整今日强度</p>
      </header>

      {/* Glass Search Input Pill */}
      <div className="glass-pill flex min-h-[50px] items-center gap-2.5 px-4">
        <Search className="h-5 w-5 shrink-0 text-slate-300" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value) setActiveCategory(null);
          }}
          placeholder="搜动作、肌群、平替或暖食..."
          className="w-full bg-transparent text-sm text-white placeholder:text-slate-300/75 focus:outline-none"
        />
        {(query || activeCategory) && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveCategory(null);
            }}
            className="text-xs text-slate-300"
          >
            清除
          </button>
        )}
      </div>

      {/* Live Search / Category Results when active */}
      {searchResults.length > 0 && (
        <section className="glass-card space-y-2 p-3.5">
          <div className="text-xs font-semibold text-cyan-200">
            匹配结果（{searchResults.length}）
          </div>
          {searchResults.slice(0, 8).map((item) => (
            <button
              key={`${item.kind}_${item.id}`}
              type="button"
              onClick={() =>
                item.kind === 'exercise' ? onSelectExercise(item.id) : onOpenNutrition()
              }
              className="glass-subcard flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-white">{item.title}</div>
                <div className="truncate text-[11px] text-slate-300">{item.sub}</div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-cyan-300" />
            </button>
          ))}
        </section>
      )}

      {/* Pre-Workout 10-Second Readiness Diagnosis Glass Card (matching Screen 05) */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-cyan-300" />
            <h2 className="text-[16px] font-bold text-white">练前状态速诊</h2>
          </div>
          <span className="tabular-nums rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-slate-200">
            评分 {liveReadiness.score}
          </span>
        </div>

        <div className="mt-4 space-y-4">
          {/* Slider 1: Sleep Quality / Hours */}
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="slider-sleep" className="tabular-nums w-36 shrink-0 text-sm text-white">
              • 睡眠质量{' '}
              <strong className="text-cyan-300">
                {sleepOutOf10}/10
              </strong>
              <span className="ml-1 text-[11px] text-slate-300">({readinessInput.sleepHours}h)</span>
            </label>
            <input
              id="slider-sleep"
              type="range"
              min={4.5}
              max={9.5}
              step={0.5}
              value={readinessInput.sleepHours}
              onChange={(e) =>
                onChangeReadinessInput({
                  ...readinessInput,
                  sleepHours: parseFloat(e.target.value),
                })
              }
              className="glass-slider flex-1"
            />
          </div>

          {/* Slider 2: Target Muscle Soreness */}
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="slider-soreness" className="w-36 shrink-0 text-sm text-white">
              • 目标肌群酸痛{' '}
              <strong className="text-violet-300">{sorenessLabel}</strong>
            </label>
            <input
              id="slider-soreness"
              type="range"
              min={1}
              max={5}
              step={1}
              value={readinessInput.soreness}
              onChange={(e) =>
                onChangeReadinessInput({
                  ...readinessInput,
                  soreness: parseInt(e.target.value, 10),
                })
              }
              className="glass-slider flex-1"
            />
          </div>

          {/* Slider 3: Joint & Energy (Stress inverse) */}
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="slider-energy" className="w-36 shrink-0 text-sm text-white">
              • 关节与精力{' '}
              <strong className="text-amber-300">{energyLabel}</strong>
            </label>
            <input
              id="slider-energy"
              type="range"
              min={1}
              max={5}
              step={1}
              value={6 - readinessInput.stress}
              onChange={(e) =>
                onChangeReadinessInput({
                  ...readinessInput,
                  stress: 6 - parseInt(e.target.value, 10),
                })
              }
              className="glass-slider flex-1"
            />
          </div>
        </div>

        {/* Joint Pain Chips + Consecutive Training Days (4-on-1-off check) */}
        <div className="mt-4 space-y-2 border-t border-white/12 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-300">关节不适：</span>
            {COMMON_JOINTS.map((j) => {
              const selected = readinessInput.painJoints.includes(j);
              return (
                <button
                  key={j}
                  type="button"
                  onClick={() => toggleJoint(j)}
                  className={`min-h-[32px] rounded-full border px-2.5 text-[11px] font-medium transition ${
                    selected
                      ? 'border-rose-400 bg-rose-500/30 text-rose-100'
                      : 'border-white/18 bg-white/8 text-slate-300'
                  }`}
                >
                  {JOINT_LABELS_ZH[j]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-300">
            <span>已连续训练天数（满 4 天自动触发练四休一）：</span>
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() =>
                    onChangeReadinessInput({ ...readinessInput, consecutiveTrainDays: d })
                  }
                  className={`tabular-nums h-7 w-7 rounded-full text-xs font-bold ${
                    readinessInput.consecutiveTrainDays === d
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Verdict Banner + Apply Button (matching Screen 05) */}
        <div className={`mt-4 rounded-2xl border px-3.5 py-2.5 ${verdictStyle}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>判定：{liveReadiness.labelZh}</span>
            </div>
            <button
              type="button"
              onClick={() => onApplyReadinessAndStart(liveReadiness, false)}
              className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white"
            >
              应用到训练
            </button>
          </div>
          <p className="mt-1 text-[11px] opacity-90">{liveReadiness.summaryZh}</p>
        </div>
      </section>

      {/* Quick Category Pills Grid (matching Screen 05) */}
      <section>
        <h3 className="mb-2.5 text-xs font-semibold text-slate-300">常用分类</h3>
        <div className="grid grid-cols-3 gap-2.5">
          {QUICK_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(active ? null : cat.id)}
                className={`min-h-[46px] rounded-full text-sm font-semibold transition active:scale-95 ${
                  active ? 'glass-nav-active text-white' : 'glass-pill text-slate-100'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Smart Recommended Substitutions Card (matching Screen 05) */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-1.5 text-[15px] font-bold text-white">
          <Sparkles className="h-4 w-4 text-cyan-300" />
          <h3>智能推荐替换</h3>
        </div>

        <div className="mt-3 space-y-2.5">
          <button
            type="button"
            onClick={() => onSelectExercise('incline_db_press')}
            className="flex min-h-[46px] w-full items-center gap-2.5 rounded-2xl bg-white/8 px-3.5 py-2.5 text-left text-sm text-white transition hover:bg-white/14"
          >
            <UserCheck className="h-4 w-4 shrink-0 text-sky-300" />
            <span>肩前束不适？ → 切换 30° 哑铃微上斜</span>
          </button>

          <button
            type="button"
            onClick={() => onApplyReadinessAndStart(liveReadiness, true)}
            className="flex min-h-[46px] w-full items-center gap-2.5 rounded-2xl bg-white/8 px-3.5 py-2.5 text-left text-sm text-white transition hover:bg-white/14"
          >
            <Clock className="h-4 w-4 shrink-0 text-cyan-300" />
            <span>只有 25 分钟？ → 切换精简三动作版</span>
          </button>
        </div>
      </section>
    </div>
  );
};
