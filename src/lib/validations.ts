import { z } from "zod";

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(80, "Full name must be 80 characters or fewer."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be 128 characters or fewer.")
    .regex(/[A-Z]/, "Include at least one uppercase letter.")
    .regex(/[a-z]/, "Include at least one lowercase letter.")
    .regex(/[0-9]/, "Include at least one number.")
    .regex(/[^A-Za-z0-9\s]/, "Include at least one symbol."),
});

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
});

export const resetPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
  codeOrToken: z
    .string()
    .trim()
    .min(6, "Enter the 6-digit reset code or use your email reset link."),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be 128 characters or fewer.")
    .regex(/[A-Z]/, "Include at least one uppercase letter.")
    .regex(/[a-z]/, "Include at least one lowercase letter.")
    .regex(/[0-9]/, "Include at least one number.")
    .regex(/[^A-Za-z0-9\s]/, "Include at least one symbol."),
});

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(50, "Category name must be 50 characters or fewer."),
  kind: z.enum(["INCOME", "EXPENSE", "INVESTMENT"]),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Select a valid hex color.")
    .default("#10b981"),
});

export const createSubCategorySchema = z.object({
  categoryId: z.string().min(1, "Select a parent category."),
  name: z
    .string()
    .trim()
    .min(2, "Sub-category name must be at least 2 characters.")
    .max(60, "Sub-category name must be 60 characters or fewer."),
});

export const transactionSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().min(1, "Category is required."),
  subCategoryId: z.string().optional().nullable(),
  vacationTripId: z.string().max(64).optional().nullable(),
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(120, "Title must be 120 characters or fewer."),
  amountUsd: z.coerce
    .number()
    .positive("Amount must be greater than $0.00.")
    .max(100_000_000, "Amount is too large."),
  occurredAt: z
    .string()
    .min(1, "Date is required.")
    .refine((val) => !Number.isNaN(Date.parse(val)), "Enter a valid date."),
  notes: z.string().trim().max(500, "Notes must be 500 characters or fewer.").optional().nullable(),
  paymentMethod: z.string().trim().max(40, "Payment method must be 40 characters or fewer.").optional().nullable(),

  // Specialized metadata
  gymName: z.string().trim().max(80).optional().nullable(),
  gymSubType: z
    .enum(["MEMBERSHIP", "GEAR", "SUPPLEMENT", "VITAMIN", "OTHER"])
    .optional()
    .nullable(),
  itemName: z.string().trim().max(80).optional().nullable(),
  tripName: z.string().trim().max(100).optional().nullable(),
  venueName: z.string().trim().max(100).optional().nullable(),
  travelParty: z.enum(["SOLO", "TWO_PEOPLE", "GROUP"]).optional().nullable(),
  healthFor: z.enum(["SELF", "OTHER"]).optional().nullable(),
  personName: z.string().trim().max(80).optional().nullable(),
  facilityType: z
    .enum(["HOSPITAL", "CLINIC", "PHARMACY", "LAB", "DENTAL", "OPTICAL"])
    .optional()
    .nullable(),
  medicalReceiptData: z
    .string()
    .min(10)
    .max(6_000_000, "Medical receipt must be 4 MB or smaller.")
    .regex(
      /^data:(?:application\/pdf|image\/(?:jpeg|png|webp));base64,[A-Za-z0-9+/]+={0,2}$/,
      "Upload a PDF, JPG, PNG, or WebP receipt."
    )
    .optional()
    .nullable(),
  medicalReceiptName: z.string().trim().max(255).optional().nullable(),
  removeMedicalReceipt: z.boolean().optional(),
  datePhotoData: z
    .string()
    .min(10)
    .max(6_000_000, "Outing photo must be 4 MB or smaller.")
    .regex(
      /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/,
      "Upload a JPG, PNG, or WebP photo."
    )
    .optional()
    .nullable(),
  datePhotoName: z.string().trim().max(255).optional().nullable(),
  removeDatePhoto: z.boolean().optional(),
}).refine(
  (transaction) =>
    !transaction.medicalReceiptData || Boolean(transaction.medicalReceiptName),
  {
    path: ["medicalReceiptName"],
    message: "Choose a name for the medical receipt.",
  }
).refine(
  (transaction) => !transaction.datePhotoData || Boolean(transaction.datePhotoName),
  {
    path: ["datePhotoName"],
    message: "Choose a name for the outing photo.",
  }
);

const vacationDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Enter a valid date.");

export const vacationTripSchema = z
  .object({
    id: z.string().max(64).optional(),
    name: z.string().trim().min(2, "Trip name must be at least 2 characters.").max(100),
    destination: z.string().trim().min(2, "Destination must be at least 2 characters.").max(120),
    startDate: vacationDateSchema,
    endDate: vacationDateSchema,
    budgetUsd: z.preprocess(
      (value) => (value === "" || value === undefined ? null : value),
      z.union([
        z.null(),
        z.coerce.number().nonnegative("Budget cannot be negative.").max(100_000_000, "Budget is too large."),
      ])
    ),
    travelParty: z.enum(["SOLO", "TWO_PEOPLE", "GROUP"]),
  })
  .refine((trip) => trip.endDate >= trip.startDate, {
    path: ["endDate"],
    message: "End date must be on or after the start date.",
  });

export const cryptoTradeSchema = z.object({
  coinId: z.string().trim().min(1, "Coin identifier is required.").max(80),
  coinSymbol: z
    .string()
    .trim()
    .min(1, "Coin symbol is required (e.g. BTC).")
    .max(16)
    .transform((s) => s.toUpperCase()),
  coinName: z.string().trim().min(1, "Coin name is required.").max(60),
  side: z.enum(["BUY", "SELL"]),
  quantity: z.coerce
    .number()
    .positive("Quantity must be greater than 0.")
    .max(1_000_000_000, "Quantity is too large."),
  entryPriceUsd: z.coerce
    .number()
    .positive("Entry price must be greater than $0.")
    .max(100_000_000, "Price is too large."),
  occurredAt: z
    .string()
    .min(1, "Trade date is required.")
    .refine((val) => !Number.isNaN(Date.parse(val)), "Enter a valid date."),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const manualCryptoPriceSchema = z.object({
  coinId: z.string().trim().min(1),
  coinSymbol: z.string().trim().min(1).max(16).transform((s) => s.toUpperCase()),
  priceUsd: z.coerce.number().positive("Price must be greater than $0."),
});
