import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Check,
  ChefHat,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  Copy,
  Edit3,
  Footprints,
  Moon,
  Plus,
  Scale,
  ShieldAlert,
  ShoppingBasket,
  Soup,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { GlowingRingSvg } from '../components/ChartsSvg';
import { ModalPortal } from '../components/ModalPortal';
import {
  DORM_FIXED_MEALS,
  DORM_HYGIENE_RULES,
  XIAOXIANG_7DAY_MENU,
  getDayTrackPlan,
  getWeeklyConsolidatedShoppingList,
  type FullShoppingEntry,
} from '../data/nutrition';
import { calcAdaptiveNutritionTargets, compute10DayReview } from '../engine/algorithms';
import type {
  AppStateV4,
  CustomFoodItem,
  MealSlotId,
  NutritionDayLog,
  NutritionTrackMode,
} from '../types/schema';

interface NutritionViewProps {
  state: AppStateV4;
  onUpdateTodayNutrition: (patch: Partial<NutritionDayLog>) => void;
  onUpdateBodyStats?: (weightKg: number, waistCm: number) => void;
}

export const NutritionView: React.FC<NutritionViewProps> = ({
  state,
  onUpdateTodayNutrition,
  onUpdateBodyStats,
}) => {
  const [selectedMenuDay, setSelectedMenuDay] = useState<number>(
    ((new Date().getDay() + 6) % 7) + 1
  );
  const [showShoppingModal, setShowShoppingModal] = useState(false);
  const [shoppingMode, setShoppingMode] = useState<'daily' | 'weekly'>('daily');
  const [customShopping, setCustomShopping] = useState<FullShoppingEntry[]>([]);
  const [newShopName, setNewShopName] = useState('');
  const [newShopQty, setNewShopQty] = useState('');
  const [copiedShopHint, setCopiedShopHint] = useState(false);
  const [showEditStatsModal, setShowEditStatsModal] = useState(false);
  const [expandedMealIdx, setExpandedMealIdx] = useState<number | null>(0);
  const [addingMealIdx, setAddingMealIdx] = useState<number | null>(null);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodProtein, setNewFoodProtein] = useState('15');
  const [newFoodKcal, setNewFoodKcal] = useState('150');

  const todayLog: NutritionDayLog = useMemo(() => {
    const latest = state.nutritionLogs[state.nutritionLogs.length - 1];
    if (latest) return latest;
    return {
      date: new Date().toISOString().slice(0, 10),
      isTrainingDay: true,
      proteinG: 145,
      caloriesKcal: 2280,
      carbsG: 245,
      fatG: 62,
      waterL: 2.6,
      leafyGreensG: 300,
      fishServing: false,
      calciumSeparated: true,
      vitCWithBeef: true,
      iodineSource: true,
      sodiumControlled: true,
      d3Taken: true,
      bComplexTaken: true,
      mealsChecked: [true, true, true, false],
      foodItemsChecked: {},
      customFoodLogs: [],
      shoppingChecked: {},
      steps: 8640,
      sleepHours: 7.8,
    };
  }, [state.nutritionLogs]);

  // Edit stats form state synced when opening modal
  const [editDraft, setEditDraft] = useState({
    proteinG: String(todayLog.proteinG),
    caloriesKcal: String(todayLog.caloriesKcal),
    carbsG: String(todayLog.carbsG ?? 245),
    fatG: String(todayLog.fatG ?? 62),
    waterL: String(todayLog.waterL ?? 2.6),
    leafyGreensG: String(todayLog.leafyGreensG),
    steps: String(todayLog.steps),
    sleepHours: String(todayLog.sleepHours),
  });

  const openEditStats = () => {
    setEditDraft({
      proteinG: String(todayLog.proteinG),
      caloriesKcal: String(todayLog.caloriesKcal),
      carbsG: String(todayLog.carbsG ?? (todayLog.isTrainingDay ? 245 : 185)),
      fatG: String(todayLog.fatG ?? 62),
      waterL: String(todayLog.waterL ?? 2.6),
      leafyGreensG: String(todayLog.leafyGreensG),
      steps: String(todayLog.steps),
      sleepHours: String(todayLog.sleepHours),
    });
    setShowEditStatsModal(true);
  };

  const [showBodyModal, setShowBodyModal] = useState(false);
  const latestWaistCm =
    state.bodyMetrics[state.bodyMetrics.length - 1]?.waistCm ?? 81.2;
  const [bodyWeightDraft, setBodyWeightDraft] = useState(String(state.userProfile.weightKg));
  const [bodyWaistDraft, setBodyWaistDraft] = useState(String(latestWaistCm));
  const [openMealRecipeIdx, setOpenMealRecipeIdx] = useState<number | null>(null);
  const [showDayRecipe, setShowDayRecipe] = useState(true);

  const review10d = useMemo(
    () =>
      compute10DayReview({
        bodyMetrics: state.bodyMetrics,
        workouts: state.workouts,
        nutritionLogs: state.nutritionLogs,
        proteinMinTargetG: state.userProfile.proteinTargetG[0],
        referenceTimeMs: Date.now(),
      }),
    [state.bodyMetrics, state.workouts, state.nutritionLogs, state.userProfile.proteinTargetG]
  );

  const adaptive = useMemo(
    () =>
      calcAdaptiveNutritionTargets({
        weightKg: state.userProfile.weightKg,
        waistChangeCm: review10d.waistChangeCm,
        coreE1rmChangePct: review10d.coreE1rmChangePct,
        isTrainingDay: todayLog.isTrainingDay,
      }),
    [
      state.userProfile.weightKg,
      review10d.waistChangeCm,
      review10d.coreE1rmChangePct,
      todayLog.isTrainingDay,
    ]
  );

  const dayMode: NutritionTrackMode =
    todayLog.dayMode ?? state.userProfile.defaultNutritionMode ?? 'quick_warm';
  const mealModes: Partial<Record<MealSlotId, NutritionTrackMode>> =
    todayLog.mealModes ?? {};

  const currentDayMenu =
    XIAOXIANG_7DAY_MENU.find((d) => d.dayIndex === selectedMenuDay) ?? XIAOXIANG_7DAY_MENU[0];

  const activeTrackPlan = useMemo(
    () => getDayTrackPlan(selectedMenuDay, dayMode),
    [selectedMenuDay, dayMode]
  );

  const fullDailyShopping = useMemo(
    () => [...activeTrackPlan.groceryList, ...customShopping],
    [activeTrackPlan.groceryList, customShopping]
  );

  const handleSetDayMode = (nextMode: NutritionTrackMode) => {
    onUpdateTodayNutrition({
      dayMode: nextMode,
      mealModes: {},
    });
  };

  const handleToggleMealMode = (mealId: MealSlotId) => {
    const current = mealModes[mealId] ?? dayMode;
    const next: NutritionTrackMode = current === 'quick_warm' ? 'fresh_cook' : 'quick_warm';
    onUpdateTodayNutrition({
      mealModes: {
        ...mealModes,
        [mealId]: next,
      },
    });
  };

  const weeklyShopping = useMemo(() => getWeeklyConsolidatedShoppingList(), []);

  const mealsChecked: [boolean, boolean, boolean, boolean] = todayLog.mealsChecked ?? [
    true,
    true,
    true,
    false,
  ];
  const foodItemsChecked = todayLog.foodItemsChecked ?? {};
  const customFoodLogs: CustomFoodItem[] = todayLog.customFoodLogs ?? [];

  const checkedMealsCount = mealsChecked.filter(Boolean).length;
  const targetProtein = adaptive.proteinTargetG[1];
  const targetKcalMin = adaptive.todayTargetKcal;
  const kcalReached = todayLog.caloriesKcal >= targetKcalMin - 80;

  const shoppingChecked = todayLog.shoppingChecked ?? {};
  const pendingShoppingCount = fullDailyShopping.filter(
    (item) => !shoppingChecked[item.id]
  ).length;

  const recomputeTotals = (
    nextMeals: [boolean, boolean, boolean, boolean],
    nextFoods: Record<string, boolean>,
    nextCustom: CustomFoodItem[],
    isTrain: boolean
  ) => {
    let protein = 0;
    let kcal = 0;

    DORM_FIXED_MEALS.forEach((meal, mIdx) => {
      const items = isTrain ? meal.itemsTrain : meal.itemsRest;
      const mealKcal = isTrain ? meal.trainKcal : meal.restKcal;
      const itemKeys = items.map((_, i) => `${meal.id}_${i}`);
      const hasAnyItemOverride = itemKeys.some((k) => k in nextFoods);

      if (hasAnyItemOverride) {
        const checkedCount = itemKeys.filter((k) => nextFoods[k]).length;
        const ratio = items.length > 0 ? checkedCount / items.length : 0;
        protein += Math.round(meal.proteinG * ratio);
        kcal += Math.round(mealKcal * ratio);
      } else if (nextMeals[mIdx]) {
        protein += meal.proteinG;
        kcal += mealKcal;
      }
    });

    for (const cf of nextCustom) {
      if (cf.checked) {
        protein += cf.proteinG;
        kcal += cf.kcal;
      }
    }

    return { proteinG: protein, caloriesKcal: kcal };
  };

  const toggleMeal = (idx: number) => {
    const meal = DORM_FIXED_MEALS[idx];
    const nextDone = !mealsChecked[idx];
    const nextMeals: [boolean, boolean, boolean, boolean] = [...mealsChecked];
    nextMeals[idx] = nextDone;

    const items = todayLog.isTrainingDay ? meal.itemsTrain : meal.itemsRest;
    const nextFoods = { ...foodItemsChecked };
    items.forEach((_, i) => {
      nextFoods[`${meal.id}_${i}`] = nextDone;
    });

    const totals = recomputeTotals(nextMeals, nextFoods, customFoodLogs, todayLog.isTrainingDay);
    onUpdateTodayNutrition({
      mealsChecked: nextMeals,
      foodItemsChecked: nextFoods,
      ...totals,
    });
  };

  const toggleSingleFoodItem = (mealIdx: number, itemIdx: number) => {
    const meal = DORM_FIXED_MEALS[mealIdx];
    const items = todayLog.isTrainingDay ? meal.itemsTrain : meal.itemsRest;
    const key = `${meal.id}_${itemIdx}`;
    const currentVal = key in foodItemsChecked ? foodItemsChecked[key] : mealsChecked[mealIdx];

    const nextFoods = { ...foodItemsChecked };
    // Initialize sibling items from meal state if not yet set
    items.forEach((_, i) => {
      const k = `${meal.id}_${i}`;
      if (!(k in nextFoods)) {
        nextFoods[k] = mealsChecked[mealIdx];
      }
    });
    nextFoods[key] = !currentVal;

    const allChecked = items.every((_, i) => Boolean(nextFoods[`${meal.id}_${i}`]));
    const nextMeals: [boolean, boolean, boolean, boolean] = [...mealsChecked];
    nextMeals[mealIdx] = allChecked;

    const totals = recomputeTotals(nextMeals, nextFoods, customFoodLogs, todayLog.isTrainingDay);
    onUpdateTodayNutrition({
      mealsChecked: nextMeals,
      foodItemsChecked: nextFoods,
      ...totals,
    });
  };

  const handleAddCustomFood = (mealIdx: number) => {
    const name = newFoodName.trim();
    if (!name) return;
    const p = Math.max(0, Math.round(parseFloat(newFoodProtein) || 0));
    const k = Math.max(0, Math.round(parseFloat(newFoodKcal) || 0));
    const item: CustomFoodItem = {
      id: `cf_${Date.now()}`,
      mealIdx,
      name,
      proteinG: p,
      kcal: k,
      checked: true,
    };
    const nextCustom = [...customFoodLogs, item];
    const totals = recomputeTotals(mealsChecked, foodItemsChecked, nextCustom, todayLog.isTrainingDay);
    onUpdateTodayNutrition({
      customFoodLogs: nextCustom,
      ...totals,
    });
    setNewFoodName('');
    setNewFoodProtein('15');
    setNewFoodKcal('150');
    setAddingMealIdx(null);
  };

  const toggleCustomFood = (id: string) => {
    const nextCustom = customFoodLogs.map((f) =>
      f.id === id ? { ...f, checked: !f.checked } : f
    );
    const totals = recomputeTotals(mealsChecked, foodItemsChecked, nextCustom, todayLog.isTrainingDay);
    onUpdateTodayNutrition({ customFoodLogs: nextCustom, ...totals });
  };

  const deleteCustomFood = (id: string) => {
    const nextCustom = customFoodLogs.filter((f) => f.id !== id);
    const totals = recomputeTotals(mealsChecked, foodItemsChecked, nextCustom, todayLog.isTrainingDay);
    onUpdateTodayNutrition({ customFoodLogs: nextCustom, ...totals });
  };

  const toggleDayType = () => {
    const nextIsTrain = !todayLog.isTrainingDay;
    const totals = recomputeTotals(mealsChecked, foodItemsChecked, customFoodLogs, nextIsTrain);
    onUpdateTodayNutrition({
      isTrainingDay: nextIsTrain,
      ...totals,
      carbsG: nextIsTrain ? 245 : 185,
    });
  };

  const toggleShoppingItem = (itemId: string) => {
    onUpdateTodayNutrition({
      shoppingChecked: {
        ...shoppingChecked,
        [itemId]: !shoppingChecked[itemId],
      },
    });
  };

  const handleSaveEditedStats = () => {
    onUpdateTodayNutrition({
      proteinG: Math.max(0, Math.round(parseFloat(editDraft.proteinG) || 0)),
      caloriesKcal: Math.max(0, Math.round(parseFloat(editDraft.caloriesKcal) || 0)),
      carbsG: Math.max(0, Math.round(parseFloat(editDraft.carbsG) || 0)),
      fatG: Math.max(0, Math.round(parseFloat(editDraft.fatG) || 0)),
      waterL: Math.max(0, Number((parseFloat(editDraft.waterL) || 0).toFixed(1))),
      leafyGreensG: Math.max(0, Math.round(parseFloat(editDraft.leafyGreensG) || 0)),
      steps: Math.max(0, Math.round(parseFloat(editDraft.steps) || 0)),
      sleepHours: Math.max(0, Number((parseFloat(editDraft.sleepHours) || 0).toFixed(1))),
    });
    setShowEditStatsModal(false);
  };

  return (
    <div className="space-y-4 pb-36">
      {/* Header */}
      <header className="flex items-start justify-between gap-2 pt-1">
        <div className="min-w-0">
          <span className="text-xs font-medium text-slate-300">FitForge Pro</span>
          <div className="mt-0.5 flex items-center gap-2">
            <h1 className="text-[26px] font-bold leading-tight text-white">今日暖食</h1>
            <Soup className="h-6 w-6 text-amber-300" />
          </div>
          <p className="mt-0.5 text-[12px] text-slate-300">
            冬日宿舍低功率小锅 · 全热食（绝对禁金枪鱼）
          </p>
        </div>

        <button
          type="button"
          onClick={toggleDayType}
          className={`glass-pill mt-3 inline-flex min-h-[38px] shrink-0 items-center gap-1.5 px-3.5 text-xs font-semibold transition active:scale-95 ${
            todayLog.isTrainingDay
              ? 'border-cyan-300/50 text-white'
              : 'border-violet-300/50 text-violet-100'
          }`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              todayLog.isTrainingDay ? 'bg-orange-400' : 'bg-cyan-400'
            }`}
          />
          {todayLog.isTrainingDay ? '训练日' : '休息日'}
        </button>
      </header>

      {/* Dual-Track Nutrition Mode Segmented Switch (Patch B §2) */}
      <section className="space-y-2">
        <div className="glass-pill grid grid-cols-2 p-1">
          <button
            type="button"
            onClick={() => handleSetDayMode('quick_warm')}
            className={`min-h-[40px] rounded-full px-3 text-xs font-bold transition ${
              dayMode === 'quick_warm' ? 'glass-nav-active text-white' : 'text-slate-300'
            }`}
          >
            ⚡ 即食快手版 (5–8 min)
          </button>
          <button
            type="button"
            onClick={() => handleSetDayMode('fresh_cook')}
            className={`min-h-[40px] rounded-full px-3 text-xs font-bold transition ${
              dayMode === 'fresh_cook' ? 'glass-nav-active text-white' : 'text-slate-300'
            }`}
          >
            🥘 买菜现煮版 (15–20 min)
          </button>
        </div>

        {dayMode === 'fresh_cook' && (
          <div className="rounded-2xl border border-amber-300/40 bg-amber-500/15 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-100">
            <div className="font-bold text-amber-200">
              ⚠️ 宿舍电煮锅现煮卫生与防跳闸铁律（500–600W）
            </div>
            <ul className="mt-1 space-y-0.5">
              {DORM_HYGIENE_RULES.map((rule, rIdx) => (
                <li key={rIdx}>• {rule}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Hero Protein / Calories Dual-Tone Ring Card (clickable to edit exact macros) */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-3.5">
          <div className="shrink-0">
            <GlowingRingSvg
              value={todayLog.proteinG}
              max={targetProtein}
              size={98}
              strokeWidth={8}
              variant="nutrition"
              centerTop={`${todayLog.proteinG}`}
              centerBottom={`/ ${targetProtein}g 蛋白`}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <div className="tabular-nums flex flex-wrap items-center gap-1">
                <span className="text-[20px] font-bold text-white">
                  {todayLog.caloriesKcal.toLocaleString()} kcal
                </span>
                <span className="text-xs font-semibold text-emerald-300">
                  · {kcalReached ? '已达标' : `目标 ${targetKcalMin}`}
                </span>
                {kcalReached && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" />}
              </div>
              <button
                type="button"
                onClick={openEditStats}
                aria-label="编辑今日营养数据"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/12 text-cyan-200 active:scale-95"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="tabular-nums mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={openEditStats}
                className="glass-pill px-2.5 py-1 text-[11px] font-medium text-slate-100"
              >
                碳水 {todayLog.carbsG ?? (todayLog.isTrainingDay ? 245 : 185)}g
              </button>
              <button
                type="button"
                onClick={openEditStats}
                className="glass-pill px-2.5 py-1 text-[11px] font-medium text-slate-100"
              >
                脂肪 {todayLog.fatG ?? 62}g
              </button>
              <button
                type="button"
                onClick={openEditStats}
                className="glass-pill px-2.5 py-1 text-[11px] font-medium text-slate-100"
              >
                饮水 {todayLog.waterL ?? 2.6}L
              </button>
            </div>
          </div>
        </div>

        {/* Live Adaptive Body-Data Adjustment Bar */}
        <div className="mt-3 rounded-2xl border border-cyan-300/30 bg-cyan-500/12 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-cyan-100">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              {adaptive.badgeZh}
            </span>
            <button
              type="button"
              onClick={() => {
                setBodyWeightDraft(String(state.userProfile.weightKg));
                setBodyWaistDraft(String(latestWaistCm));
                setShowBodyModal(true);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white active:scale-95"
            >
              <Scale className="h-3 w-3 text-cyan-300" />
              更新体重/腰围
            </button>
          </div>
          <div className="tabular-nums mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-200">
            <span>体重 {state.userProfile.weightKg}kg</span>
            <span>
              10天腰围 {review10d.waistChangeCm > 0 ? `+${review10d.waistChangeCm}` : review10d.waistChangeCm}cm
            </span>
            <span>
              力量 {review10d.coreE1rmChangePct >= 0 ? '+' : ''}
              {review10d.coreE1rmChangePct}%
            </span>
            <span className="text-cyan-200">
              自动目标：{adaptive.todayTargetKcal}kcal · 碳水 {adaptive.todayTargetCarbsG}g
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-cyan-50/95">
            {adaptive.portionAdjustZh}
          </p>
        </div>
      </section>

      {/* Today's 4 Meals Checklist with Per-Food-Item Check-in & Custom Food Entry */}
      <section className="glass-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-white">
            今日四餐打卡 · {checkedMealsCount}/4
          </h2>
          <span className="text-[11px] text-cyan-200">点餐次展开逐项勾选吃了什么</span>
        </div>

        <div className="mt-3 space-y-2.5">
          {DORM_FIXED_MEALS.map((meal, idx) => {
            const done = mealsChecked[idx];
            const expanded = expandedMealIdx === idx;
            const effectiveMealMode: NutritionTrackMode = mealModes[meal.id] ?? dayMode;
            const supportsFreshCook = meal.id === 'lunch' || meal.id === 'dinner';
            const freshPlanForMeal =
              supportsFreshCook && effectiveMealMode === 'fresh_cook'
                ? getDayTrackPlan(selectedMenuDay, 'fresh_cook')
                : null;
            const items = freshPlanForMeal
              ? meal.id === 'lunch'
                ? freshPlanForMeal.lunchItems
                : freshPlanForMeal.dinnerItems
              : todayLog.isTrainingDay
                ? meal.itemsTrain
                : meal.itemsRest;
            const effectiveCookSteps = freshPlanForMeal
              ? freshPlanForMeal.cookingSteps
              : meal.cookingSteps;
            const effectiveCookMin = freshPlanForMeal
              ? Math.round(freshPlanForMeal.waterMl / 30)
              : meal.cookingTimeMin;
            const mealCustomFoods = customFoodLogs.filter((f) => f.mealIdx === idx);

            const eatenCount = items.filter((_, i) => {
              const k = `${meal.id}_${i}`;
              return k in foodItemsChecked ? foodItemsChecked[k] : done;
            }).length;

            return (
              <div
                key={meal.id}
                className="overflow-hidden rounded-2xl border border-white/18 bg-white/8 transition"
              >
                <div className="flex min-h-[54px] items-center justify-between gap-2 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setExpandedMealIdx(expanded ? null : idx)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="tabular-nums truncate text-[14px] font-semibold text-white">
                        {todayLog.isTrainingDay ? meal.trainTitle : meal.restTitle}
                      </span>
                      {expanded ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-slate-300" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-300" />
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-300">
                      已吃 {eatenCount}/{items.length} 项
                      {supportsFreshCook && (
                        <span className="ml-1.5 rounded bg-white/12 px-1.5 py-0.5 text-[10px] text-cyan-200">
                          {effectiveMealMode === 'fresh_cook' ? '现煮版' : '快手版'}
                        </span>
                      )}
                      {mealCustomFoods.length > 0 && ` + ${mealCustomFoods.length} 项加餐`}
                      {meal.supplementHint && (
                        <span className="ml-1.5 text-amber-200/90">· {meal.supplementHint}</span>
                      )}
                    </div>
                  </button>

                  {supportsFreshCook && (
                    <button
                      type="button"
                      onClick={() => handleToggleMealMode(meal.id)}
                      className="shrink-0 rounded-full border border-white/20 bg-white/10 px-2 py-1 text-[10px] font-semibold text-cyan-200 active:scale-95"
                    >
                      {effectiveMealMode === 'fresh_cook' ? '切快手' : '切现煮'}
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label={`一键打卡 ${meal.label}`}
                    onClick={() => toggleMeal(idx)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:scale-90"
                  >
                    {done ? (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-400 text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.65)]">
                        <Check className="h-4 w-4 stroke-[3]" />
                      </span>
                    ) : (
                      <Circle className="h-7 w-7 text-white/40" />
                    )}
                  </button>
                </div>

                {/* Per-Food-Item Checkboxes + Add Custom Food */}
                {expanded && (
                  <div className="space-y-1.5 border-t border-white/12 bg-black/28 px-3 py-2.5">
                    {items.map((line, itemIdx) => {
                      const k = `${meal.id}_${itemIdx}`;
                      const checked = k in foodItemsChecked ? foodItemsChecked[k] : done;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => toggleSingleFoodItem(idx, itemIdx)}
                          className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl bg-white/6 px-2.5 py-1.5 text-left text-xs transition active:scale-[0.99]"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              checked
                                ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                                : 'border-white/35 bg-transparent'
                            }`}
                          >
                            {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>
                          <span
                            className={`leading-snug ${
                              checked ? 'text-slate-300 line-through' : 'text-white'
                            }`}
                          >
                            {line}
                          </span>
                        </button>
                      );
                    })}

                    {/* Custom added foods in this meal */}
                    {mealCustomFoods.map((cf) => (
                      <div
                        key={cf.id}
                        className="flex min-h-[38px] items-center justify-between gap-2 rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => toggleCustomFood(cf.id)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              cf.checked
                                ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                                : 'border-white/35'
                            }`}
                          >
                            {cf.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>
                          <span className={`truncate ${cf.checked ? 'text-white' : 'text-slate-400'}`}>
                            {cf.name}{' '}
                            <span className="tabular-nums text-[11px] text-cyan-200">
                              (+{cf.proteinG}g / {cf.kcal}kcal)
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCustomFood(cf.id)}
                          aria-label="删除自定义食物"
                          className="p-1 text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}

                    {/* Step-by-step dorm cooking guide for this meal */}
                    <div className="rounded-xl border border-amber-300/25 bg-amber-500/10 p-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMealRecipeIdx(openMealRecipeIdx === idx ? null : idx)
                        }
                        className="flex w-full items-center justify-between text-xs font-semibold text-amber-200"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <ChefHat className="h-3.5 w-3.5 text-amber-300" />
                          买了怎么做？（约 {effectiveCookMin} 分钟 ·{' '}
                          {effectiveMealMode === 'fresh_cook' ? '现煮热锅' : '快手小锅'}）
                        </span>
                        {openMealRecipeIdx === idx ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                      {openMealRecipeIdx === idx && (
                        <ol className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-amber-50/95">
                          {effectiveCookSteps.map((step, sIdx) => (
                            <li key={sIdx} className="flex gap-1.5">
                              <span className="tabular-nums flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-400/25 text-[10px] font-bold text-amber-200">
                                {sIdx + 1}
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    {/* Inline add custom food form */}
                    {addingMealIdx === idx ? (
                      <div className="space-y-2 rounded-xl border border-white/20 bg-slate-950/60 p-2.5">
                        <input
                          type="text"
                          value={newFoodName}
                          onChange={(e) => setNewFoodName(e.target.value)}
                          placeholder="输入吃了什么（如：水煮蛋 2 个 / 蛋白粉 1 勺）"
                          className="w-full rounded-lg border border-white/20 bg-white/10 px-2.5 py-2 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2 py-1.5 text-xs">
                            <span className="text-slate-300">蛋白(g)</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              value={newFoodProtein}
                              onChange={(e) => setNewFoodProtein(e.target.value)}
                              className="tabular-nums w-full bg-transparent text-right font-bold text-white focus:outline-none"
                            />
                          </div>
                          <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2 py-1.5 text-xs">
                            <span className="text-slate-300">热量</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              value={newFoodKcal}
                              onChange={(e) => setNewFoodKcal(e.target.value)}
                              className="tabular-nums w-full bg-transparent text-right font-bold text-white focus:outline-none"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleAddCustomFood(idx)}
                            className="flex-1 rounded-lg bg-cyan-400 py-1.5 text-xs font-bold text-slate-950"
                          >
                            保存并打卡
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingMealIdx(null)}
                            className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-slate-300"
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingMealIdx(idx)}
                        className="flex min-h-[34px] w-full items-center justify-center gap-1 rounded-xl border border-dashed border-white/25 text-xs font-medium text-cyan-200 hover:bg-white/6"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        记录额外吃了什么
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Dual Bottom Cards: Supplements Check-in + Xiaoxiang Supermarket Shopping */}
      <section className="grid grid-cols-2 gap-3">
        <div className="glass-card flex flex-col justify-between p-3.5">
          <h3 className="text-[14px] font-bold text-white">补剂打卡</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateTodayNutrition({ d3Taken: !todayLog.d3Taken })}
              className={`min-h-[32px] rounded-full border px-2.5 text-[11px] font-semibold ${
                todayLog.d3Taken
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                  : 'border-white/20 bg-white/8 text-slate-300'
              }`}
            >
              D3 {todayLog.d3Taken ? '✓' : ''}
            </button>
            <button
              type="button"
              onClick={() => onUpdateTodayNutrition({ bComplexTaken: !todayLog.bComplexTaken })}
              className={`min-h-[32px] rounded-full border px-2.5 text-[11px] font-semibold ${
                todayLog.bComplexTaken
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                  : 'border-white/20 bg-white/8 text-slate-300'
              }`}
            >
              B族 {todayLog.bComplexTaken ? '✓' : ''}
            </button>
            <button
              type="button"
              onClick={() => onUpdateTodayNutrition({ vitCWithBeef: !todayLog.vitCWithBeef })}
              className={`min-h-[32px] rounded-full border px-2.5 text-[11px] font-semibold ${
                todayLog.vitCWithBeef
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                  : 'border-white/20 bg-white/8 text-slate-300'
              }`}
            >
              维C随牛 {todayLog.vitCWithBeef ? '✓' : ''}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateTodayNutrition({ calciumSeparated: !todayLog.calciumSeparated })
              }
              className={`min-h-[32px] rounded-full border px-2.5 text-[10px] font-semibold ${
                todayLog.calciumSeparated
                  ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
                  : 'border-amber-400/50 bg-amber-500/20 text-amber-100'
              }`}
            >
              钙片避牛≥2h {todayLog.calciumSeparated ? '✓' : ''}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowShoppingModal(true)}
          className="glass-card flex flex-col justify-between p-3.5 text-left transition active:scale-[0.98]"
        >
          <div>
            <div className="flex items-center justify-between gap-1">
              <h3 className="truncate text-[14px] font-bold text-white">小象超市采买</h3>
              <ShoppingBasket className="h-4 w-4 shrink-0 text-cyan-300" />
            </div>
            <p className="tabular-nums mt-1.5 text-sm font-medium text-slate-200">
              待买 {pendingShoppingCount} 项
            </p>
            <p className="mt-0.5 truncate text-[11px] text-slate-300/80">
              {currentDayMenu.code} · {currentDayMenu.warmSoup}
            </p>
          </div>
          <div className="mt-2.5">
            <span className="glass-pill inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white">
              展开7日清单
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>
      </section>

      {/* Greens / Iodine / Sodium / Steps / Sleep Daily Compliance Strip */}
      <section className="glass-subcard p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onUpdateTodayNutrition({ leafyGreensG: todayLog.leafyGreensG >= 300 ? 0 : 300 })
            }
            className={`min-h-[34px] rounded-full border px-3 text-[11px] font-medium ${
              todayLog.leafyGreensG >= 300
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                : 'border-white/20 bg-white/8 text-slate-300'
            }`}
          >
            深绿叶菜 {todayLog.leafyGreensG}g/300g
          </button>
          <button
            type="button"
            onClick={() => onUpdateTodayNutrition({ iodineSource: !todayLog.iodineSource })}
            className={`min-h-[34px] rounded-full border px-3 text-[11px] font-medium ${
              todayLog.iodineSource
                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
                : 'border-white/20 bg-white/8 text-slate-300'
            }`}
          >
            海带/紫菜碘 {todayLog.iodineSource ? '✓' : ''}
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateTodayNutrition({ sodiumControlled: !todayLog.sodiumControlled })
            }
            className={`min-h-[34px] rounded-full border px-3 text-[11px] font-medium ${
              todayLog.sodiumControlled
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                : 'border-white/20 bg-white/8 text-slate-300'
            }`}
          >
            控钠(汤≤1/3) {todayLog.sodiumControlled ? '✓' : ''}
          </button>
          <button
            type="button"
            onClick={() => onUpdateTodayNutrition({ fishServing: !todayLog.fishServing })}
            className={`min-h-[34px] rounded-full border px-3 text-[11px] font-medium ${
              todayLog.fishServing
                ? 'border-sky-400/50 bg-sky-500/20 text-sky-100'
                : 'border-white/20 bg-white/8 text-slate-300'
            }`}
          >
            低汞鱼 EPA/DHA {todayLog.fishServing ? '✓' : ''}
          </button>
        </div>

        <div className="tabular-nums mt-3 flex items-center justify-between border-t border-white/12 pt-2.5 text-xs text-slate-200">
          <button
            type="button"
            onClick={openEditStats}
            className="inline-flex items-center gap-1.5"
          >
            <Footprints className="h-4 w-4 text-cyan-300" />
            <span>步数 {todayLog.steps.toLocaleString()}</span>
          </button>
          <button
            type="button"
            onClick={openEditStats}
            className="inline-flex items-center gap-1.5"
          >
            <Moon className="h-4 w-4 text-violet-300" />
            <span>睡眠 {todayLog.sleepHours}h</span>
          </button>
          <button
            type="button"
            onClick={openEditStats}
            className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-cyan-200"
          >
            修改数据
          </button>
        </div>
      </section>

      {/* Complete Daily & 7-Day Xiaoxiang Supermarket Modal (Portal z-[999]) */}
      <ModalPortal
        open={showShoppingModal}
        onClose={() => setShowShoppingModal(false)}
        title="完整采买清单（小象生鲜 + 宿舍囤货）"
        subtitle="包含当日生鲜、全部固定主食肉蛋奶与一周汇总用量"
      >
        <div className="space-y-3">
          {/* Mode Switcher: Daily Full vs 7-Day Consolidated */}
          <div className="flex items-center gap-2">
            <div className="glass-pill flex flex-1 p-1">
              <button
                type="button"
                onClick={() => setShoppingMode('daily')}
                className={`min-h-[34px] flex-1 rounded-full text-xs font-bold transition ${
                  shoppingMode === 'daily' ? 'glass-nav-active text-white' : 'text-slate-300'
                }`}
              >
                当日全量清单 ({fullDailyShopping.length}项)
              </button>
              <button
                type="button"
                onClick={() => setShoppingMode('weekly')}
                className={`min-h-[34px] flex-1 rounded-full text-xs font-bold transition ${
                  shoppingMode === 'weekly' ? 'glass-nav-active text-white' : 'text-slate-300'
                }`}
              >
                7日汇总囤货
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const list =
                  shoppingMode === 'daily'
                    ? fullDailyShopping
                    : [
                        ...weeklyShopping.freshWeekly,
                        ...weeklyShopping.stapleWeekly,
                        ...weeklyShopping.pantryWeekly,
                      ];
                const text = [
                  shoppingMode === 'daily'
                    ? `【FitForge ${currentDayMenu.code} 完整采买清单】`
                    : '【FitForge 7日汇总采购清单】',
                  ...list.map(
                    (it) => `${shoppingChecked[it.id] ? '✅' : '⬜'} ${it.name} — ${it.qty} (${it.tag})`
                  ),
                ].join('\n');
                navigator.clipboard?.writeText(text).catch(() => {});
                setCopiedShopHint(true);
                setTimeout(() => setCopiedShopHint(false), 2000);
              }}
              className="glass-pill inline-flex min-h-[40px] shrink-0 items-center gap-1 px-3 text-xs font-semibold text-cyan-200"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedShopHint ? '已复制' : '复制'}
            </button>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-[11px] text-rose-100">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-300" />
            <span>铁律：绝对禁用金枪鱼；D3/D6 固定吃低汞三文鱼/青花鱼/鲈鱼。</span>
          </div>

          {shoppingMode === 'daily' && (
            <>
              <div className="grid grid-cols-7 gap-1">
                {XIAOXIANG_7DAY_MENU.map((day) => (
                  <button
                    key={day.code}
                    type="button"
                    onClick={() => setSelectedMenuDay(day.dayIndex)}
                    className={`min-h-[36px] rounded-xl text-xs font-bold transition ${
                      selectedMenuDay === day.dayIndex
                        ? 'border border-cyan-300/70 bg-cyan-500/30 text-white'
                        : 'border border-white/15 bg-white/8 text-slate-300'
                    }`}
                  >
                    {day.code}
                  </button>
                ))}
              </div>

              <div className="glass-subcard space-y-1.5 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-bold text-white">
                    {activeTrackPlan.code} · {activeTrackPlan.dayTypeLabel}
                  </span>
                  <span className="tabular-nums text-cyan-200">
                    {activeTrackPlan.targetKcal} kcal / 蛋白 {activeTrackPlan.targetProteinG}g
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>⏱ {activeTrackPlan.prepTimeLabel} · 加水 {activeTrackPlan.waterMl}mL</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleSetDayMode(dayMode === 'quick_warm' ? 'fresh_cook' : 'quick_warm')
                    }
                    className="rounded-full bg-cyan-500/20 px-2 py-0.5 font-semibold text-cyan-200"
                  >
                    {dayMode === 'quick_warm' ? '切换现煮版清单' : '切换快手版清单'}
                  </button>
                </div>

                {/* Step-by-step cooking tutorial for the selected day's groceries */}
                <div className="mt-2 border-t border-white/12 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowDayRecipe((v) => !v)}
                    className="flex w-full items-center justify-between text-xs font-bold text-amber-200"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ChefHat className="h-4 w-4 text-amber-300" />
                      买了怎么做（{activeTrackPlan.code} {dayMode === 'fresh_cook' ? '现煮分步' : '快手分步'}）
                    </span>
                    {showDayRecipe ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  {showDayRecipe && (
                    <ol className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-slate-100">
                      {activeTrackPlan.cookingSteps.map((st, idx) => (
                        <li key={idx} className="flex gap-1.5">
                          <span className="tabular-nums flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-400/25 text-[10px] font-bold text-amber-200">
                            {idx + 1}
                          </span>
                          <span>{st}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Categorized Checklist Sections */}
          {(shoppingMode === 'daily'
            ? [
                {
                  title: '🥬 1. 小象超市今日生鲜必买',
                  items: fullDailyShopping.filter((i) => i.category === 'fresh'),
                },
                {
                  title: '🥩 2. 今日全套主食与肉蛋奶（核对库存，缺了就买）',
                  items: fullDailyShopping.filter((i) => i.category === 'staple'),
                },
                {
                  title: '🧂 3. 冲调干货 / 碘来源与补剂核对',
                  items: fullDailyShopping.filter((i) => i.category === 'pantry'),
                },
              ]
            : [
                { title: '🥬 1. 一周小象超市生鲜与低汞鱼汇总', items: weeklyShopping.freshWeekly },
                { title: '🥩 2. 一周固定主食与肉蛋奶囤货总量', items: weeklyShopping.stapleWeekly },
                { title: '🧂 3. 一周冲调、海藻碘与补剂核对', items: weeklyShopping.pantryWeekly },
              ]
          ).map((group) => (
            <div key={group.title} className="space-y-1.5">
              <div className="text-xs font-bold text-cyan-200">{group.title}</div>
              {group.items.map((item) => {
                const bought = Boolean(shoppingChecked[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleShoppingItem(item.id)}
                    className="glass-subcard flex min-h-[46px] w-full items-center justify-between gap-2 px-3 py-2 text-left"
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[13px] font-semibold leading-snug ${
                          bought ? 'text-slate-400 line-through' : 'text-white'
                        }`}
                      >
                        {item.name}
                      </div>
                      <div className="tabular-nums text-[11px] text-slate-300">
                        {item.qty} · {item.tag}
                      </div>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        bought
                          ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                          : 'border-white/30'
                      }`}
                    >
                      {bought && <Check className="h-4 w-4 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}

          {/* Add Custom Shopping Item */}
          <div className="space-y-2 border-t border-white/14 pt-3">
            <div className="text-xs font-semibold text-slate-300">手动补充想买的东西</div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newShopName}
                onChange={(e) => setNewShopName(e.target.value)}
                placeholder="物品名（如：脱脂酸奶 / 苹果）"
                className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-white/20 bg-white/10 px-3 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
              <input
                type="text"
                value={newShopQty}
                onChange={(e) => setNewShopQty(e.target.value)}
                placeholder="数量"
                className="min-h-[40px] w-20 shrink-0 rounded-xl border border-white/20 bg-white/10 px-2.5 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const n = newShopName.trim();
                  if (!n) return;
                  setCustomShopping((prev) => [
                    ...prev,
                    {
                      id: `custom_shop_${Date.now()}`,
                      name: n,
                      qty: newShopQty.trim() || '1份',
                      tag: '自定义添加',
                      category: 'fresh',
                    },
                  ]);
                  setNewShopName('');
                  setNewShopQty('');
                }}
                className="min-h-[40px] shrink-0 rounded-xl bg-cyan-400 px-3 text-xs font-bold text-slate-950"
              >
                添加
              </button>
            </div>
          </div>
        </div>
      </ModalPortal>

      {/* Edit Today's Nutrition / Steps / Sleep Modal (Portal z-[999]) */}
      <ModalPortal
        open={showEditStatsModal}
        onClose={() => setShowEditStatsModal(false)}
        title="修改今日饮食与生活数据"
        subtitle="所有数值修改后立即持久化保存"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { key: 'proteinG', label: '蛋白质 (g)' },
                { key: 'caloriesKcal', label: '总热量 (kcal)' },
                { key: 'carbsG', label: '碳水 (g)' },
                { key: 'fatG', label: '脂肪 (g)' },
                { key: 'waterL', label: '饮水 (L)' },
                { key: 'leafyGreensG', label: '深绿叶菜 (g)' },
                { key: 'steps', label: '今日步数' },
                { key: 'sleepHours', label: '昨晚睡眠 (h)' },
              ] as const
            ).map((f) => (
              <div key={f.key} className="glass-subcard p-2.5">
                <label className="block text-[11px] text-slate-300">{f.label}</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step={f.key === 'waterL' || f.key === 'sleepHours' ? '0.1' : '1'}
                  value={editDraft[f.key]}
                  onChange={(e) =>
                    setEditDraft((prev) => ({ ...prev, [f.key]: e.target.value }))
                  }
                  className="tabular-nums mt-1 w-full bg-transparent text-base font-bold text-white focus:outline-none"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveEditedStats}
            className="cta-complete-set mt-2 w-full text-sm font-bold text-white"
          >
            保存今日数据
          </button>
        </div>
      </ModalPortal>

      {/* Quick Body Weight & Waist Update Modal (triggers live adaptive targets) */}
      <ModalPortal
        open={showBodyModal}
        onClose={() => setShowBodyModal(false)}
        title="更新身体数据（自动重算食谱目标）"
        subtitle="输入最新体重与空腹腰围，系统自动重算蛋白、热量与主食份量"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-subcard p-3">
              <label className="block text-[11px] text-slate-300">当前体重 (kg)</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={bodyWeightDraft}
                onChange={(e) => setBodyWeightDraft(e.target.value)}
                className="tabular-nums mt-1 w-full bg-transparent text-xl font-bold text-white focus:outline-none"
              />
            </div>
            <div className="glass-subcard p-3">
              <label className="block text-[11px] text-slate-300">空腹腰围 (cm)</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={bodyWaistDraft}
                onChange={(e) => setBodyWaistDraft(e.target.value)}
                className="tabular-nums mt-1 w-full bg-transparent text-xl font-bold text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-cyan-300/25 bg-cyan-500/10 p-3 text-xs text-cyan-50">
            <div className="font-bold text-cyan-200">自动调节规则</div>
            <ul className="mt-1 space-y-1 text-[11px] text-slate-200">
              <li>• 蛋白目标随体重自动按 1.93~2.02 g/kg 浮动</li>
              <li>• 力量停滞且腰围不动 → 训练日自动 +120kcal（+30g 碳水）</li>
              <li>• 10 天腰围上升 ≥ 0.3cm → 休息日自动 -100kcal（蛋白不变）</li>
              <li>• 腰围掉过快且掉力量 → 自动加碳 +35g 与蛋白 +8g 护肌</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => {
              const w = Math.max(40, Number((parseFloat(bodyWeightDraft) || state.userProfile.weightKg).toFixed(1)));
              const waist = Math.max(50, Number((parseFloat(bodyWaistDraft) || latestWaistCm).toFixed(1)));
              onUpdateBodyStats?.(w, waist);
              setShowBodyModal(false);
            }}
            className="cta-complete-set w-full text-sm font-bold text-white"
          >
            保存并立即自动调整食谱目标
          </button>
        </div>
      </ModalPortal>
    </div>
  );
};
