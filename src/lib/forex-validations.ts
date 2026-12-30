import { z } from "zod";

const chartImageDataUrl =
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export const forexAccountSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Account name is required.").max(80),
  accountType: z.enum(["REAL", "PROP_CHALLENGE", "TRIAL"]),
  challengeType: z.string().trim().max(40).optional().nullable(),
  website: z.string().trim().max(120).optional().nullable(),
  splitPercent: z.coerce
    .number()
    .int("Split (%) must be a whole number.")
    .min(1, "Split (%) must be between 1% and 100%.")
    .max(100, "Split (%) must be between 1% and 100%.")
    .optional()
    .nullable(),
  drawdownAllowedPct: z.coerce
    .number()
    .min(0.1, "Drawdown Allowed (%) must be at least 0.1%.")
    .max(
      100,
      "Drawdown Allowed is a percentage (0.1%–100%). For example, enter 4 for 4% instead of a dollar amount."
    )
    .optional()
    .nullable(),
  targetPct: z.coerce
    .number()
    .min(0.1, "Target (%) must be at least 0.1%.")
    .max(500, "Target (%) must be 500% or less.")
    .optional()
    .nullable(),
  status: z.string().trim().min(1, "Status is required.").max(40),
  startingBalance: z.coerce
    .number()
    .positive("Starting balance must be greater than $0.")
    .max(100_000_000),
});

export const forexPairSchema = z.object({
  symbol: z
    .string()
    .trim()
    .min(2, "Symbol is required.")
    .max(20)
    .transform((s) => s.toUpperCase().replace(/\s+/g, "")),
});

export const forexChecklistSchema = z.object({
  name: z.string().trim().min(2, "Checklist name is required.").max(60),
  rules: z
    .array(z.string().trim().min(2).max(200))
    .min(1, "Add at least one confirmation rule.")
    .max(20),
});

export const forexTradeSchema = z.object({
  id: z.string().optional(),
  tradedAt: z
    .string()
    .min(1, "Date is required.")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date."),
  dataMode: z.enum(["LIVE", "BACKTEST"]).default("LIVE"),
  session: z.string().trim().min(1, "Select a trading session."),
  symbol: z
    .string()
    .trim()
    .min(2, "Select a symbol/pair.")
    .max(20)
    .transform((s) => s.toUpperCase()),
  direction: z.enum(["BUY", "SELL"]),
  riskPct: z.coerce.number().positive("Risk % must be greater than 0.").max(100),
  slPips: z.coerce.number().positive("SL Pips must be greater than 0.").max(100_000),
  tpPips: z.coerce.number().positive("TP Pips must be greater than 0.").max(100_000),
  entryTime: z.string().trim().max(20).optional().nullable(),
  lots: z.coerce.number().positive().max(10_000).optional().nullable(),
  entryPrice: z.coerce.number().positive().max(10_000_000).optional().nullable(),
  exitPrice: z.coerce.number().positive().max(10_000_000).optional().nullable(),
  status: z.enum(["ACTIVE", "WIN", "LOSS", "BE"]).default("ACTIVE"),
  pnlUsd: z.coerce.number().min(-10_000_000).max(10_000_000).default(0),
  checklistId: z.string().optional().nullable(),
  checkedRules: z.array(z.string()).default([]),
  totalRulesCount: z.coerce.number().int().min(0).default(5),
  psychology: z.array(z.string()).default([]),
  chartImageUrl: z
    .string()
    .trim()
    .max(4_200_000)
    .refine((value) => {
      if (!value) return true;
      if (value.startsWith("data:")) return chartImageDataUrl.test(value);

      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    }, "Chart snapshot must be a valid http(s) URL or an uploaded JPG, PNG, or WebP image.")
    .optional()
    .nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  accountIds: z.array(z.string()).default([]),
});

export const forexPayoutSchema = z.object({
  id: z.string().optional(),
  accountId: z.string().min(1, "Select a trading account."),
  propFirm: z.string().trim().max(80).optional().nullable(),
  payoutAmount: z.coerce
    .number()
    .positive("Payout amount must be greater than $0.")
    .max(10_000_000),
  requestDate: z
    .string()
    .min(1, "Request date is required.")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid request date."),
  payoutDate: z
    .string()
    .min(1, "Payout date is required.")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid payout date."),
  status: z.enum(["PENDING", "APPROVED", "PAID", "DENIED"]),
  paymentMethod: z.string().trim().min(1, "Select a payment method.").max(40),
  notes: z.string().trim().max(500).optional().nullable(),
  syncToIncome: z.boolean().default(true),
});

export const forexCertificateSchema = z.object({
  certificateNo: z.string().trim().min(2, "Certificate number is required.").max(80),
  certType: z.string().trim().min(2, "Certificate type is required.").max(50),
  issuedAt: z
    .string()
    .min(1, "Date of issue is required.")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date."),
  issuedBy: z.string().trim().min(2, "Issuer is required.").max(80),
  title: z.string().trim().max(120).optional().nullable(),
  imageData: z
    .string()
    .min(10, "Upload a certificate image or paste a valid image URL.")
    .max(6_000_000, "Certificate image must be smaller than 4 MB."),
});

export const forexNoteSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Note title is required.").max(120),
  contentHtml: z.string().max(100_000).default(""),
  color: z.enum(["green", "teal", "blue", "red", "purple", "yellow"]).default("teal"),
  pinned: z.boolean().optional(),
});

export const forexRoutineStepSchema = z.object({
  id: z.string().optional(),
  period: z.enum(["MORNING", "EVENING"]),
  timeLabel: z.string().trim().min(1).max(20),
  title: z.string().trim().min(2, "Step title is required.").max(100),
  description: z.string().trim().max(200).default(""),
  tag: z.string().trim().min(1).max(30).default("PREPARATION"),
  durationMin: z.coerce.number().int().min(1).max(240).default(10),
});

export const forexRoutineDaySchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  completedStepIds: z.array(z.string()).optional(),
  energyRating: z.coerce.number().int().min(1).max(5).optional().nullable(),
  focusRating: z.coerce.number().int().min(1).max(5).optional().nullable(),
  calmRating: z.coerce.number().int().min(1).max(5).optional().nullable(),
  disciplineRating: z.coerce.number().int().min(1).max(5).optional().nullable(),
  maxLossUsd: z.coerce.number().min(0).max(1_000_000).optional().nullable(),
  maxTrades: z.coerce.number().int().min(0).max(100).optional().nullable(),
  onlyTakeRule: z.string().trim().max(200).optional().nullable(),
  focusTasks: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().trim().min(1).max(160),
        done: z.boolean(),
      })
    )
    .optional(),
  wentWell: z.string().trim().max(1000).optional().nullable(),
  improve: z.string().trim().max(1000).optional().nullable(),
  lesson: z.string().trim().max(1000).optional().nullable(),
});

export const forexGoalSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2, "Goal title is required.").max(120),
  category: z.enum(["PERFORMANCE", "PROCESS", "HABITS", "PAYOUTS"]),
  measureBy: z.enum([
    "MANUAL",
    "DAYS_JOURNALED",
    "ROUTINE_DAYS",
    "COMPLETED_STEP",
    "NET_PNL",
    "WIN_RATE",
    "RECEIVED_PAYOUTS",
  ]),
  targetValue: z.coerce.number().positive("Target must be greater than 0.").max(100_000_000),
  manualProgress: z.coerce.number().min(0).max(100_000_000).default(0),
  startDate: z
    .string()
    .min(1)
    .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid start date."),
  deadline: z
    .string()
    .min(1)
    .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid deadline."),
  routineScope: z.enum(["MORNING", "EVENING", "BOTH"]).default("MORNING"),
});

export const forexDailyEntrySchema = z.object({
  id: z.string().optional(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().trim().min(1, "Day title is required.").max(120),
  gratitude: z.string().trim().max(1000).optional().nullable(),
  battlePlan: z
    .array(
      z.object({
        accountId: z.string().optional(),
        accountName: z.string().optional(),
        balanceDetail: z.string().optional(),
        tradesTarget: z.string().optional(),
        pipsTarget: z.string().optional(),
        riskPct: z.string().optional(),
        riskAmount: z.string().optional(),
      })
    )
    .default([]),
  focusTasks: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().trim().min(1).max(160),
        done: z.boolean(),
      })
    )
    .default([]),
  mood: z.enum(["HAPPY", "SAD", "ANNOYED", "EXCITED", "CALM"]).default("EXCITED"),
  affirmation: z.string().trim().max(500).optional().nullable(),
  tags: z.array(z.string()).default([]),
  notes: z.string().trim().max(2000).optional().nullable(),
});
