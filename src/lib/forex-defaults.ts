import { prisma } from "@/lib/prisma";

export const DEFAULT_FOREX_PAIRS = [
  "EURUSD",
  "GBPUSD",
  "USDCHF",
  "USDCAD",
  "GOLD",
];

export const DEFAULT_CHECKLIST_NAME = "Default Checklist";

export const DEFAULT_CHECKLIST_RULES = [
  "1- Soo Hel Trend [1H/H4 For S1 15m For S2/3 5m For S4",
  "2- Soo Hel Zone Ka Maamula Order Flow-ga Suuqa",
  "3- Sug Liqudity Laga Helo Meel u dhaw Zone-ka Orderflow-ga hayay",
  "4- Sug In Liquditygii lagu jabiyo dhaqaqyadii ahaa Rversal Volume-ka",
  "5- Hubi in dhaqaaqyada Volume-ka ah ay keneen CTB",
  "6- Hubi in Inside iyo Momentum-Kuba aysan kaso horjeedin",
];

export const FOREX_SESSIONS = ["London", "New York", "Asian", "Sydney"] as const;

export const FOREX_PSYCHOLOGY_TAGS = [
  "FOMO",
  "Calm",
  "Fear",
  "Greed",
  "Overconfident",
  "Hesitation",
  "Revenge",
  "Impatient",
  "Focused",
  "Uncertain",
] as const;

export const FOREX_CERT_TYPES = [
  "Trial Passed",
  "Challenge Phase 1",
  "Challenge Phase 2",
  "Payouts",
  "Lifetime Payout",
  "Max Allocations",
  "Competition",
  "Leaderboard",
] as const;

export const FOREX_PAYMENT_METHODS = [
  "Crypto",
  "Bank Transfer",
  "Deel",
  "PayPal",
] as const;

export const FOREX_NOTE_COLORS = [
  { id: "green", label: "Green", hex: "#22c55e" },
  { id: "teal", label: "Teal", hex: "#14b8a6" },
  { id: "blue", label: "Blue", hex: "#3b82f6" },
  { id: "red", label: "Red", hex: "#ef4444" },
  { id: "purple", label: "Purple", hex: "#a855f7" },
  { id: "yellow", label: "Yellow", hex: "#eab308" },
] as const;

export const DEFAULT_MORNING_STEPS = [
  {
    timeLabel: "06:30",
    title: "Hydrate and stretch",
    description: "Water, light movement, no phone",
    tag: "BODY",
    durationMin: 10,
    sortOrder: 1,
  },
  {
    timeLabel: "06:45",
    title: "Settle your mind",
    description: "Breathe and prepare for the session",
    tag: "MINDSET",
    durationMin: 10,
    sortOrder: 2,
  },
  {
    timeLabel: "07:00",
    title: "Review economic calendar",
    description: "Check high-impact news and affected pairs",
    tag: "PREPARATION",
    durationMin: 10,
    sortOrder: 3,
  },
  {
    timeLabel: "07:15",
    title: "Mark key levels and bias",
    description: "Write your trading plan before entering",
    tag: "PREPARATION",
    durationMin: 15,
    sortOrder: 4,
  },
  {
    timeLabel: "07:30",
    title: "Set risk rules",
    description: "Choose your daily loss and trade limits",
    tag: "RISK",
    durationMin: 5,
    sortOrder: 5,
  },
];

export const DEFAULT_EVENING_STEPS = [
  {
    timeLabel: "18:00",
    title: "Review today's trades",
    description: "Compare your entries with your plan",
    tag: "REVIEW",
    durationMin: 15,
    sortOrder: 1,
  },
  {
    timeLabel: "18:15",
    title: "Rate your discipline",
    description: "Reflect on your process, regardless of outcome",
    tag: "RISK",
    durationMin: 5,
    sortOrder: 2,
  },
  {
    timeLabel: "18:20",
    title: "Write your Daily Journal",
    description: "What went well, what to improve, one lesson",
    tag: "JOURNAL",
    durationMin: 10,
    sortOrder: 3,
  },
  {
    timeLabel: "18:30",
    title: "Prepare tomorrow's plan",
    description: "Mark levels and note important events",
    tag: "PREPARATION",
    durationMin: 10,
    sortOrder: 4,
  },
  {
    timeLabel: "21:00",
    title: "Switch off and wind down",
    description: "Step away from the charts",
    tag: "WIND DOWN",
    durationMin: 15,
    sortOrder: 5,
  },
];

export function computeTradeGrade(checkedCount: number, totalCount: number): string {
  if (totalCount <= 0) return "A+";
  const ratio = checkedCount / totalCount;
  if (ratio >= 1) return "A+";
  if (ratio >= 0.8) return "A";
  if (ratio >= 0.6) return "B";
  if (ratio >= 0.4) return "C";
  if (ratio > 0) return "D";
  return "F";
}

/**
 * Seeds default pairs, checklist rules, and morning/evening routine steps for a user.
 */
export async function seedForexDefaultsForUser(userId: string): Promise<void> {
  const [pairCount, checklistCount, stepCount] = await Promise.all([
    prisma.forexPair.count({ where: { userId } }),
    prisma.forexChecklist.count({ where: { userId } }),
    prisma.forexRoutineStep.count({ where: { userId } }),
  ]);

  if (pairCount === 0) {
    await prisma.forexPair.createMany({
      data: DEFAULT_FOREX_PAIRS.map((symbol) => ({ userId, symbol })),
      skipDuplicates: true,
    });
  }

  if (checklistCount === 0) {
    await prisma.forexChecklist.create({
      data: {
        userId,
        name: DEFAULT_CHECKLIST_NAME,
        rulesJson: DEFAULT_CHECKLIST_RULES,
        isDefault: true,
      },
    });
  }

  if (stepCount === 0) {
    await prisma.forexRoutineStep.createMany({
      data: [
        ...DEFAULT_MORNING_STEPS.map((s) => ({
          ...s,
          userId,
          period: "MORNING" as const,
        })),
        ...DEFAULT_EVENING_STEPS.map((s) => ({
          ...s,
          userId,
          period: "EVENING" as const,
        })),
      ],
    });
  }
}
