-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER');

-- CreateEnum
CREATE TYPE "CategoryKind" AS ENUM ('INCOME', 'EXPENSE', 'INVESTMENT');

-- CreateEnum
CREATE TYPE "CategoryDomain" AS ENUM ('INCOME', 'GYM', 'VACATION', 'HEALTH', 'DATE', 'INVESTMENT', 'CUSTOM');

-- CreateEnum
CREATE TYPE "CryptoTradeSide" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "ForexAccountType" AS ENUM ('REAL', 'PROP_CHALLENGE', 'TRIAL');

-- CreateEnum
CREATE TYPE "VacationParty" AS ENUM ('SOLO', 'TWO_PEOPLE', 'GROUP');

-- CreateEnum
CREATE TYPE "ForexTradeDirection" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "ForexTradeStatus" AS ENUM ('ACTIVE', 'WIN', 'LOSS', 'BE');

-- CreateEnum
CREATE TYPE "ForexDataMode" AS ENUM ('LIVE', 'BACKTEST');

-- CreateEnum
CREATE TYPE "ForexPayoutStatus" AS ENUM ('PENDING', 'APPROVED', 'PAID', 'DENIED');

-- CreateEnum
CREATE TYPE "ForexRoutinePeriod" AS ENUM ('MORNING', 'EVENING');

-- CreateEnum
CREATE TYPE "ForexGoalCategory" AS ENUM ('PERFORMANCE', 'PROCESS', 'HABITS', 'PAYOUTS');

-- CreateEnum
CREATE TYPE "ForexGoalMeasure" AS ENUM ('MANUAL', 'DAYS_JOURNALED', 'ROUTINE_DAYS', 'COMPLETED_STEP', 'NET_PNL', 'WIN_RATE', 'RECEIVED_PAYOUTS');

-- CreateEnum
CREATE TYPE "ForexMood" AS ENUM ('HAPPY', 'SAD', 'ANNOYED', 'EXCITED', 'CALM');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "image" TEXT,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OAuthAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OAuthAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "kind" "CategoryKind" NOT NULL,
    "domain" "CategoryDomain" NOT NULL DEFAULT 'CUSTOM',
    "icon" TEXT NOT NULL DEFAULT 'wallet',
    "color" TEXT NOT NULL DEFAULT '#10b981',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubCategory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "subCategoryId" TEXT,
    "kind" "CategoryKind" NOT NULL,
    "title" TEXT NOT NULL,
    "amountUsd" DECIMAL(14,2) NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "paymentMethod" TEXT,
    "vacationTripId" TEXT,
    "medicalReceiptData" TEXT,
    "medicalReceiptName" TEXT,
    "datePhotoData" TEXT,
    "datePhotoName" TEXT,
    "gymName" TEXT,
    "gymSubType" TEXT,
    "itemName" TEXT,
    "tripName" TEXT,
    "venueName" TEXT,
    "travelParty" TEXT,
    "healthFor" TEXT,
    "personName" TEXT,
    "facilityType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VacationTrip" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "budgetUsd" DECIMAL(14,2),
    "travelParty" "VacationParty" NOT NULL DEFAULT 'SOLO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VacationTrip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CryptoTrade" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "transactionId" TEXT,
    "coinId" TEXT NOT NULL,
    "coinSymbol" TEXT NOT NULL,
    "coinName" TEXT NOT NULL,
    "side" "CryptoTradeSide" NOT NULL DEFAULT 'BUY',
    "quantity" DECIMAL(20,8) NOT NULL,
    "entryPriceUsd" DECIMAL(18,8) NOT NULL,
    "totalUsd" DECIMAL(14,2) NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CryptoTrade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CryptoPriceCache" (
    "coinId" TEXT NOT NULL,
    "coinSymbol" TEXT NOT NULL,
    "priceUsd" DECIMAL(18,8) NOT NULL,
    "change24h" DECIMAL(8,4),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CryptoPriceCache_pkey" PRIMARY KEY ("coinId")
);

-- CreateTable
CREATE TABLE "ForexAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "accountType" "ForexAccountType" NOT NULL,
    "challengeType" TEXT,
    "website" TEXT,
    "splitPercent" INTEGER,
    "drawdownAllowedPct" DECIMAL(6,2),
    "targetPct" DECIMAL(6,2),
    "status" TEXT NOT NULL,
    "startingBalance" DECIMAL(14,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ForexAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexPair" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ForexPair_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexChecklist" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "rulesJson" JSONB NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ForexChecklist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexTrade" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tradeNo" INTEGER NOT NULL,
    "tradedAt" TIMESTAMP(3) NOT NULL,
    "dataMode" "ForexDataMode" NOT NULL DEFAULT 'LIVE',
    "session" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "direction" "ForexTradeDirection" NOT NULL,
    "riskPct" DECIMAL(6,2) NOT NULL,
    "slPips" DECIMAL(10,2) NOT NULL,
    "tpPips" DECIMAL(10,2) NOT NULL,
    "entryTime" TEXT,
    "lots" DECIMAL(10,2),
    "entryPrice" DECIMAL(14,5),
    "exitPrice" DECIMAL(14,5),
    "status" "ForexTradeStatus" NOT NULL DEFAULT 'ACTIVE',
    "pnlUsd" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "checklistId" TEXT,
    "checkedRulesJson" JSONB NOT NULL,
    "grade" TEXT NOT NULL,
    "psychologyJson" JSONB NOT NULL,
    "chartImageUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ForexTrade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexTradeAccount" (
    "id" TEXT NOT NULL,
    "tradeId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,

    CONSTRAINT "ForexTradeAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexPayout" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "transactionId" TEXT,
    "propFirm" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountSize" DECIMAL(14,2) NOT NULL,
    "availableProfit" DECIMAL(14,2) NOT NULL,
    "payoutAmount" DECIMAL(14,2) NOT NULL,
    "splitPercent" INTEGER NOT NULL,
    "traderShare" DECIMAL(14,2) NOT NULL,
    "requestDate" TIMESTAMP(3) NOT NULL,
    "payoutDate" TIMESTAMP(3) NOT NULL,
    "status" "ForexPayoutStatus" NOT NULL DEFAULT 'PENDING',
    "paymentMethod" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ForexPayout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexCertificate" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "certificateNo" TEXT NOT NULL,
    "certType" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "issuedBy" TEXT NOT NULL,
    "title" TEXT,
    "imageData" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ForexCertificate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexNote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "contentHtml" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT 'teal',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ForexNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexRoutineStep" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "period" "ForexRoutinePeriod" NOT NULL,
    "timeLabel" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "durationMin" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ForexRoutineStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexRoutineDay" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dateKey" TEXT NOT NULL,
    "completedStepIdsJson" JSONB NOT NULL,
    "energyRating" INTEGER,
    "focusRating" INTEGER,
    "calmRating" INTEGER,
    "disciplineRating" INTEGER,
    "maxLossUsd" DECIMAL(14,2),
    "maxTrades" INTEGER,
    "onlyTakeRule" TEXT,
    "focusTasksJson" JSONB NOT NULL,
    "wentWell" TEXT,
    "improve" TEXT,
    "lesson" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ForexRoutineDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" "ForexGoalCategory" NOT NULL,
    "measureBy" "ForexGoalMeasure" NOT NULL,
    "targetValue" DECIMAL(14,2) NOT NULL,
    "manualProgress" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "startDate" TIMESTAMP(3) NOT NULL,
    "deadline" TIMESTAMP(3) NOT NULL,
    "routineScope" TEXT NOT NULL DEFAULT 'MORNING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ForexGoal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ForexDailyEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dateKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "gratitude" TEXT,
    "battlePlanJson" JSONB NOT NULL,
    "focusTasksJson" JSONB NOT NULL,
    "mood" "ForexMood" NOT NULL DEFAULT 'EXCITED',
    "affirmation" TEXT,
    "tagsJson" JSONB NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ForexDailyEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "OAuthAccount_userId_idx" ON "OAuthAccount"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "OAuthAccount_provider_providerAccountId_key" ON "OAuthAccount"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordResetToken_email_idx" ON "PasswordResetToken"("email");

-- CreateIndex
CREATE INDEX "PasswordResetToken_userId_idx" ON "PasswordResetToken"("userId");

-- CreateIndex
CREATE INDEX "Category_userId_idx" ON "Category"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_userId_slug_key" ON "Category"("userId", "slug");

-- CreateIndex
CREATE INDEX "SubCategory_userId_idx" ON "SubCategory"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SubCategory_categoryId_slug_key" ON "SubCategory"("categoryId", "slug");

-- CreateIndex
CREATE INDEX "Transaction_userId_occurredAt_idx" ON "Transaction"("userId", "occurredAt");

-- CreateIndex
CREATE INDEX "Transaction_userId_categoryId_idx" ON "Transaction"("userId", "categoryId");

-- CreateIndex
CREATE INDEX "Transaction_vacationTripId_idx" ON "Transaction"("vacationTripId");

-- CreateIndex
CREATE INDEX "VacationTrip_userId_startDate_idx" ON "VacationTrip"("userId", "startDate");

-- CreateIndex
CREATE UNIQUE INDEX "CryptoTrade_transactionId_key" ON "CryptoTrade"("transactionId");

-- CreateIndex
CREATE INDEX "CryptoTrade_userId_coinId_idx" ON "CryptoTrade"("userId", "coinId");

-- CreateIndex
CREATE INDEX "CryptoTrade_userId_occurredAt_idx" ON "CryptoTrade"("userId", "occurredAt");

-- CreateIndex
CREATE INDEX "ForexAccount_userId_idx" ON "ForexAccount"("userId");

-- CreateIndex
CREATE INDEX "ForexPair_userId_idx" ON "ForexPair"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ForexPair_userId_symbol_key" ON "ForexPair"("userId", "symbol");

-- CreateIndex
CREATE INDEX "ForexChecklist_userId_idx" ON "ForexChecklist"("userId");

-- CreateIndex
CREATE INDEX "ForexTrade_userId_tradedAt_idx" ON "ForexTrade"("userId", "tradedAt");

-- CreateIndex
CREATE INDEX "ForexTrade_userId_dataMode_idx" ON "ForexTrade"("userId", "dataMode");

-- CreateIndex
CREATE INDEX "ForexTradeAccount_accountId_idx" ON "ForexTradeAccount"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "ForexTradeAccount_tradeId_accountId_key" ON "ForexTradeAccount"("tradeId", "accountId");

-- CreateIndex
CREATE UNIQUE INDEX "ForexPayout_transactionId_key" ON "ForexPayout"("transactionId");

-- CreateIndex
CREATE INDEX "ForexPayout_userId_payoutDate_idx" ON "ForexPayout"("userId", "payoutDate");

-- CreateIndex
CREATE INDEX "ForexPayout_accountId_idx" ON "ForexPayout"("accountId");

-- CreateIndex
CREATE INDEX "ForexCertificate_userId_certType_idx" ON "ForexCertificate"("userId", "certType");

-- CreateIndex
CREATE INDEX "ForexNote_userId_updatedAt_idx" ON "ForexNote"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "ForexRoutineStep_userId_period_idx" ON "ForexRoutineStep"("userId", "period");

-- CreateIndex
CREATE INDEX "ForexRoutineDay_userId_idx" ON "ForexRoutineDay"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ForexRoutineDay_userId_dateKey_key" ON "ForexRoutineDay"("userId", "dateKey");

-- CreateIndex
CREATE INDEX "ForexGoal_userId_idx" ON "ForexGoal"("userId");

-- CreateIndex
CREATE INDEX "ForexDailyEntry_userId_dateKey_idx" ON "ForexDailyEntry"("userId", "dateKey");

-- AddForeignKey
ALTER TABLE "OAuthAccount" ADD CONSTRAINT "OAuthAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubCategory" ADD CONSTRAINT "SubCategory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubCategory" ADD CONSTRAINT "SubCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_subCategoryId_fkey" FOREIGN KEY ("subCategoryId") REFERENCES "SubCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_vacationTripId_fkey" FOREIGN KEY ("vacationTripId") REFERENCES "VacationTrip"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VacationTrip" ADD CONSTRAINT "VacationTrip_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CryptoTrade" ADD CONSTRAINT "CryptoTrade_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CryptoTrade" ADD CONSTRAINT "CryptoTrade_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexAccount" ADD CONSTRAINT "ForexAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexPair" ADD CONSTRAINT "ForexPair_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexChecklist" ADD CONSTRAINT "ForexChecklist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexTrade" ADD CONSTRAINT "ForexTrade_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexTrade" ADD CONSTRAINT "ForexTrade_checklistId_fkey" FOREIGN KEY ("checklistId") REFERENCES "ForexChecklist"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexTradeAccount" ADD CONSTRAINT "ForexTradeAccount_tradeId_fkey" FOREIGN KEY ("tradeId") REFERENCES "ForexTrade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexTradeAccount" ADD CONSTRAINT "ForexTradeAccount_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ForexAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexPayout" ADD CONSTRAINT "ForexPayout_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexPayout" ADD CONSTRAINT "ForexPayout_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ForexAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexPayout" ADD CONSTRAINT "ForexPayout_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexCertificate" ADD CONSTRAINT "ForexCertificate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexNote" ADD CONSTRAINT "ForexNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexRoutineStep" ADD CONSTRAINT "ForexRoutineStep_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexRoutineDay" ADD CONSTRAINT "ForexRoutineDay_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexGoal" ADD CONSTRAINT "ForexGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ForexDailyEntry" ADD CONSTRAINT "ForexDailyEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
