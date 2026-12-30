import { CategoryDomain, CategoryKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface DefaultCategorySeed {
  name: string;
  slug: string;
  kind: CategoryKind;
  domain: CategoryDomain;
  icon: string;
  color: string;
  subCategories: { name: string; slug: string }[];
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  {
    name: "Income",
    slug: "income",
    kind: "INCOME",
    domain: "INCOME",
    icon: "trending-up",
    color: "#10b981",
    subCategories: [
      { name: "Salary", slug: "salary" },
      { name: "Business & Side Hustle", slug: "business-side-hustle" },
      { name: "Freelance", slug: "freelance" },
      { name: "Crypto Profit", slug: "crypto-profit" },
      { name: "Bonus & Gifts", slug: "bonus-gifts" },
    ],
  },
  {
    name: "Gym & Fitness",
    slug: "gym-fitness",
    kind: "EXPENSE",
    domain: "GYM",
    icon: "dumbbell",
    color: "#f59e0b",
    subCategories: [
      { name: "Gym Membership", slug: "gym-membership" },
      { name: "Gym Gear & Apparel", slug: "gym-gear-apparel" },
      { name: "Supplements", slug: "supplements" },
      { name: "Vitamins", slug: "vitamins" },
    ],
  },
  {
    name: "Vacation",
    slug: "vacation",
    kind: "EXPENSE",
    domain: "VACATION",
    icon: "plane",
    color: "#0ea5e9",
    subCategories: [
      { name: "Restaurants & Dining", slug: "restaurants-dining" },
      { name: "Hotels & Stays", slug: "hotels-stays" },
      { name: "Flights & Transport", slug: "flights-transport" },
      { name: "Activities & Tours", slug: "activities-tours" },
    ],
  },
  {
    name: "Health",
    slug: "health",
    kind: "EXPENSE",
    domain: "HEALTH",
    icon: "heart-pulse",
    color: "#ef4444",
    subCategories: [
      { name: "Hospital & Doctor", slug: "hospital-doctor" },
      { name: "Pharmacy & Medicine", slug: "pharmacy-medicine" },
      { name: "Lab & Diagnostics", slug: "lab-diagnostics" },
      { name: "Dental", slug: "dental" },
      { name: "Optical & Eye Care", slug: "optical-eye-care" },
    ],
  },
  {
    name: "Date",
    slug: "date",
    kind: "EXPENSE",
    domain: "DATE",
    icon: "heart",
    color: "#ec4899",
    subCategories: [
      { name: "Restaurant & Cafe", slug: "restaurant-cafe" },
      { name: "Entertainment & Cinema", slug: "entertainment-cinema" },
      { name: "Gifts & Flowers", slug: "gifts-flowers" },
      { name: "Weekend Outing", slug: "weekend-outing" },
    ],
  },
  {
    name: "Investment",
    slug: "investment",
    kind: "INVESTMENT",
    domain: "INVESTMENT",
    icon: "coins",
    color: "#8b5cf6",
    subCategories: [
      { name: "Crypto Spot Buy", slug: "crypto-spot-buy" },
      { name: "Crypto DCA", slug: "crypto-dca" },
      { name: "Long-Term Hold", slug: "long-term-hold" },
    ],
  },
];

export const GYM_GEAR_PRESETS = [
  "Training Shoes",
  "Gym T-Shirts / Compression",
  "Shorts / Joggers",
  "Lifting Belt",
  "Lifting Straps",
  "Wrist Wraps",
  "Knee Sleeves",
  "Gym Gloves",
  "Gym Bag",
  "Shaker / Water Bottle",
];

export const SUPPLEMENT_PRESETS = [
  "Whey Protein",
  "Creatine Monohydrate",
  "Pre-Workout",
  "BCAA / EAA",
  "Electrolytes",
  "Mass Gainer",
  "L-Glutamine",
  "L-Carnitine",
  "Casein Protein",
  "Collagen Peptides",
];

export const VITAMIN_PRESETS = [
  "Multivitamin",
  "Vitamin D3 + K2",
  "Omega-3 Fish Oil",
  "Magnesium Glycinate",
  "Zinc",
  "Vitamin C",
  "Vitamin B-Complex",
  "Vitamin B12",
  "Iron",
  "Ashwagandha",
];

export const POPULAR_COINS = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum" },
  { id: "solana", symbol: "SOL", name: "Solana" },
  { id: "binancecoin", symbol: "BNB", name: "BNB" },
  { id: "ripple", symbol: "XRP", name: "XRP" },
  { id: "cardano", symbol: "ADA", name: "Cardano" },
  { id: "avalanche-2", symbol: "AVAX", name: "Avalanche" },
  { id: "chainlink", symbol: "LINK", name: "Chainlink" },
  { id: "sui", symbol: "SUI", name: "Sui" },
  { id: "the-open-network", symbol: "TON", name: "Toncoin" },
  { id: "dogecoin", symbol: "DOGE", name: "Dogecoin" },
  { id: "tether", symbol: "USDT", name: "Tether" },
];

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Ensures the 6 core Personal Finance categories & sub-categories exist for a user.
 */
export async function seedDefaultCategoriesForUser(userId: string): Promise<void> {
  const existing = await prisma.category.count({ where: { userId } });
  if (existing > 0) return;

  for (const cat of DEFAULT_CATEGORIES) {
    const created = await prisma.category.create({
      data: {
        userId,
        name: cat.name,
        slug: cat.slug,
        kind: cat.kind,
        domain: cat.domain,
        icon: cat.icon,
        color: cat.color,
        isDefault: true,
      },
    });

    if (cat.subCategories.length > 0) {
      await prisma.subCategory.createMany({
        data: cat.subCategories.map((sub) => ({
          userId,
          categoryId: created.id,
          name: sub.name,
          slug: sub.slug,
          isDefault: true,
        })),
      });
    }
  }
}
