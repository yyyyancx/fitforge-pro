import type { AppStateV3, BodyMetricEntry, NutritionDayLog, UserProfile, WorkoutLog } from '../types/schema';
import { DEFAULT_EXERCISES } from './exercises';

export const DEFAULT_USER_PROFILE: UserProfile = {
  weightKg: 74,
  cycleMode: '4on_1off',
  cycleLengthDays: 30,
  proteinTargetG: [143, 149],
  trainKcalTarget: [2280, 2380],
  restKcalTarget: 1960,
  dormMode: true,
  bannedFoods: ['金枪鱼'],
  ownedSupplements: [
    "Doctor's Best 维生素 D3 (2000 IU)",
    '复合维生素 B 族',
    '维生素 C (100 mg)',
    '钙片',
    '海带/裙带菜干/紫菜（碘来源）',
  ],
};

export interface DormMealPlanItem {
  id: 'breakfast' | 'lunch' | 'preworkout' | 'dinner';
  label: string;
  trainTitle: string;
  restTitle: string;
  proteinG: number;
  trainKcal: number;
  restKcal: number;
  itemsTrain: string[];
  itemsRest: string[];
  supplementHint?: string;
}

export const DORM_FIXED_MEALS: DormMealPlanItem[] = [
  {
    id: 'breakfast',
    label: '早餐',
    trainTitle: '早餐 · 热牛奶可可亚麻吐司 · 34g',
    restTitle: '早餐 · 热牛奶可可吐司(1片) · 28g',
    proteinG: 34,
    trainKcal: 620,
    restKcal: 495,
    itemsTrain: [
      '焙脆园酵母蛋白全麦吐司 2 片（100g）',
      '完达山纯牛奶 200mL（电煮锅微温）',
      '平衡大师生可可粉 5g + 西乡街熟黄金亚麻籽粉 20g',
    ],
    itemsRest: [
      '焙脆园酵母蛋白全麦吐司 1 片（50g）',
      '完达山纯牛奶 200mL（电煮锅微温）',
      '平衡大师生可可粉 5g + 西乡街熟黄金亚麻籽粉 20g',
    ],
    supplementHint: '随奶/亚麻籽脂溶性同服：D3 2000 IU + 复合 B 族',
  },
  {
    id: 'lunch',
    label: '午餐',
    trainTitle: '午餐 · 鸭腿鸡胸荞麦热汤面 · 44g',
    restTitle: '午餐 · 鸭腿鸡胸荞麦面(1包) · 42g',
    proteinG: 44,
    trainKcal: 680,
    restKcal: 530,
    itemsTrain: [
      '冷卡 0 脂荞麦面 2 包（120g）电煮锅热煮',
      '光合力量去皮鸭腿 1 包（110g）',
      '光合力量鸡胸肉 1 包（100g）',
      '当日小象超市深色绿叶菜 150g（汤底最多喝 1/3 控钠）',
    ],
    itemsRest: [
      '冷卡 0 脂荞麦面 1 包（60g）电煮锅热煮',
      '光合力量去皮鸭腿 1 包（110g）',
      '光合力量鸡胸肉 1 包（100g）',
      '当日小象超市深色绿叶菜 150g（汤底最多喝 1/3 控钠）',
    ],
  },
  {
    id: 'preworkout',
    label: '练前加餐',
    trainTitle: '练前 · 温热蒸红薯条 + 香蕉 · 6g',
    restTitle: '加餐 · 温热蒸红薯条 + 暖茶 · 4g',
    proteinG: 6,
    trainKcal: 260,
    restKcal: 175,
    itemsTrain: [
      '炭时光蒸红薯条 1 份（50g，隔水温热）',
      '小象香蕉 1 根（约 100g）',
    ],
    itemsRest: [
      '炭时光蒸红薯条 1 份（50g，隔水温热）',
      '温热白水/无糖淡茶 300mL',
    ],
    supplementHint: '若早间未服钙片，可于早餐后 2h 或睡前服（距晚卤牛肉 >= 2h）',
  },
  {
    id: 'dinner',
    label: '晚餐',
    trainTitle: '晚餐 · 五香卤牛肉鸡胸暖汤面 · 62g',
    restTitle: '晚餐 · 卤牛肉鸡胸荞麦汤(1包) · 60g',
    proteinG: 62,
    trainKcal: 740,
    restKcal: 580,
    itemsTrain: [
      '原初家牛五香卤牛肉 1 包（100g，卤汁最多喝 1/3）',
      '光合力量鸡胸肉 1 包（100g，鱼类日替换为低汞鱼）',
      '冷卡 0 脂荞麦面 2 包（120g）+ 绿叶菜 150g 煮暖汤',
    ],
    itemsRest: [
      '原初家牛五香卤牛肉 1 包（100g，卤汁最多喝 1/3）',
      '光合力量鸡胸肉 1 包（100g）',
      '冷卡 0 脂荞麦面 1 包（60g）+ 绿叶菜 150g 煮暖汤',
    ],
    supplementHint: '铁律：随卤牛肉红肉餐同服维 C 100mg 促铁吸收；严禁与钙片同服！',
  },
];

export interface XiaoxiangDayMenu {
  dayIndex: number; // 1..7
  code: string; // D1..D7
  isTrainingDay: boolean;
  dayTypeLabel: string;
  targetKcal: number;
  targetProteinG: number;
  greensDish: string;
  warmSoup: string;
  fishSwap?: string;
  hasIodine: boolean;
  hasFish: boolean;
  shoppingItems: { id: string; name: string; qty: string; tag: string }[];
  dormPotTip: string;
}

/**
 * 7 日小象超市冬日宿舍低功率电煮锅温食食谱清单（严禁金枪鱼）
 */
export const XIAOXIANG_7DAY_MENU: XiaoxiangDayMenu[] = [
  {
    dayIndex: 1,
    code: 'D1',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 推日',
    targetKcal: 2320,
    targetProteinG: 146,
    greensDish: '清烫上海青 300g',
    warmSoup: '裙带菜鸡蛋暖汤',
    hasIodine: true,
    hasFish: false,
    shoppingItems: [
      { id: 'd1_veg', name: '小象上海青', qty: '300g', tag: '深绿叶菜' },
      { id: 'd1_egg', name: '可生食鲜鸡蛋', qty: '2枚', tag: '暖汤' },
      { id: 'd1_banana', name: '佳沛/小象香蕉', qty: '2根', tag: '练前碳水' },
    ],
    dormPotTip: '小功率锅水开后下干裙带菜 3 分钟，打蛋花并烫熟上海青，少盐喝汤 <= 1/3。',
  },
  {
    dayIndex: 2,
    code: 'D2',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 拉日',
    targetKcal: 2330,
    targetProteinG: 147,
    greensDish: '蒜蓉清煮娃娃菜 300g',
    warmSoup: '紫菜嫩豆腐温汤',
    hasIodine: true,
    hasFish: false,
    shoppingItems: [
      { id: 'd2_veg', name: '高山娃娃菜', qty: '300g', tag: '蔬菜' },
      { id: 'd2_tofu', name: '内酯嫩豆腐', qty: '1盒(150g)', tag: '暖汤' },
      { id: 'd2_garlic', name: '剥皮大蒜', qty: '1小袋', tag: '提香' },
    ],
    dormPotTip: '豆腐切块与紫菜小火煮 4 分钟，滴 3 滴香油出锅暖胃。',
  },
  {
    dayIndex: 3,
    code: 'D3',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 腿日 (EPA/DHA鱼日)',
    targetKcal: 2360,
    targetProteinG: 148,
    greensDish: '焯水嫩菠菜 300g',
    warmSoup: '冰鲜三文鱼排 120g（替晚鸡胸）+ 姜片暖汤',
    fishSwap: '冰鲜三文鱼排 120g 替换晚餐鸡胸肉（低汞 EPA/DHA，禁用金枪鱼）',
    hasIodine: false,
    hasFish: true,
    shoppingItems: [
      { id: 'd3_fish', name: '冰鲜三文鱼排（无金枪鱼）', qty: '120g', tag: 'EPA/DHA' },
      { id: 'd3_veg', name: '嫩菠菜', qty: '300g', tag: '深绿叶菜' },
      { id: 'd3_ginger', name: '老姜/柠檬片', qty: '少许', tag: '去腥' },
    ],
    dormPotTip: '菠菜先沸水焯 40 秒去草酸；三文鱼排隔水蒸或小锅姜片清煮 6 分钟。',
  },
  {
    dayIndex: 4,
    code: 'D4',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 上肢强化',
    targetKcal: 2310,
    targetProteinG: 146,
    greensDish: '白灼球生菜 300g',
    warmSoup: '番茄冬瓜海带暖汤',
    hasIodine: true,
    hasFish: false,
    shoppingItems: [
      { id: 'd4_veg', name: '罗马生菜/球生菜', qty: '300g', tag: '深绿叶菜' },
      { id: 'd4_tomato', name: '沙瓤番茄', qty: '1个', tag: '暖汤' },
      { id: 'd4_melon', name: '去皮冬瓜块', qty: '150g', tag: '暖汤' },
    ],
    dormPotTip: '番茄切块煮出红汁后下冬瓜与海带结小火焖 8 分钟，低钠解腻。',
  },
  {
    dayIndex: 5,
    code: 'D5',
    isTrainingDay: false,
    dayTypeLabel: '休息日 · 低碳恢复',
    targetKcal: 1960,
    targetProteinG: 144,
    greensDish: '清烫油麦菜 300g',
    warmSoup: '紫菜蛋花暖汤（吐司减至1片、午晚荞麦面各1包）',
    hasIodine: true,
    hasFish: false,
    shoppingItems: [
      { id: 'd5_veg', name: '鲜嫩油麦菜', qty: '300g', tag: '深绿叶菜' },
      { id: 'd5_egg', name: '鲜鸡蛋', qty: '1枚', tag: '暖汤' },
    ],
    dormPotTip: '休息日严格执行碳水回调：早餐 1 片吐司，午/晚荞麦面各 1 包，保持 8k~10k 步主动恢复。',
  },
  {
    dayIndex: 6,
    code: 'D6',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 推日 (EPA/DHA鱼日)',
    targetKcal: 2340,
    targetProteinG: 149,
    greensDish: '白灼芥兰 300g',
    warmSoup: '青花鱼或鲈鱼 130g（替午鸡胸）+ 姜葱清汤',
    fishSwap: '冰鲜青花鱼或去骨鲈鱼 130g 替换午餐鸡胸肉（低汞 EPA/DHA，禁用金枪鱼）',
    hasIodine: false,
    hasFish: true,
    shoppingItems: [
      { id: 'd6_fish', name: '去骨青花鱼/鲈鱼柳（无金枪鱼）', qty: '130g', tag: 'EPA/DHA' },
      { id: 'd6_veg', name: '嫩芥兰', qty: '300g', tag: '深绿叶菜' },
      { id: 'd6_banana', name: '香蕉', qty: '2根', tag: '练前碳水' },
    ],
    dormPotTip: '青花鱼/鲈鱼柳加姜丝料酒小火煮 5~6 分钟，肉质嫩滑，无油烟适配宿舍小锅。',
  },
  {
    dayIndex: 7,
    code: 'D7',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 拉日',
    targetKcal: 2320,
    targetProteinG: 146,
    greensDish: '菌菇娃娃菜热锅 300g',
    warmSoup: '紫菜温汤',
    hasIodine: true,
    hasFish: false,
    shoppingItems: [
      { id: 'd7_veg', name: '娃娃菜 + 白玉菇/蟹味菇', qty: '300g', tag: '暖锅' },
      { id: 'd7_seaweed', name: '免洗头水紫菜干', qty: '1小撮(5g)', tag: '碘来源' },
      { id: 'd7_banana', name: '小象香蕉', qty: '1~2根', tag: '练前碳水' },
    ],
    dormPotTip: '菌菇与娃娃菜同锅慢炖 7 分钟，天然提鲜几乎无需额外加盐。',
  },
];

export interface FullShoppingEntry {
  id: string;
  name: string;
  qty: string;
  tag: string;
  category: 'fresh' | 'staple' | 'pantry';
}

/**
 * 获取单日完整采买清单（小象超市当日生鲜 + 当日全部固定主食/肉蛋奶 + 干货补剂核对）
 */
export function getDailyFullShoppingList(day: XiaoxiangDayMenu): FullShoppingEntry[] {
  const fresh: FullShoppingEntry[] = day.shoppingItems.map((item) => ({
    ...item,
    category: 'fresh',
  }));

  const isTrain = day.isTrainingDay;
  const chickenPacks = day.hasFish ? 1 : 2; // D3 替晚鸡胸, D6 替午鸡胸
  const noodlePacks = isTrain ? 4 : 2; // 训练日午2+晚2=4包, 休息日午1+晚1=2包
  const toastSlices = isTrain ? 2 : 1;

  const staples: FullShoppingEntry[] = [
    {
      id: `${day.code}_toast`,
      name: '焙脆园酵母蛋白全麦吐司',
      qty: `${toastSlices}片 (${toastSlices * 50}g)`,
      tag: '早餐主食',
      category: 'staple',
    },
    {
      id: `${day.code}_milk`,
      name: '完达山纯牛奶',
      qty: '1盒 (200mL)',
      tag: '早餐热饮',
      category: 'staple',
    },
    {
      id: `${day.code}_noodles`,
      name: '冷卡 0 脂荞麦面',
      qty: `${noodlePacks}包 (${noodlePacks * 60}g)`,
      tag: isTrain ? '午2包+晚2包' : '休息日午1+晚1',
      category: 'staple',
    },
    {
      id: `${day.code}_duck`,
      name: '光合力量去皮鸭腿',
      qty: '1包 (110g)',
      tag: '午餐蛋白',
      category: 'staple',
    },
    {
      id: `${day.code}_chicken`,
      name: '光合力量即食鸡胸肉',
      qty: `${chickenPacks}包 (${chickenPacks * 100}g)`,
      tag: day.hasFish ? '另1包已换低汞鱼' : '午1包+晚1包',
      category: 'staple',
    },
    {
      id: `${day.code}_beef`,
      name: '原初家牛五香卤牛肉',
      qty: '1包 (100g)',
      tag: '晚餐红肉(配维C)',
      category: 'staple',
    },
    {
      id: `${day.code}_sweetpotato`,
      name: '炭时光蒸红薯条',
      qty: '1份 (50g)',
      tag: '练前/加餐碳水',
      category: 'staple',
    },
  ];

  const pantry: FullShoppingEntry[] = [
    {
      id: `${day.code}_cocoa_flax`,
      name: '平衡大师生可可粉 5g + 西乡街熟黄金亚麻籽粉 20g',
      qty: '1份',
      tag: '早餐冲调',
      category: 'pantry',
    },
    {
      id: `${day.code}_iodine`,
      name: '干裙带菜 / 紫菜 / 海带结',
      qty: day.hasIodine ? '今日必吃(5~10g)' : '常备库存',
      tag: '碘来源',
      category: 'pantry',
    },
    {
      id: `${day.code}_supps`,
      name: 'D3(2000IU) + 复合B族 + 维C(100mg) + 钙片',
      qty: '每日份',
      tag: '补剂库存核对',
      category: 'pantry',
    },
  ];

  return [...fresh, ...staples, ...pantry];
}

/**
 * 7 日全周期汇总采购单（方便一次性核对网购囤货 + 小象超市分日生鲜）
 */
export function getWeeklyConsolidatedShoppingList(): {
  freshWeekly: FullShoppingEntry[];
  stapleWeekly: FullShoppingEntry[];
  pantryWeekly: FullShoppingEntry[];
} {
  const freshWeekly: FullShoppingEntry[] = [
    { id: 'wk_f1', name: '冰鲜三文鱼排（D3 · 严禁金枪鱼）', qty: '120g', tag: 'EPA/DHA鱼日', category: 'fresh' },
    { id: 'wk_f2', name: '去骨青花鱼或鲈鱼柳（D6 · 严禁金枪鱼）', qty: '130g', tag: 'EPA/DHA鱼日', category: 'fresh' },
    { id: 'wk_f3', name: '上海青(D1) / 娃娃菜(D2,D7) / 菠菜(D3)', qty: '各300g (共1.2kg)', tag: '深绿叶菜', category: 'fresh' },
    { id: 'wk_f4', name: '生菜(D4) / 油麦菜(D5) / 芥兰(D6)', qty: '各300g (共900g)', tag: '深绿叶菜', category: 'fresh' },
    { id: 'wk_f5', name: '小象香蕉', qty: '6~8根', tag: '训练日练前', category: 'fresh' },
    { id: 'wk_f6', name: '鲜鸡蛋(3枚) + 内酯豆腐(1盒) + 番茄冬瓜菌菇', qty: '暖汤组合', tag: '电煮锅暖汤', category: 'fresh' },
  ];

  const stapleWeekly: FullShoppingEntry[] = [
    { id: 'wk_s1', name: '冷卡 0 脂荞麦面（60g/包）', qty: '26 包', tag: '6训练日×4 + 1休息日×2', category: 'staple' },
    { id: 'wk_s2', name: '光合力量即食鸡胸肉（100g/包）', qty: '12 包', tag: 'D3/D6各减1包换鱼', category: 'staple' },
    { id: 'wk_s3', name: '光合力量去皮鸭腿（110g/包）', qty: '7 包', tag: '每日午餐1包', category: 'staple' },
    { id: 'wk_s4', name: '原初家牛五香卤牛肉（100g/包）', qty: '7 包', tag: '每日晚餐1包', category: 'staple' },
    { id: 'wk_s5', name: '焙脆园酵母蛋白全麦吐司（50g/片）', qty: '13 片', tag: '6训练日×2 + 1休息日×1', category: 'staple' },
    { id: 'wk_s6', name: '完达山纯牛奶（200mL/盒）', qty: '7 盒', tag: '每日早餐1盒', category: 'staple' },
    { id: 'wk_s7', name: '炭时光蒸红薯条（50g/份）', qty: '7 份', tag: '每日练前/加餐', category: 'staple' },
  ];

  const pantryWeekly: FullShoppingEntry[] = [
    { id: 'wk_p1', name: '平衡大师生可可粉 + 西乡街熟黄金亚麻籽粉', qty: '35g + 140g', tag: '早餐一周用量', category: 'pantry' },
    { id: 'wk_p2', name: '裙带菜干 / 紫菜干 / 海带结', qty: '每周3~4次', tag: '碘来源常备', category: 'pantry' },
    { id: 'wk_p3', name: '老姜 + 蒜瓣 + 少量低钠酱油/香油', qty: '1套', tag: '去腥提鲜控钠', category: 'pantry' },
    { id: 'wk_p4', name: '补剂核对：D3 / 复合B族 / 维C 100mg / 钙片', qty: '7日份', tag: '钙片避牛肉≥2h', category: 'pantry' },
  ];

  return { freshWeekly, stapleWeekly, pantryWeekly };
}

function daysAgoIso(daysAgo: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createSeedAppState(referenceDate: Date = new Date()): AppStateV3 {
  const today = daysAgoIso(0, referenceDate);

  // Seed realistic 30-day body metrics (waist trending down from 82.0 -> 81.2 cm, weight stable ~74kg)
  const bodyMetrics: BodyMetricEntry[] = [
    { date: daysAgoIso(28, referenceDate), waistCm: 82.0, weightKg: 74.2 },
    { date: daysAgoIso(23, referenceDate), waistCm: 81.9, weightKg: 74.1 },
    { date: daysAgoIso(18, referenceDate), waistCm: 81.8, weightKg: 74.0 },
    { date: daysAgoIso(13, referenceDate), waistCm: 81.6, weightKg: 74.1 },
    { date: daysAgoIso(9, referenceDate), waistCm: 81.5, weightKg: 74.0 },
    { date: daysAgoIso(5, referenceDate), waistCm: 81.3, weightKg: 73.9 },
    { date: today, waistCm: 81.2, weightKg: 74.0 },
  ];

  // Seed 4-on-1-off workouts over past 28 days showing progressive overload on Bench / Squat / Pullup / RDL
  const workouts: WorkoutLog[] = [];
  const pattern: ('push' | 'pull' | 'legs' | 'upper' | 'rest')[] = [
    'push',
    'pull',
    'legs',
    'upper',
    'rest',
  ];

  let cycleIdx = 0;
  for (let d = 27; d >= 1; d--) {
    const slot = pattern[cycleIdx % 5];
    cycleIdx++;
    if (slot === 'rest') continue;

    const cycleNum = Math.floor((27 - d) / 5); // 0..5
    const dateStr = daysAgoIso(d, referenceDate);

    if (slot === 'push') {
      const benchW = 72.5 + cycleNum * 1.25;
      const incW = 24 + cycleNum * 1;
      workouts.push({
        sessionId: `seed_${dateStr}_push`,
        date: dateStr,
        dayType: 'push',
        startedAt: `${dateStr}T16:30:00.000Z`,
        completedAt: `${dateStr}T17:35:00.000Z`,
        readinessStatus: 'GREEN',
        soreness: 2,
        exerciseLogs: [
          {
            exerciseId: 'barbell_bench_press',
            sets: [
              { setNumber: 1, type: 'working', weightKg: benchW, reps: 7, rir: 2, completed: true },
              { setNumber: 2, type: 'working', weightKg: benchW, reps: 7, rir: 2, completed: true },
              { setNumber: 3, type: 'working', weightKg: benchW, reps: 6, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'incline_db_press',
            sets: [
              { setNumber: 1, type: 'working', weightKg: incW, reps: 10, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: incW, reps: 10, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: incW, reps: 9, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'overhead_db_press',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 20, reps: 10, rir: 2, completed: true },
              { setNumber: 2, type: 'working', weightKg: 20, reps: 9, rir: 2, completed: true },
              { setNumber: 3, type: 'working', weightKg: 20, reps: 9, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'cable_chest_fly',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 15, reps: 14, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 15, reps: 13, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'cable_lateral_raise',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 7, reps: 16, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 7, reps: 15, rir: 0, completed: true },
              { setNumber: 3, type: 'working', weightKg: 7, reps: 15, rir: 0, completed: true },
            ],
          },
          {
            exerciseId: 'overhead_cable_triceps_ext',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 22.5, reps: 12, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 22.5, reps: 12, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 22.5, reps: 11, rir: 1, completed: true },
            ],
          },
        ],
        totalVolumeKg: 4320 + cycleNum * 180,
        prCount: cycleNum === 5 ? 1 : 0,
      });
    } else if (slot === 'pull') {
      const pullAdded = 5 + cycleNum * 1.5;
      workouts.push({
        sessionId: `seed_${dateStr}_pull`,
        date: dateStr,
        dayType: 'pull',
        startedAt: `${dateStr}T16:30:00.000Z`,
        completedAt: `${dateStr}T17:32:00.000Z`,
        readinessStatus: 'GREEN',
        soreness: 2,
        exerciseLogs: [
          {
            exerciseId: 'weighted_pullup',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 74 + pullAdded, addedLoadKg: pullAdded, reps: 8, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 74 + pullAdded, addedLoadKg: pullAdded, reps: 8, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 74 + pullAdded, addedLoadKg: pullAdded, reps: 7, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'chest_supported_row',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 24, reps: 10, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 24, reps: 10, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 24, reps: 10, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'lat_pulldown_neutral',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 55, reps: 11, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 55, reps: 11, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 55, reps: 10, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'cable_face_pull',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 17.5, reps: 15, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 17.5, reps: 15, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 17.5, reps: 14, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'incline_db_curl',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 12, reps: 12, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 12, reps: 12, rir: 0, completed: true },
              { setNumber: 3, type: 'working', weightKg: 12, reps: 11, rir: 0, completed: true },
            ],
          },
        ],
        totalVolumeKg: 4850 + cycleNum * 150,
        prCount: cycleNum === 5 ? 1 : 0,
      });
    } else if (slot === 'legs') {
      const squatW = 90 + cycleNum * 1.5;
      const rdlW = 80 + cycleNum * 1.25;
      workouts.push({
        sessionId: `seed_${dateStr}_legs`,
        date: dateStr,
        dayType: 'legs',
        startedAt: `${dateStr}T16:30:00.000Z`,
        completedAt: `${dateStr}T17:40:00.000Z`,
        readinessStatus: 'GREEN',
        soreness: 2,
        exerciseLogs: [
          {
            exerciseId: 'barbell_back_squat',
            sets: [
              { setNumber: 1, type: 'working', weightKg: squatW, reps: 7, rir: 2, completed: true },
              { setNumber: 2, type: 'working', weightKg: squatW, reps: 7, rir: 2, completed: true },
              { setNumber: 3, type: 'working', weightKg: squatW, reps: 6, rir: 2, completed: true },
            ],
          },
          {
            exerciseId: 'romanian_deadlift',
            sets: [
              { setNumber: 1, type: 'working', weightKg: rdlW, reps: 10, rir: 2, completed: true },
              { setNumber: 2, type: 'working', weightKg: rdlW, reps: 10, rir: 2, completed: true },
              { setNumber: 3, type: 'working', weightKg: rdlW, reps: 9, rir: 2, completed: true },
            ],
          },
          {
            exerciseId: 'leg_press_45',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 120, reps: 12, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 120, reps: 12, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 120, reps: 12, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'seated_leg_curl',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 45, reps: 13, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 45, reps: 12, rir: 0, completed: true },
              { setNumber: 3, type: 'working', weightKg: 45, reps: 12, rir: 0, completed: true },
            ],
          },
          {
            exerciseId: 'standing_calf_raise',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 50, reps: 16, rir: 0, completed: true },
              { setNumber: 2, type: 'working', weightKg: 50, reps: 15, rir: 0, completed: true },
              { setNumber: 3, type: 'working', weightKg: 50, reps: 15, rir: 0, completed: true },
            ],
          },
        ],
        totalVolumeKg: 9420 + cycleNum * 210,
        prCount: 0,
      });
    } else {
      workouts.push({
        sessionId: `seed_${dateStr}_upper`,
        date: dateStr,
        dayType: 'upper',
        startedAt: `${dateStr}T16:30:00.000Z`,
        completedAt: `${dateStr}T17:25:00.000Z`,
        readinessStatus: 'YELLOW',
        soreness: 3,
        exerciseLogs: [
          {
            exerciseId: 'machine_incline_press',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 55, reps: 10, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 55, reps: 10, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 55, reps: 9, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'single_arm_lat_pulldown',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 22.5, reps: 12, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 22.5, reps: 12, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 22.5, reps: 11, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'reverse_pec_deck',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 35, reps: 15, rir: 0, completed: true },
              { setNumber: 2, type: 'working', weightKg: 35, reps: 15, rir: 0, completed: true },
              { setNumber: 3, type: 'working', weightKg: 35, reps: 14, rir: 0, completed: true },
            ],
          },
          {
            exerciseId: 'triceps_rope_pushdown',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 25, reps: 13, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 25, reps: 13, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 25, reps: 12, rir: 1, completed: true },
            ],
          },
          {
            exerciseId: 'cable_crunch',
            sets: [
              { setNumber: 1, type: 'working', weightKg: 32.5, reps: 15, rir: 1, completed: true },
              { setNumber: 2, type: 'working', weightKg: 32.5, reps: 15, rir: 1, completed: true },
              { setNumber: 3, type: 'working', weightKg: 32.5, reps: 14, rir: 1, completed: true },
            ],
          },
        ],
        totalVolumeKg: 4910 + cycleNum * 120,
        prCount: 0,
      });
    }
  }

  // Seed 10 days of nutrition logs including today (3/4 meals checked, 145g/146g protein visually matching mockup)
  const nutritionLogs: NutritionDayLog[] = [];
  for (let d = 9; d >= 1; d--) {
    const isRest = d % 5 === 0;
    nutritionLogs.push({
      date: daysAgoIso(d, referenceDate),
      isTrainingDay: !isRest,
      proteinG: isRest ? 144 : 146,
      caloriesKcal: isRest ? 1960 : 2310,
      carbsG: isRest ? 190 : 248,
      fatG: isRest ? 58 : 62,
      waterL: 2.6,
      leafyGreensG: 300,
      fishServing: d === 3 || d === 7,
      calciumSeparated: true,
      vitCWithBeef: true,
      iodineSource: d % 2 === 1,
      sodiumControlled: true,
      d3Taken: true,
      bComplexTaken: true,
      mealsChecked: [true, true, true, true],
      steps: 9100,
      sleepHours: 7.7,
    });
  }

  nutritionLogs.push({
    date: today,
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
    shoppingChecked: {},
    steps: 8640,
    sleepHours: 7.8,
  });

  return {
    schemaVersion: 3,
    userProfile: DEFAULT_USER_PROFILE,
    exercises: DEFAULT_EXERCISES,
    workouts,
    activeSession: null,
    nutritionLogs,
    bodyMetrics,
    settings: {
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
    },
  };
}
