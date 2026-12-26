import React, { useMemo, useState } from 'react';
import { Award, Calculator, Check } from 'lucide-react';
import { calcE1RM, roundToStep } from '../engine/algorithms';
import type { ExerciseDef } from '../types/schema';
import { ModalPortal } from './ModalPortal';

interface OneRmCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  exercises: ExerciseDef[];
  initialExerciseId?: string;
  initialWeightKg?: number;
  initialReps?: number;
  bodyweightKg: number;
  onApplyWorkingWeight?: (weightKg: number, reps: number) => void;
}

const ZONE_TABLE = [
  { pct: 0.95, reps: 2, label: '95% · 峰值神经' },
  { pct: 0.9, reps: 4, label: '90% · 绝对力量' },
  { pct: 0.85, reps: 6, label: '85% · 力量增肌' },
  { pct: 0.8, reps: 8, label: '80% · 黄金增肌' },
  { pct: 0.75, reps: 10, label: '75% · 代谢张力' },
  { pct: 0.7, reps: 12, label: '70% · 容量累积' },
];

export const OneRmCalculatorModal: React.FC<OneRmCalculatorModalProps> = ({
  open,
  onClose,
  exercises,
  initialExerciseId,
  initialWeightKg = 80,
  initialReps = 6,
  bodyweightKg,
  onApplyWorkingWeight,
}) => {
  const [selectedExId, setSelectedExId] = useState(
    initialExerciseId ?? exercises[0]?.id ?? 'barbell_bench_press'
  );
  const [weightStr, setWeightStr] = useState(String(initialWeightKg));
  const [repsStr, setRepsStr] = useState(String(initialReps));
  const [rir, setRir] = useState(1);

  const selectedEx = useMemo(
    () => exercises.find((e) => e.id === selectedExId) ?? exercises[0],
    [exercises, selectedExId]
  );

  const weight = Math.max(0, parseFloat(weightStr) || 0);
  const reps = Math.max(1, Math.min(30, parseInt(repsStr, 10) || 1));
  const effectiveReps = Math.min(30, reps + rir);

  const result = useMemo(() => calcE1RM(weight, effectiveReps), [weight, effectiveReps]);
  const rawResult = useMemo(() => calcE1RM(weight, reps), [weight, reps]);

  const bwRatio = bodyweightKg > 0 ? Number((result.average / bodyweightKg).toFixed(2)) : 0;

  const strengthLevel = useMemo(() => {
    const id = selectedEx?.id ?? '';
    if (id.includes('squat') || id.includes('deadlift')) {
      if (bwRatio >= 2.0) return { label: '精英高阶', color: 'text-violet-300 bg-violet-500/25' };
      if (bwRatio >= 1.6) return { label: '中高级力量', color: 'text-emerald-300 bg-emerald-500/25' };
      if (bwRatio >= 1.25) return { label: '进阶水平', color: 'text-cyan-300 bg-cyan-500/25' };
      return { label: '稳步成长期', color: 'text-amber-200 bg-amber-500/20' };
    }
    if (bwRatio >= 1.5) return { label: '精英高阶', color: 'text-violet-300 bg-violet-500/25' };
    if (bwRatio >= 1.2) return { label: '中高级力量', color: 'text-emerald-300 bg-emerald-500/25' };
    if (bwRatio >= 0.95) return { label: '进阶水平', color: 'text-cyan-300 bg-cyan-500/25' };
    return { label: '稳步成长期', color: 'text-amber-200 bg-amber-500/20' };
  }, [selectedEx, bwRatio]);

  return (
    <ModalPortal
      open={open}
      onClose={onClose}
      title="1RM 极限力量评估"
      subtitle="Epley + Brzycki 双模型 · 支持 RIR 保留次数修正"
    >
      <div className="space-y-4">
        {/* Exercise selector */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">评估动作</label>
          <select
            value={selectedExId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedExId(id);
              const found = exercises.find((x) => x.id === id);
              if (found) {
                setWeightStr(String(found.defaultWeightKg));
                setRepsStr(String(found.repMin));
              }
            }}
            className="min-h-[46px] w-full rounded-2xl border border-white/20 bg-slate-900/80 px-3.5 text-sm font-medium text-white focus:border-cyan-400 focus:outline-none"
          >
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id} className="bg-slate-900 text-white">
                {ex.nameZh} ({ex.nameEn})
              </option>
            ))}
          </select>
        </div>

        {/* Weight & Reps Inputs */}
        <div className="grid grid-cols-2 gap-3">
          <div className="glass-subcard p-3">
            <label className="block text-[11px] text-slate-300">实测重量 (kg)</label>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              value={weightStr}
              onChange={(e) => setWeightStr(e.target.value)}
              className="tabular-nums mt-1 w-full bg-transparent text-xl font-bold text-white focus:outline-none"
            />
          </div>
          <div className="glass-subcard p-3">
            <label className="block text-[11px] text-slate-300">完成次数 (Reps)</label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={30}
              value={repsStr}
              onChange={(e) => setRepsStr(e.target.value)}
              className="tabular-nums mt-1 w-full bg-transparent text-xl font-bold text-white focus:outline-none"
            />
          </div>
        </div>

        {/* RIR Selector */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs text-slate-300">
            <span>实测保留次数 (RIR)</span>
            <span className="tabular-nums text-cyan-200">
              等效极限次数：{effectiveReps} RM
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setRir(v)}
                className={`tabular-nums min-h-[40px] rounded-xl border text-xs font-bold transition ${
                  rir === v
                    ? 'border-cyan-300 bg-cyan-500/30 text-white'
                    : 'border-white/15 bg-white/8 text-slate-300'
                }`}
              >
                RIR {v}
              </button>
            ))}
          </div>
        </div>

        {/* Result Hero Card */}
        <div className="rounded-2xl border border-cyan-300/40 bg-gradient-to-br from-cyan-500/20 via-indigo-500/15 to-orange-500/15 p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
              <Calculator className="h-4 w-4" />
              预估 1RM 极限（含 RIR 修正）
            </span>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${strengthLevel.color}`}>
              <Award className="h-3.5 w-3.5" />
              {strengthLevel.label}
            </span>
          </div>

          <div className="tabular-nums mt-2 flex items-baseline gap-2">
            <span className="text-[36px] font-extrabold leading-none text-white">
              {result.average.toFixed(1)}
            </span>
            <span className="text-sm font-medium text-slate-200">kg</span>
            <span className="ml-auto text-xs text-cyan-100">
              相对力量 <strong>{bwRatio}×</strong> 体重 ({bodyweightKg}kg)
            </span>
          </div>

          <div className="tabular-nums mt-2.5 grid grid-cols-3 gap-2 border-t border-white/15 pt-2.5 text-center text-[11px]">
            <div>
              <div className="text-slate-300">Epley 模型</div>
              <div className="font-bold text-white">{result.epley.toFixed(1)} kg</div>
            </div>
            <div>
              <div className="text-slate-300">Brzycki 模型</div>
              <div className="font-bold text-white">{result.brzycki.toFixed(1)} kg</div>
            </div>
            <div>
              <div className="text-slate-300">无 RIR 裸算</div>
              <div className="font-bold text-slate-200">{rawResult.average.toFixed(1)} kg</div>
            </div>
          </div>
        </div>

        {/* Percentage Training Load Table */}
        <div>
          <div className="mb-2 text-xs font-semibold text-slate-300">
            训练强度区间速查（点击一键套用到当前训练组）
          </div>
          <div className="space-y-1.5">
            {ZONE_TABLE.map((z) => {
              const step = selectedEx?.stepKg ?? 2.5;
              const load = roundToStep(result.average * z.pct, step);
              return (
                <button
                  key={z.pct}
                  type="button"
                  onClick={() => {
                    onApplyWorkingWeight?.(load, z.reps);
                    onClose();
                  }}
                  className="glass-subcard flex min-h-[44px] w-full items-center justify-between px-3.5 py-2 text-left text-xs transition hover:border-cyan-300/50 active:scale-[0.98]"
                >
                  <span className="font-medium text-slate-100">{z.label}</span>
                  <span className="tabular-nums inline-flex items-center gap-2 font-bold text-cyan-200">
                    {load} kg × {z.reps}次
                    {onApplyWorkingWeight && <Check className="h-3.5 w-3.5 text-emerald-300" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
