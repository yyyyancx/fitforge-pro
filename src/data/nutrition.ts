import type {
  AppStateV4,
  BodyMetricEntry,
  NutritionDayLog,
  NutritionTrackMode,
  UserProfile,
  WorkoutLog,
} from '../types/schema';
import { LOCKED_4ON_1OFF_PLAN, LOCKED_PLAN_EXERCISES } from './activePlan';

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
  defaultNutritionMode: 'quick_warm',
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
  cookingTimeMin: number;
  cookingSteps: string[];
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
    cookingTimeMin: 3,
    cookingSteps: [
      '电煮锅加少量清水烧热，整盒牛奶隔水温热 2 分钟（约 55°C，不要煮沸防糊锅）。',
      '杯中先放生可可粉 5g + 黄金亚麻籽粉 20g，先倒 30mL 温牛奶搅成顺滑糊状防结块。',
      '倒入剩余热牛奶搅匀成热可可奶，配全麦吐司开吃，同时吞服 D3 + 复合 B 族。',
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
    cookingTimeMin: 8,
    cookingSteps: [
      '电煮锅加 550mL 水开小功率档（300~500W 防宿舍跳闸）煮沸。',
      '水开后下冷卡荞麦面煮 3 分钟至散开，同时把未拆袋的鸭腿/鸡胸放蒸笼格温热（或直接拆袋切块下锅热 1 分钟）。',
      '最后 1 分钟下洗净的深绿叶菜 150g 烫熟，关火淋半勺生抽/黑胡椒调味，汤底最多喝 1/3 控钠。',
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
    cookingTimeMin: 4,
    cookingSteps: [
      '训练前 45~60 分钟准备：电煮锅加浅水，蒸红薯条带包装隔水闷热 3 分钟更暖胃。',
      '配 1 根香蕉和 300mL 温水吃下，提供稳定快慢碳水防练中低血糖。',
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
    cookingTimeMin: 8,
    cookingSteps: [
      '电煮锅加 600mL 清水烧开，下当天干裙带菜/紫菜（若有）与荞麦面小火煮 3~4 分钟。',
      '放入剩余 150g 绿叶菜烫 40 秒，拆开卤牛肉与鸡胸肉倒入锅中微沸 1 分钟即关火（卤牛肉袋内卤汁倒掉 2/3 控钠）。',
      '随这顿红肉餐一起吞服维生素 C 100mg 促进铁吸收；钙片留到睡前（至少间隔 2 小时）。',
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
  cookingTimeMin: number;
  cookingSteps: string[];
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
    cookingTimeMin: 7,
    cookingSteps: [
      '备菜：干裙带菜抓一小撮（约 5g）冷水泡发 3 分钟洗净；上海青掰开冲净，鸡蛋打散。',
      '煮汤：电煮锅加 600mL 水开小档烧开，下裙带菜煮 2 分钟。',
      '下菜打蛋：放入上海青烫 1 分钟，转圈淋入蛋液静置 15 秒再轻搅成蛋花。',
      '调味出锅：加一丢丢盐与白胡椒（或 3 滴香油），盛出配荞麦面和肉类开吃。',
    ],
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
    cookingTimeMin: 8,
    cookingSteps: [
      '备菜：娃娃菜掰片洗净，大蒜拍碎切末，内酯豆腐撕开盒膜用勺子直接舀成块。',
      '煮菜：锅中加 550mL 水烧开，先下蒜末与娃娃菜帮子煮 2 分钟。',
      '下豆腐紫菜：放入菜叶、豆腐块和干紫菜，小火咕嘟 3 分钟不猛搅防豆腐碎。',
      '出锅：滴半勺低钠生抽与 3 滴香油即可，汤鲜暖胃零油烟。',
    ],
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
    cookingTimeMin: 10,
    cookingSteps: [
      '菠菜去草酸：水开后下菠菜焯 40 秒立刻捞出，倒掉焯水（减少草酸干扰钙吸收）。',
      '处理三文鱼：三文鱼排厨房纸吸干，正反撒一点黑胡椒与姜片（有柠檬挤几滴更香）。',
      '清蒸/水煮：锅中换 400mL 新水放 3 片姜烧开，放蒸架隔水蒸 6 分钟（或直接小火水煮 5 分钟至鱼肉变浅粉）。',
      '搭配：鱼肉嫩滑不柴，直接配热荞麦面和焯好的菠菜，替换掉晚餐那包鸡胸。',
    ],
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
    cookingTimeMin: 10,
    cookingSteps: [
      '备菜：番茄切小丁，冬瓜切薄片（更易熟），海带结冲洗干净，生菜手撕大块。',
      '熬番茄汤底：电煮锅加 600mL 水直接下番茄丁烧开煮 3 分钟出酸甜红汤。',
      '炖冬瓜海带：下冬瓜片与海带结盖盖小火焖 5 分钟至冬瓜变透明。',
      '白灼生菜：最后下生菜烫 20 秒立刻关火，保持脆嫩，少盐开吃。',
    ],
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
    cookingTimeMin: 6,
    cookingSteps: [
      '份量提醒：今天休息日不练铁，主食减半（早餐 1 片吐司、午晚各 1 包荞麦面），肉蛋奶照常吃。',
      '煮汤：锅加 550mL 水烧开，下紫菜和 1 包荞麦面煮 3 分钟。',
      '烫菜打蛋：下油麦菜烫 40 秒，淋入 1 个鸡蛋液成蛋花，加少许黑胡椒出锅。',
    ],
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
    cookingTimeMin: 9,
    cookingSteps: [
      '去腥：鱼柳冲净吸干，切 3~4 块，放 3 片姜 + 半勺料酒（或几滴柠檬汁）静置 3 分钟。',
      '清煮鱼汤：电煮锅加 500mL 水烧开，放入姜片和鱼块，转小火煮 5~6 分钟至鱼肉变白熟透（用筷子一戳即散）。',
      '白灼芥兰：另起一锅水（或捞出鱼后）将芥兰烫 2 分钟至翠绿断生，淋半勺白灼汁/生抽。',
      '搭配：这顿鱼替换掉午餐鸡胸，补足一周第 2 次优质 Omega-3。',
    ],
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
    cookingTimeMin: 9,
    cookingSteps: [
      '备菜：白玉菇/蟹味菇切去根部洗净，娃娃菜掰片。',
      '炖菌菇底汤：电煮锅加 600mL 水烧开，先下菌菇煮 4 分钟（菌菇一定要煮熟且自带鲜味）。',
      '下菜与紫菜：放娃娃菜与紫菜再煮 3 分钟至菜软入味，几乎不用加盐，配荞麦面暖身收尾。',
    ],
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

export const DORM_HYGIENE_RULES: string[] = [
  '小功率电煮锅（500–600W）：单次加水 <= 锅体 MAX 线的 2/3，严防沸腾溢出导致宿舍跳闸。',
  '生肉薄片务必分批下锅，避免一次性投入粘连夹生；撇净表面浮沫更清爽。',
  '生熟筷子严格分离：夹完生肉的筷子必须入沸水持续烫煮 >= 60 秒灭菌，或直接更换熟食专用筷！',
];

export interface FreshCookDaySpec {
  dayIndex: number; // 1..7
  code: string;
  isTrainingDay: boolean;
  dayTypeLabel: string;
  targetKcal: number;
  targetProteinG: number;
  waterMl: number;
  prepTimeMin: number;
  lunchItems: string[];
  dinnerItems: string[];
  cookingSteps: string[];
  freshGroceryList: FullShoppingEntry[];
}

/**
 * Track B（fresh_cook，15–20 min）：小象超市买菜现煮热饭版 7 日方案（严格等宏量，绝对禁金枪鱼）
 */
export const FRESH_COOK_7DAY_MENU: FreshCookDaySpec[] = [
  {
    dayIndex: 1,
    code: 'D1',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 推日（现煮热锅）',
    targetKcal: 2330,
    targetProteinG: 146,
    waterMl: 500,
    prepTimeMin: 16,
    lunchItems: [
      '鲜去皮鸡腿肉 130g（切薄片一锅煮）',
      '冷卡 0 脂荞麦面 2 包（120g）',
      '小象上海青 150g + 姜丝去腥',
    ],
    dinnerItems: [
      '鲜瘦牛肉片 120g + 嫩豆腐 150g + 鸡蛋 1 个',
      '冷卡 0 脂荞麦面 2 包（120g）',
      '小象上海青 150g（全天共 300g，随牛肉服维 C 100mg）',
    ],
    cookingSteps: [
      '电煮锅加 500mL 水（<= MAX 2/3），放姜丝烧开，分批下鲜肉片煮 4 min 并撇净浮沫。',
      '将夹生肉的筷子入沸水烫煮 >= 60s 灭菌或换熟食筷；下嫩豆腐 150g 与荞麦面煮 5 min。',
      '淋入鸡蛋液、下上海青盖盖焖 2 min，少盐出锅（汤底最多喝 1/3）。',
    ],
    freshGroceryList: [
      { id: 'fc_d1_chicken', name: '鲜去皮鸡腿肉（小象生鲜）', qty: '130g', tag: '午餐鲜肉', category: 'fresh' },
      { id: 'fc_d1_beef', name: '鲜瘦牛肉片（小象生鲜）', qty: '120g', tag: '晚餐红肉+维C', category: 'fresh' },
      { id: 'fc_d1_tofu', name: '内酯嫩豆腐', qty: '150g', tag: '蛋白配菜', category: 'fresh' },
      { id: 'fc_d1_veg', name: '小象上海青', qty: '300g', tag: '深绿叶菜', category: 'fresh' },
      { id: 'fc_d1_egg', name: '鲜鸡蛋', qty: '1枚', tag: '暖汤', category: 'fresh' },
      { id: 'fc_d1_banana', name: '香蕉 + 姜丝', qty: '1~2根', tag: '练前碳水', category: 'fresh' },
    ],
  },
  {
    dayIndex: 2,
    code: 'D2',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 拉日（现煮热锅）',
    targetKcal: 2340,
    targetProteinG: 147,
    waterMl: 550,
    prepTimeMin: 18,
    lunchItems: [
      '鲜鸡胸薄片 140g + 沙瓤番茄 1 个',
      '冷卡 0 脂荞麦面 2 包（120g）',
      '高山娃娃菜 150g',
    ],
    dinnerItems: [
      '鲜猪里脊片 120g + 豆腐 120g + 干紫菜 5g',
      '冷卡 0 脂荞麦面 2 包（120g）',
      '高山娃娃菜 150g（全天共 300g）',
    ],
    cookingSteps: [
      '电煮锅加 550mL 水烧开，先下番茄丁煮 4 min 熬出酸甜底汤。',
      '分批下猪里脊/鸡胸薄片煮 5 min 撇浮沫（生筷沸水烫 60s 或换熟筷）。',
      '下荞麦面、娃娃菜、豆腐 120g 与紫菜 5g 煮 3 min，关火焖 1 min 出锅。',
    ],
    freshGroceryList: [
      { id: 'fc_d2_chicken', name: '鲜鸡胸薄片', qty: '140g', tag: '午餐鲜肉', category: 'fresh' },
      { id: 'fc_d2_pork', name: '鲜猪里脊片', qty: '120g', tag: '晚餐瘦肉', category: 'fresh' },
      { id: 'fc_d2_tomato', name: '沙瓤番茄', qty: '1个', tag: '汤底', category: 'fresh' },
      { id: 'fc_d2_veg', name: '高山娃娃菜', qty: '300g', tag: '深绿/浅绿菜', category: 'fresh' },
      { id: 'fc_d2_tofu', name: '嫩豆腐 + 紫菜干', qty: '120g + 5g', tag: '碘与蛋白', category: 'fresh' },
    ],
  },
  {
    dayIndex: 3,
    code: 'D3',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 腿日（鲜三文鱼日 #1）',
    targetKcal: 2350,
    targetProteinG: 148,
    waterMl: 480,
    prepTimeMin: 18,
    lunchItems: [
      '鲜鸡胸肉 140g（切薄片清煮）',
      '冷卡 0 脂荞麦面 2 包（120g）',
      '鲜嫩菠菜 150g（先沸水焯 40s 去草酸）',
    ],
    dinnerItems: [
      '鲜三文鱼排 130g（低汞 EPA/DHA，绝对禁金枪鱼）',
      '鲜菌菇 100g + 冷卡荞麦面 2 包（120g）',
      '鲜嫩菠菜 150g（全天共 300g）',
    ],
    cookingSteps: [
      '先将鲜菠菜快速沸水焯 40 秒捞出倒掉焯水去草酸。',
      '换 480mL 清水下鲜菌菇 100g 煮 4 min 出鲜味。',
      '放入鲜三文鱼排 130g + 姜片，转小火盖盖焖煮 7 min（切勿猛搅防鱼排散碎；生筷烫煮 >= 60s）。',
      '最后下焯好的菠菜微热 1 min 即可配荞麦面享用。',
    ],
    freshGroceryList: [
      { id: 'fc_d3_salmon', name: '鲜三文鱼排（低汞 EPA/DHA · 无金枪鱼）', qty: '130g', tag: '晚餐鱼日 #1', category: 'fresh' },
      { id: 'fc_d3_chicken', name: '鲜鸡胸肉', qty: '140g', tag: '午餐鲜肉', category: 'fresh' },
      { id: 'fc_d3_mushroom', name: '鲜菌菇（白玉菇/海鲜菇）', qty: '100g', tag: '鲜汤底', category: 'fresh' },
      { id: 'fc_d3_spinach', name: '鲜菠菜', qty: '300g', tag: '深绿叶菜', category: 'fresh' },
      { id: 'fc_d3_ginger', name: '老姜 + 香蕉', qty: '少许 + 1根', tag: '去腥/练前', category: 'fresh' },
    ],
  },
  {
    dayIndex: 4,
    code: 'D4',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 上肢强化（现煮热锅）',
    targetKcal: 2320,
    targetProteinG: 146,
    waterMl: 520,
    prepTimeMin: 17,
    lunchItems: [
      '鲜瘦牛肉片 120g（随餐服维 C 100mg）',
      '冬瓜 150g + 海带结 40g（碘来源）',
      '冷卡荞麦面 2 包 + 罗马生菜 150g',
    ],
    dinnerItems: [
      '鲜虾仁 150g + 鸡蛋 1 个',
      '冷卡荞麦面 2 包（120g）',
      '罗马生菜 150g（全天共 300g）',
    ],
    cookingSteps: [
      '电煮锅加 520mL 水烧开，先下海带结 40g 与薄冬瓜片 150g 煮 6 min 至软透。',
      '分批下瘦牛肉片或鲜虾仁煮 4 min（生筷沸水烫 60s 或换熟筷）。',
      '下荞麦面煮软，最后下生菜烫 1 min 打入鸡蛋，低钠出锅。',
    ],
    freshGroceryList: [
      { id: 'fc_d4_beef', name: '鲜瘦牛肉片', qty: '120g', tag: '午餐红肉', category: 'fresh' },
      { id: 'fc_d4_shrimp', name: '鲜青虾仁', qty: '150g', tag: '晚餐高蛋白', category: 'fresh' },
      { id: 'fc_d4_melon', name: '去皮冬瓜 + 海带结', qty: '150g + 40g', tag: '暖汤/碘', category: 'fresh' },
      { id: 'fc_d4_lettuce', name: '小象生菜', qty: '300g', tag: '深绿叶菜', category: 'fresh' },
      { id: 'fc_d4_egg', name: '鲜鸡蛋', qty: '1枚', tag: '暖汤', category: 'fresh' },
    ],
  },
  {
    dayIndex: 5,
    code: 'D5',
    isTrainingDay: false,
    dayTypeLabel: '休息日 · 低碳现煮恢复（~1960 kcal）',
    targetKcal: 1960,
    targetProteinG: 145,
    waterMl: 450,
    prepTimeMin: 15,
    lunchItems: [
      '鲜鸡胸肉 130g + 嫩豆腐 120g',
      '冷卡荞麦面 1 包（60g · 休息日减半）',
      '鲜油麦菜 150g',
    ],
    dinnerItems: [
      '鲜虾仁 140g + 紫菜蛋花汤（鸡蛋 1 个 + 紫菜 5g）',
      '冷卡荞麦面 1 包（60g · 休息日减半）',
      '鲜油麦菜 150g（全天共 300g，早餐吐司减为 1 片）',
    ],
    cookingSteps: [
      '休息日严格控制主食单份（早餐 1 片吐司、午晚各 1 包荞麦面），电煮锅加 450mL 水烧开。',
      '分批下鲜鸡胸片或鲜虾仁煮 4 min（生筷沸水烫 60s 灭菌）。',
      '加入嫩豆腐 120g / 紫菜蛋花与油麦菜煮 3 min 即可暖胃出锅。',
    ],
    freshGroceryList: [
      { id: 'fc_d5_chicken', name: '鲜鸡胸肉', qty: '130g', tag: '午餐鲜肉', category: 'fresh' },
      { id: 'fc_d5_shrimp', name: '鲜青虾仁', qty: '140g', tag: '晚餐高蛋白', category: 'fresh' },
      { id: 'fc_d5_veg', name: '鲜嫩油麦菜', qty: '300g', tag: '深绿叶菜', category: 'fresh' },
      { id: 'fc_d5_tofu', name: '嫩豆腐 + 鲜鸡蛋 + 紫菜', qty: '120g + 1枚 + 5g', tag: '暖汤/碘', category: 'fresh' },
    ],
  },
  {
    dayIndex: 6,
    code: 'D6',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 推日（鲜鲈鱼日 #2）',
    targetKcal: 2340,
    targetProteinG: 148,
    waterMl: 500,
    prepTimeMin: 18,
    lunchItems: [
      '鲜鲈鱼片 140g（低汞 EPA/DHA，严禁金枪鱼）+ 豆腐 100g',
      '冷卡荞麦面 2 包（120g）',
      '鲜芥兰 150g',
    ],
    dinnerItems: [
      '鲜瘦牛肉片 120g（随餐服维 C 100mg）',
      '冷卡荞麦面 2 包（120g）',
      '鲜芥兰 150g（全天共 300g）',
    ],
    cookingSteps: [
      '电煮锅加 500mL 水放 3 片姜烧开，转中低火下鲜鲈鱼片 140g 煮 6 min（不剧烈翻动）。',
      '生筷沸水烫 60s 灭菌或换熟筷；下嫩豆腐 100g 与芥兰煮 3 min。',
      '晚餐同理：水开分批下瘦牛肉片煮 4 min 撇沫，配荞麦面与芥兰出锅。',
    ],
    freshGroceryList: [
      { id: 'fc_d6_bass', name: '鲜去骨鲈鱼片（低汞 EPA/DHA · 无金枪鱼）', qty: '140g', tag: '午餐鱼日 #2', category: 'fresh' },
      { id: 'fc_d6_beef', name: '鲜瘦牛肉片', qty: '120g', tag: '晚餐红肉+维C', category: 'fresh' },
      { id: 'fc_d6_veg', name: '鲜嫩芥兰', qty: '300g', tag: '深绿叶菜', category: 'fresh' },
      { id: 'fc_d6_tofu', name: '嫩豆腐 + 老姜', qty: '100g + 少许', tag: '鱼汤配菜', category: 'fresh' },
    ],
  },
  {
    dayIndex: 7,
    code: 'D7',
    isTrainingDay: true,
    dayTypeLabel: '训练日 · 拉日（现煮热锅）',
    targetKcal: 2330,
    targetProteinG: 147,
    waterMl: 550,
    prepTimeMin: 19,
    lunchItems: [
      '鲜去皮鸡腿肉 140g + 鲜菌菇 120g',
      '冷卡荞麦面 2 包（120g）',
      '高山娃娃菜 150g',
    ],
    dinnerItems: [
      '鲜猪里脊片 120g + 嫩豆腐 150g',
      '冷卡荞麦面 2 包（120g）',
      '高山娃娃菜 150g（全天共 300g）',
    ],
    cookingSteps: [
      '电煮锅加 550mL 水烧开，先下菌菇 120g 与分批鲜肉片煮 6 min 撇浮沫。',
      '夹生肉筷子入沸水烫煮 >= 60s 灭菌或更换熟食筷。',
      '放入嫩豆腐 150g、荞麦面与娃娃菜煮 4 min 焖熟，低盐暖锅出锅。',
    ],
    freshGroceryList: [
      { id: 'fc_d7_chicken', name: '鲜去皮鸡腿肉', qty: '140g', tag: '午餐鲜肉', category: 'fresh' },
      { id: 'fc_d7_pork', name: '鲜猪里脊片', qty: '120g', tag: '晚餐瘦肉', category: 'fresh' },
      { id: 'fc_d7_mushroom', name: '鲜菌菇（白玉菇/蟹味菇）', qty: '120g', tag: '暖锅鲜底', category: 'fresh' },
      { id: 'fc_d7_tofu', name: '内酯嫩豆腐', qty: '150g', tag: '蛋白配菜', category: 'fresh' },
      { id: 'fc_d7_veg', name: '高山娃娃菜', qty: '300g', tag: '绿叶蔬菜', category: 'fresh' },
    ],
  },
];

export interface DayTrackPlanResult {
  dayIndex: number;
  code: string;
  mode: NutritionTrackMode;
  isTrainingDay: boolean;
  dayTypeLabel: string;
  prepTimeLabel: string;
  targetKcal: number;
  targetProteinG: number;
  waterMl: number;
  lunchItems: string[];
  dinnerItems: string[];
  cookingSteps: string[];
  groceryList: FullShoppingEntry[];
  safetyRules: string[];
}

/**
 * 纯函数：按日期（1..7）与轨道（quick_warm | fresh_cook）返回严格隔离的食谱与独立采买清单
 */
export function getDayTrackPlan(
  dayIndex: number,
  mode: NutritionTrackMode
): DayTrackPlanResult {
  const safeDay = Math.min(7, Math.max(1, dayIndex));
  if (mode === 'fresh_cook') {
    const fc =
      FRESH_COOK_7DAY_MENU.find((d) => d.dayIndex === safeDay) ??
      FRESH_COOK_7DAY_MENU[0];
    const commonStaples: FullShoppingEntry[] = [
      {
        id: `fc_${fc.code}_noodles`,
        name: '冷卡 0 脂荞麦面',
        qty: fc.isTrainingDay ? '4包 (240g)' : '2包 (120g)',
        tag: fc.isTrainingDay ? '午2+晚2' : '休息日减半',
        category: 'staple',
      },
      {
        id: `fc_${fc.code}_toast_milk`,
        name: '焙脆园吐司 + 完达山牛奶 + 可可亚麻籽',
        qty: fc.isTrainingDay ? '2片 + 200mL' : '1片 + 200mL',
        tag: '固定热早餐',
        category: 'staple',
      },
      {
        id: `fc_${fc.code}_sweetpotato`,
        name: '炭时光蒸红薯条 + 补剂（D3/B族/维C/钙片）',
        qty: '50g + 每日份',
        tag: '加餐与补剂核对',
        category: 'pantry',
      },
    ];
    return {
      dayIndex: fc.dayIndex,
      code: fc.code,
      mode: 'fresh_cook',
      isTrainingDay: fc.isTrainingDay,
      dayTypeLabel: fc.dayTypeLabel,
      prepTimeLabel: `${fc.prepTimeMin} 分钟 · 小象买菜现煮`,
      targetKcal: fc.targetKcal,
      targetProteinG: fc.targetProteinG,
      waterMl: fc.waterMl,
      lunchItems: fc.lunchItems,
      dinnerItems: fc.dinnerItems,
      cookingSteps: fc.cookingSteps,
      groceryList: [...fc.freshGroceryList, ...commonStaples],
      safetyRules: DORM_HYGIENE_RULES,
    };
  }

  const qk =
    XIAOXIANG_7DAY_MENU.find((d) => d.dayIndex === safeDay) ??
    XIAOXIANG_7DAY_MENU[0];
  return {
    dayIndex: qk.dayIndex,
    code: qk.code,
    mode: 'quick_warm',
    isTrainingDay: qk.isTrainingDay,
    dayTypeLabel: `${qk.dayTypeLabel}（即食快手）`,
    prepTimeLabel: `${qk.cookingTimeMin} 分钟 · 免洗免切快手`,
    targetKcal: qk.targetKcal,
    targetProteinG: qk.targetProteinG,
    waterMl: 450,
    lunchItems: qk.isTrainingDay
      ? DORM_FIXED_MEALS[1].itemsTrain
      : DORM_FIXED_MEALS[1].itemsRest,
    dinnerItems: qk.isTrainingDay
      ? DORM_FIXED_MEALS[3].itemsTrain
      : DORM_FIXED_MEALS[3].itemsRest,
    cookingSteps: qk.cookingSteps,
    groceryList: getDailyFullShoppingList(qk),
    safetyRules: [
      '即食快手版：电煮锅加 450mL 水沸腾焖 5–6 min，卤汁与汤底最多喝 1/3 控钠。',
      '单次加水 <= 锅体 MAX 2/3 防溢出跳闸；绝对禁用金枪鱼。',
    ],
  };
}

function daysAgoIso(daysAgo: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createSeedAppState(referenceDate: Date = new Date()): AppStateV4 {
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
    dayMode: 'quick_warm',
    mealModes: {},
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
    schemaVersion: 4,
    userProfile: DEFAULT_USER_PROFILE,
    activeTrainingPlan: LOCKED_4ON_1OFF_PLAN,
    exercises: LOCKED_PLAN_EXERCISES,
    workouts,
    activeSession: null,
    nutritionLogs,
    bodyMetrics,
    settings: {
      theme: 'liquid_glass',
      planTemplate: '4on_1off_locked',
      barWeightKg: 20,
      availablePlatesKg: [20, 15, 10, 5, 2.5, 1.25],
      hapticsEnabled: true,
      wakeLockEnabled: true,
      soundEnabled: true,
      currentWeek: 2,
      consecutiveTrainDays: 0,
      nextDayType: 'back',
      deloadSelfCheck: [true, true, true],
    },
  };
}
