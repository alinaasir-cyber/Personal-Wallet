export interface FeatureSection {
  title: string;
  description: string;
  bullets: string[];
  cardLabel: string;
  cardMetric: string;
  cardRows: { label: string; value: string; tone?: "mint" | "rose" | "neutral" }[];
}

export interface FeatureStep {
  number: string;
  title: string;
  description: string;
  previewBadge: string;
  previewTitle: string;
  previewRows: { label: string; value: string }[];
}

export interface FeaturePageData {
  slug: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  heroWindowTitle: string;
  heroKpis: { label: string; value: string; sub: string }[];
  heroRows: { col1: string; col2: string; col3: string; badge: string }[];
  sections: FeatureSection[];
  howItWorks: FeatureStep[];
}

export const FEATURES_CATALOG: Record<string, FeaturePageData> = {
  "trading-journal": {
    slug: "trading-journal",
    eyebrow: "TRADING JOURNAL",
    title: "A trading journal built around your process",
    subtitle:
      "Record each trade with your 6-rule checklist, psychology tags, and chart snapshots, then review it in the view that suits you.",
    heroWindowTitle: "Personal Wallet — Trading Journal",
    heroKpis: [
      { label: "Total Trades", value: "48", sub: "30 days" },
      { label: "Win Rate", value: "68.4%", sub: "A+ & A setups" },
      { label: "Avg R:R", value: "1 : 2.1", sub: "Risk-reward" },
    ],
    heroRows: [
      { col1: "EURUSD · Buy", col2: "London", col3: "+$799.43", badge: "A+" },
      { col1: "GBPUSD · Buy", col2: "New York", col3: "+$400.00", badge: "A" },
      { col1: "XAUUSD · Sell", col2: "London", col3: "+$520.00", badge: "A+" },
    ],
    sections: [
      {
        title: "Grade every setup before you take it",
        description:
          "Run your 6-rule confirmation checklist before entering. Personal Wallet automatically computes setup grades from A+ to F so you only risk capital on high-probability setups.",
        bullets: [
          "Default 6-rule checklist + unlimited custom checklists",
          "Instant A+ to F grade calculation as you check rules",
          "Link every trade directly to your Prop Firm or live account",
        ],
        cardLabel: "Confirmation Checklist",
        cardMetric: "6 / 6 · Grade A+",
        cardRows: [
          { label: "Trend aligned (H1/H4)", value: "Matched", tone: "mint" },
          { label: "Order flow zone & liquidity sweep", value: "Matched", tone: "mint" },
          { label: "Volume & momentum confirmation", value: "Matched", tone: "mint" },
        ],
      },
      {
        title: "Connect psychology to real P&L",
        description:
          "Tag your mental state before entry—Calm, Focused, FOMO, or Hesitation—and see exactly how mindset impacts your win rate over time.",
        bullets: [
          "Pre-entry psychology tags built into every trade log",
          "Clickable trade detail modal with Trade Outcome & edit view",
          "Automatic account balance and Phase 1 / Phase 2 tracking",
        ],
        cardLabel: "Psychology Impact",
        cardMetric: "+$1,949.43",
        cardRows: [
          { label: "Calm & Focused", value: "74% WR", tone: "mint" },
          { label: "FOMO entries", value: "31% WR", tone: "rose" },
          { label: "Best Session", value: "London", tone: "neutral" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Pick an account & checklist",
        description:
          "Select your linked Prop Firm or personal account and your active confirmation checklist.",
        previewBadge: "STEP 01 · SETUP",
        previewTitle: "Account & Checklist Ready",
        previewRows: [
          { label: "Linked Account", value: "FundingPips · $50K" },
          { label: "Active Checklist", value: "Default 6-Rule" },
        ],
      },
      {
        number: "02",
        title: "Score rules & log the trade",
        description:
          "Check off your confirmations, tag psychology, enter R:R and outcome, and save in seconds.",
        previewBadge: "STEP 02 · CAPTURE",
        previewTitle: "Trade Scored A+",
        previewRows: [
          { label: "Pair & Direction", value: "EURUSD · Buy" },
          { label: "Net P&L", value: "+$799.43" },
        ],
      },
      {
        number: "03",
        title: "Review & advance phases",
        description:
          "Inspect any trade in detail and watch Phase 1 automatically progress toward Phase 2 & Funded.",
        previewBadge: "STEP 03 · REVIEW",
        previewTitle: "Phase Progress Updated",
        previewRows: [
          { label: "Target Progress", value: "100% Passed" },
          { label: "Next Stage", value: "Phase 2 / Funded" },
        ],
      },
    ],
  },
  "daily-routine": {
    slug: "daily-routine",
    eyebrow: "DAILY ROUTINE",
    title: "Build the routine behind your results",
    subtitle:
      "Start and end each day with a structured routine—morning market prep, focus tasks, and discipline streaks.",
    heroWindowTitle: "Personal Wallet — Routine & Goals",
    heroKpis: [
      { label: "Daily Streak", value: "14 days", sub: "Consistent" },
      { label: "Completion", value: "92%", sub: "This week" },
      { label: "Focus Tasks", value: "5 / 5", sub: "Completed" },
    ],
    heroRows: [
      { col1: "Pre-London Chart Prep", col2: "07:30 AM", col3: "Done", badge: "✓" },
      { col1: "Economic Calendar Check", col2: "08:00 AM", col3: "Done", badge: "✓" },
      { col1: "Post-Session Trade Review", col2: "05:00 PM", col3: "Done", badge: "✓" },
    ],
    sections: [
      {
        title: "Plan the day before the market opens",
        description:
          "Keep your pre-market checklist, bias review, and risk limits in one place so you never enter a session unprepared.",
        bullets: [
          "Morning, session, and evening routine blocks",
          "One-click completion toggles with streak tracking",
          "Aligned with your trading goals and prop firm rules",
        ],
        cardLabel: "Morning Checklist",
        cardMetric: "4 / 4 Done",
        cardRows: [
          { label: "Mark HTF Liquidity & Zones", value: "Completed", tone: "mint" },
          { label: "Check High-Impact USD News", value: "Completed", tone: "mint" },
          { label: "Set Max Daily Risk (1%)", value: "Completed", tone: "mint" },
        ],
      },
      {
        title: "Turn discipline into a measurable habit",
        description:
          "Track weekly consistency alongside your trading results so good habits compound into steady performance.",
        bullets: [
          "Visual completion progress across days",
          "Goal milestones linked to trading discipline",
          "Fast updates from desktop or mobile",
        ],
        cardLabel: "Weekly Consistency",
        cardMetric: "92% Score",
        cardRows: [
          { label: "Days on Routine", value: "6 / 7 days", tone: "mint" },
          { label: "Skipped Rules", value: "0", tone: "neutral" },
          { label: "Active Streak", value: "14 days", tone: "mint" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Define your daily tasks",
        description: "Add the pre-market and post-market habits that keep you sharp.",
        previewBadge: "STEP 01 · PLAN",
        previewTitle: "Routine Configured",
        previewRows: [
          { label: "Morning Prep", value: "3 tasks" },
          { label: "Evening Review", value: "2 tasks" },
        ],
      },
      {
        number: "02",
        title: "Check off each session",
        description: "Tick items off before and after you trade to stay accountable.",
        previewBadge: "STEP 02 · EXECUTE",
        previewTitle: "Session Complete",
        previewRows: [
          { label: "Today's Progress", value: "100%" },
          { label: "Streak", value: "14 days" },
        ],
      },
      {
        number: "03",
        title: "Track long-term consistency",
        description: "Watch your discipline streak grow alongside your trading equity.",
        previewBadge: "STEP 03 · COMPOUND",
        previewTitle: "Habit Locked In",
        previewRows: [
          { label: "Weekly Average", value: "92%" },
          { label: "Rule Breaks", value: "0" },
        ],
      },
    ],
  },
  notebook: {
    slug: "notebook",
    eyebrow: "NOTEBOOK",
    title: "One place for your rules, setups and lessons",
    subtitle:
      "Write rich-text notes, organize your trading playbook, and capture every post-session lesson in one searchable workspace.",
    heroWindowTitle: "Personal Wallet — Rich-Text Notebook",
    heroKpis: [
      { label: "Saved Notes", value: "24", sub: "Playbooks & rules" },
      { label: "Setups", value: "6", sub: "Documented" },
      { label: "Last Updated", value: "Today", sub: "Synced" },
    ],
    heroRows: [
      { col1: "London Open Liquidity Sweep", col2: "Playbook", col3: "A+ Setup", badge: "Pinned" },
      { col1: "Weekly Risk & Drawdown Rules", col2: "Rules", col3: "Max 2%/day", badge: "Active" },
      { col1: "December Post-Trade Lessons", col2: "Review", col3: "12 notes", badge: "Updated" },
    ],
    sections: [
      {
        title: "Rich notes that read like a playbook",
        description:
          "Format headings, bulleted rules, checklists, and key takeaways cleanly so your playbook is effortless to review before every session.",
        bullets: [
          "Clean rich-text editor saved privately to PostgreSQL",
          "Separate notes for strategies, weekly reviews, and mistakes",
          "Instant search and quick switching between notes",
        ],
        cardLabel: "Playbook Entry",
        cardMetric: "London A+ Model",
        cardRows: [
          { label: "Timeframe", value: "H1 / 15M / 5M", tone: "neutral" },
          { label: "Entry Trigger", value: "Reversal Volume", tone: "mint" },
          { label: "Min Target R:R", value: "1 : 2.0", tone: "mint" },
        ],
      },
      {
        title: "Keep lessons tied to your trading week",
        description:
          "Never lose a good observation in scattered phone notes. Store your lessons right beside your Trading Journal and Analytics.",
        bullets: [
          "Accessible on any device after sign-in",
          "Structured headings for fast pre-session reading",
          "Zero distraction writing canvas",
        ],
        cardLabel: "Recent Lessons",
        cardMetric: "3 Key Takeaways",
        cardRows: [
          { label: "Wait for candle close", value: "+18% WR", tone: "mint" },
          { label: "Avoid pre-CPI entries", value: "Saved $320", tone: "mint" },
          { label: "Stick to 2 pairs max", value: "Focused", tone: "neutral" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Create a playbook note",
        description: "Open Notebook and start a note for your setup or trading rules.",
        previewBadge: "STEP 01 · WRITE",
        previewTitle: "New Note Created",
        previewRows: [
          { label: "Title", value: "London Open Setup" },
          { label: "Category", value: "Playbook" },
        ],
      },
      {
        number: "02",
        title: "Structure rules & criteria",
        description: "Add clear entry conditions, invalidation levels, and risk guidelines.",
        previewBadge: "STEP 02 · ORGANIZE",
        previewTitle: "Rules Formatted",
        previewRows: [
          { label: "Entry Rules", value: "6 steps" },
          { label: "Status", value: "Saved to Cloud" },
        ],
      },
      {
        number: "03",
        title: "Review before each session",
        description: "Revisit your playbook before trading to keep execution sharp.",
        previewBadge: "STEP 03 · APPLY",
        previewTitle: "Ready for Session",
        previewRows: [
          { label: "Synced", value: "All Devices" },
          { label: "Access", value: "Instant" },
        ],
      },
    ],
  },
  analytics: {
    slug: "analytics",
    eyebrow: "ANALYTICS CENTER",
    title: "See what is working and what is costing you",
    subtitle:
      "Turn raw trade logs into answers: equity curve, win rate, R:R distribution, and breakdowns by session, symbol, and grade.",
    heroWindowTitle: "Personal Wallet — Analytics Center",
    heroKpis: [
      { label: "Net P&L", value: "+$3,059.10", sub: "11 trades" },
      { label: "Win Rate", value: "100%", sub: "11W / 0L" },
      { label: "Profit Factor", value: "∞", sub: "Zero losses" },
    ],
    heroRows: [
      { col1: "London Session", col2: "6 trades", col3: "+$2,249.43", badge: "100% WR" },
      { col1: "New York Session", col2: "4 trades", col3: "+$709.67", badge: "100% WR" },
      { col1: "Asian Session", col2: "1 trade", col3: "+$100.00", badge: "100% WR" },
    ],
    sections: [
      {
        title: "Your key numbers at a glance",
        description:
          "Filter by date range, account, or session and watch every KPI, equity curve, and monthly bar chart update immediately.",
        bullets: [
          "6 pastel KPI cards: Net P&L, Win Rate, Profit Factor, Expectancy, Avg Win, Avg Loss",
          "Interactive Equity Curve and Monthly PnL charts",
          "One-click Export to PDF for clean performance reports",
        ],
        cardLabel: "Performance Summary",
        cardMetric: "+$3,059.10",
        cardRows: [
          { label: "Best Trade", value: "+$799.43", tone: "mint" },
          { label: "Top Symbol", value: "EURUSD", tone: "mint" },
          { label: "Top Grade", value: "A+ (82%)", tone: "neutral" },
        ],
      },
      {
        title: "Connect results to behavior",
        description:
          "Spot how psychology, setup grades, and day-of-week patterns shape your bottom line.",
        bullets: [
          "Psychology Insights bar chart across every mental tag",
          "Setup Grade Distribution (A+, A, B, C, D)",
          "Risk:Reward distribution and Payout Trend",
        ],
        cardLabel: "Behavioral Breakdown",
        cardMetric: "Calm · +$150 Avg",
        cardRows: [
          { label: "A+ Setups", value: "8 trades", tone: "mint" },
          { label: "London Win Rate", value: "100%", tone: "mint" },
          { label: "Latest Trades Table", value: "20 rows", tone: "neutral" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Filter your dataset",
        description: "Slice results by timeframe, linked account, or trading session.",
        previewBadge: "STEP 01 · FILTER",
        previewTitle: "Scope Selected",
        previewRows: [
          { label: "Account", value: "All Funded & Eval" },
          { label: "Window", value: "All Time" },
        ],
      },
      {
        number: "02",
        title: "Inspect charts & breakdowns",
        description: "Compare Equity Curve, Top Symbols, Sessions, and Psychology Insights.",
        previewBadge: "STEP 02 · ANALYZE",
        previewTitle: "Edge Identified",
        previewRows: [
          { label: "Strongest Session", value: "London" },
          { label: "Best Pair", value: "EURUSD" },
        ],
      },
      {
        number: "03",
        title: "Export to PDF anytime",
        description: "Print or save a clean Analytics Center report with one click.",
        previewBadge: "STEP 03 · EXPORT",
        previewTitle: "Report Ready",
        previewRows: [
          { label: "Format", value: "Clean PDF" },
          { label: "Includes", value: "KPIs + Charts" },
        ],
      },
    ],
  },
  "pnl-calendar": {
    slug: "pnl-calendar",
    eyebrow: "P&L CALENDAR",
    title: "Every trading day, on one calendar",
    subtitle:
      "A month-by-month calendar of your daily P&L, paired with a 12-month Yearly Overview matrix and Account Balance curve.",
    heroWindowTitle: "Personal Wallet — Forex Dashboard & Calendar",
    heroKpis: [
      { label: "December P&L", value: "+$3,059.10", sub: "11 trades" },
      { label: "Best Day", value: "+$1,949.43", sub: "Dec 29" },
      { label: "YTD Return", value: "+$3,059", sub: "2026" },
    ],
    heroRows: [
      { col1: "Dec 29, 2026", col2: "4 trades", col3: "+$1,949.43", badge: "Green Day" },
      { col1: "Dec 28, 2026", col2: "7 trades", col3: "+$1,109.67", badge: "Green Day" },
      { col1: "Yearly Overview", col2: "JAN – DEC", col3: "+$3,059 YTD", badge: "2026" },
    ],
    sections: [
      {
        title: "Zoom out to the whole year",
        description:
          "View every month from JAN to DEC plus YTD in the Yearly Overview matrix, alongside an interactive Account Balance area chart.",
        bullets: [
          "14-column Yearly Overview table (YEAR, JAN–DEC, YTD)",
          "Account Balance area chart with 1M, 3M, 6M, YTD, 1Y, All ranges",
          "Monthly P&L calendar with daily trade counts and color coding",
        ],
        cardLabel: "Yearly Overview",
        cardMetric: "2026 YTD · +$3,059",
        cardRows: [
          { label: "December 2026", value: "+$3,059", tone: "mint" },
          { label: "Green Days", value: "100%", tone: "mint" },
          { label: "Account Balance", value: "Derived live", tone: "neutral" },
        ],
      },
      {
        title: "Spot winning and losing days instantly",
        description:
          "Click or hover over calendar days and chart points to inspect exact USD profit, trade count, and session consistency.",
        bullets: [
          "Clean light glass cards with instant readability",
          "Live balance curve derived directly from your trades",
          "Synced automatically whenever you log or edit a trade",
        ],
        cardLabel: "Daily Breakdown",
        cardMetric: "Dec 29 · +$1,949.43",
        cardRows: [
          { label: "Trades Taken", value: "4 trades", tone: "neutral" },
          { label: "Win Rate", value: "100%", tone: "mint" },
          { label: "Best Pair", value: "EURUSD", tone: "mint" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Pick a month or range",
        description: "Navigate months on the P&L calendar or choose 1M–All on the balance chart.",
        previewBadge: "STEP 01 · VIEW",
        previewTitle: "December 2026",
        previewRows: [
          { label: "Monthly Net", value: "+$3,059.10" },
          { label: "Trading Days", value: "2 active days" },
        ],
      },
      {
        number: "02",
        title: "Inspect daily & yearly totals",
        description: "Compare daily performance against your 12-month Yearly Overview matrix.",
        previewBadge: "STEP 02 · COMPARE",
        previewTitle: "YTD Matrix",
        previewRows: [
          { label: "2026 YTD", value: "+$3,059" },
          { label: "Consistency", value: "Positive" },
        ],
      },
      {
        number: "03",
        title: "Grow your equity curve",
        description: "Track your account balance trajectory as every trade settles.",
        previewBadge: "STEP 03 · TRACK",
        previewTitle: "Balance Curve",
        previewRows: [
          { label: "Derived From", value: "Logged Trades" },
          { label: "Updates", value: "Real-Time" },
        ],
      },
    ],
  },
  certificates: {
    slug: "certificates",
    eyebrow: "CERTIFICATES VAULT",
    title: "Every passed phase and payout certificate, archived",
    subtitle:
      "Store your evaluation passes, funded certificates, and payout proofs in one clean visual gallery.",
    heroWindowTitle: "Personal Wallet — Certificates Vault",
    heroKpis: [
      { label: "Certificates", value: "4", sub: "Stored" },
      { label: "Funded Firms", value: "2", sub: "Verified" },
      { label: "Latest", value: "Dec 2026", sub: "FundingPips" },
    ],
    heroRows: [
      { col1: "FundingPips · Phase 1 Passed", col2: "$50,000", col3: "Dec 28, 2026", badge: "Saved" },
      { col1: "FundingPips · Funded Trader", col2: "$50,000", col3: "Dec 29, 2026", badge: "Funded" },
      { col1: "FTMO · Payout Proof", col2: "$2,400", col3: "Dec 2026", badge: "Verified" },
    ],
    sections: [
      {
        title: "Keep every milestone in one vault",
        description:
          "Upload your prop firm certificates with firm name, account size, issue date, and notes so your track record is always ready.",
        bullets: [
          "Clean Add Certificate modal with instant preview",
          "Organized by prop firm, milestone type, and date",
          "Private per-user storage in your workspace",
        ],
        cardLabel: "Certificate Record",
        cardMetric: "Funded Milestone",
        cardRows: [
          { label: "Prop Firm", value: "FundingPips", tone: "neutral" },
          { label: "Account Size", value: "$50,000", tone: "mint" },
          { label: "Status", value: "Funded", tone: "mint" },
        ],
      },
      {
        title: "Celebrate progress from Phase 1 to Funded",
        description:
          "Pair your automated Phase Passed alerts with official certificates to build a complete timeline of your growth.",
        bullets: [
          "Download or inspect certificates anytime",
          "Links naturally with Prop Portfolio & Payouts",
          "Zero clutter gallery layout",
        ],
        cardLabel: "Milestone Timeline",
        cardMetric: "2 Phases Completed",
        cardRows: [
          { label: "Phase 1 Certificate", value: "Archived", tone: "mint" },
          { label: "Phase 2 Certificate", value: "Archived", tone: "mint" },
          { label: "First Payout", value: "Ready", tone: "neutral" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Click Add Certificate",
        description: "Open the Add Certificate modal and upload your image or badge.",
        previewBadge: "STEP 01 · UPLOAD",
        previewTitle: "Certificate Attached",
        previewRows: [
          { label: "Prop Firm", value: "FundingPips" },
          { label: "Account", value: "$50,000" },
        ],
      },
      {
        number: "02",
        title: "Tag milestone & date",
        description: "Record whether it is Phase 1, Phase 2, Funded, or a Payout certificate.",
        previewBadge: "STEP 02 · TAG",
        previewTitle: "Milestone Saved",
        previewRows: [
          { label: "Type", value: "Funded" },
          { label: "Date", value: "Dec 29, 2026" },
        ],
      },
      {
        number: "03",
        title: "View your track record",
        description: "Browse your achievements anytime from the Certificates Vault.",
        previewBadge: "STEP 03 · ARCHIVE",
        previewTitle: "Vault Updated",
        previewRows: [
          { label: "Total Saved", value: "4 Certificates" },
          { label: "Privacy", value: "Private Vault" },
        ],
      },
    ],
  },
  "prop-portfolio": {
    slug: "prop-portfolio",
    eyebrow: "PROP PORTFOLIO",
    title: "Every account and every phase, in one view",
    subtitle:
      "Track evaluation and funded prop firm accounts, monitor Phase 1 and Phase 2 targets automatically, and stay ahead of drawdown limits.",
    heroWindowTitle: "Personal Wallet — My Portfolio",
    heroKpis: [
      { label: "Active Capital", value: "$50,000", sub: "Funded" },
      { label: "Phase 1 Target", value: "Passed", sub: "100% hit" },
      { label: "Phase 2 Target", value: "Passed", sub: "Promoted" },
    ],
    heroRows: [
      { col1: "FundingPips · $50K", col2: "Funded", col3: "+$1,949.43", badge: "Active" },
      { col1: "Phase 1 Target (8%)", col2: "$4,000", col3: "Passed", badge: "✓" },
      { col1: "Phase 2 Target (5%)", col2: "$2,500", col3: "Passed", badge: "✓" },
    ],
    sections: [
      {
        title: "Set up each account properly",
        description:
          "Name the account, choose Real or Challenge, and enter Phase 1, Phase 2, and Max Drawdown rules in dollars or percentages with live USD helpers.",
        bullets: [
          "Defaults cleanly to Phase 1 for new challenges",
          "Live USD drawdown preview as you type percentages",
          "Click any account card to open its full Account Overview modal",
        ],
        cardLabel: "Account Overview",
        cardMetric: "FundingPips · $50,000",
        cardRows: [
          { label: "Max Daily Drawdown", value: "5% ($2,500)", tone: "neutral" },
          { label: "Max Total Drawdown", value: "10% ($5,000)", tone: "neutral" },
          { label: "Current Status", value: "Funded", tone: "mint" },
        ],
      },
      {
        title: "Follow the challenge phase by phase",
        description:
          "When your final winning trade hits the Phase 1 target, Personal Wallet celebrates with a Phase Passed card and advances your account automatically.",
        bullets: [
          "Automatic Phase 1 → Phase 2 → Funded progression",
          "Clean Phase Passed banner alerts in Journal & Portfolio",
          "Full trade history preserved per account",
        ],
        cardLabel: "Phase Progression",
        cardMetric: "Funded Ready",
        cardRows: [
          { label: "Phase 1 (8%)", value: "Passed", tone: "mint" },
          { label: "Phase 2 (5%)", value: "Passed", tone: "mint" },
          { label: "Available Payout", value: "Synced", tone: "mint" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Add an account",
        description: "Set account size, prop firm, phase targets, and drawdown limits.",
        previewBadge: "STEP 01 · CREATE",
        previewTitle: "Challenge Added",
        previewRows: [
          { label: "Firm", value: "FundingPips" },
          { label: "Balance", value: "$50,000" },
        ],
      },
      {
        number: "02",
        title: "Trade and log",
        description: "Link trades in the Trading Journal and progress updates automatically.",
        previewBadge: "STEP 02 · LOG",
        previewTitle: "Trades Synced",
        previewRows: [
          { label: "Net Profit", value: "+$1,949.43" },
          { label: "Drawdown Used", value: "0.0%" },
        ],
      },
      {
        number: "03",
        title: "Advance the phase",
        description: "Pass Phase 1, clear Phase 2, and unlock Funded payout tracking.",
        previewBadge: "STEP 03 · FUNDED",
        previewTitle: "Account Funded",
        previewRows: [
          { label: "Stage", value: "Funded" },
          { label: "Payouts", value: "Enabled" },
        ],
      },
    ],
  },
  payouts: {
    slug: "payouts",
    eyebrow: "PAYOUTS",
    title: "Know exactly what your trading has paid you",
    subtitle:
      "Track available funded payouts, log withdrawals in your Payout Journal, and sync payouts straight into your personal Income ledger.",
    heroWindowTitle: "Personal Wallet — Payout Dashboard",
    heroKpis: [
      { label: "Total Received", value: "$0.00", sub: "Verified" },
      { label: "Available Payout", value: "$0.00", sub: "Funded only" },
      { label: "Pending", value: "$0.00", sub: "In review" },
    ],
    heroRows: [
      { col1: "Funded Account Profit", col2: "FundingPips", col3: "$1,949.43", badge: "Eligible" },
      { col1: "One-Click Income Sync", col2: "Forex Payouts", col3: "Ready", badge: "Synced" },
      { col1: "CSV Export", col2: "All Records", col3: "1-Click", badge: "Export" },
    ],
    sections: [
      {
        title: "Only funded profits count toward payouts",
        description:
          "Evaluation phases (Phase 1 and Phase 2) never inflate your Available Payout—only real Funded profits appear as withdrawable.",
        bullets: [
          "5 pastel KPI cards in Payout Dashboard",
          "Editable Prop Firm & account linking in Add Payout modal",
          "Performance Summary, Payout Calendar, and Recent Activity",
        ],
        cardLabel: "Payout Breakdown",
        cardMetric: "Funded Only",
        cardRows: [
          { label: "Evaluation Profit", value: "Excluded", tone: "neutral" },
          { label: "Funded Profit", value: "Tracked Live", tone: "mint" },
          { label: "Income Sync", value: "Enabled", tone: "mint" },
        ],
      },
      {
        title: "Connect trading payouts to real life",
        description:
          "Sync any approved payout straight into Personal Wallet's Income → Forex Payouts category so your real-world net worth stays accurate.",
        bullets: [
          "Automatic USD conversion and ledger entry",
          "Export payout journal to CSV anytime",
          "Clear status badges: Pending, Approved, Paid",
        ],
        cardLabel: "Income Integration",
        cardMetric: "1-Click Sync",
        cardRows: [
          { label: "Destination", value: "Income → Forex", tone: "mint" },
          { label: "Currency", value: "USD ($)", tone: "neutral" },
          { label: "CSV Export", value: "Available", tone: "mint" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Get funded & build profit",
        description: "Only Funded accounts contribute to your Available Payout balance.",
        previewBadge: "STEP 01 · EARN",
        previewTitle: "Funded Balance",
        previewRows: [
          { label: "Account", value: "FundingPips Funded" },
          { label: "Status", value: "Active" },
        ],
      },
      {
        number: "02",
        title: "Record your payout",
        description: "Log the prop firm, amount, date, and status in Add Payout.",
        previewBadge: "STEP 02 · RECORD",
        previewTitle: "Payout Logged",
        previewRows: [
          { label: "Journal", value: "Payout Journal" },
          { label: "Status", value: "Paid / Pending" },
        ],
      },
      {
        number: "03",
        title: "Sync to Income & export",
        description: "Reflect your trading income in your lifetime USD ledger.",
        previewBadge: "STEP 03 · SYNC",
        previewTitle: "Ledger Updated",
        previewRows: [
          { label: "Category", value: "Forex Payouts" },
          { label: "Export", value: "CSV Ready" },
        ],
      },
    ],
  },
  "lifetime-ledger": {
    slug: "lifetime-ledger",
    eyebrow: "LIFETIME LEDGER",
    title: "Your personal finances in one USD timeline",
    subtitle:
      "Track Income, Transactions, Gym, Vacations, Health (with PDF/image receipts), and Dates (with photos) in one organized workspace.",
    heroWindowTitle: "Personal Wallet — Overview & Ledger",
    heroKpis: [
      { label: "Total Income", value: "$8,450", sub: "USD" },
      { label: "Total Spending", value: "$3,120", sub: "Tracked" },
      { label: "Net Cashflow", value: "+$5,330", sub: "Saved" },
    ],
    heroRows: [
      { col1: "Monthly Salary & Payouts", col2: "Income", col3: "+$8,450", badge: "USD" },
      { col1: "Health & Medical Receipt", col2: "Health", col3: "-$240", badge: "PDF" },
      { col1: "Dubai Trip Budget", col2: "Vacation", col3: "-$1,450", badge: "Trip" },
    ],
    sections: [
      {
        title: "Every life category in one place",
        description:
          "Filter by Month, Year, or Lifetime across Overview, Income, Transactions, Gym, Health, Vacation, and Date pages.",
        bullets: [
          "Consistent USD ($) reporting across every category",
          "Attach medical PDF/image receipts to Health expenses",
          "Keep outing photos linked directly to Dates & Outings",
        ],
        cardLabel: "Category Breakdown",
        cardMetric: "6 Active Modules",
        cardRows: [
          { label: "Income & Reports", value: "PDF / Print", tone: "mint" },
          { label: "Health Vault", value: "Receipts Saved", tone: "mint" },
          { label: "Vacation Trips", value: "Per-Trip Budget", tone: "neutral" },
        ],
      },
      {
        title: "Clean reports whenever you need them",
        description:
          "Generate printable Income Reports and inspect spending trends by category without touching a spreadsheet.",
        bullets: [
          "Custom categories with color badges",
          "Fast add-transaction and edit modals",
          "Private per-user Neon PostgreSQL storage",
        ],
        cardLabel: "Monthly Cashflow",
        cardMetric: "+$5,330 Net",
        cardRows: [
          { label: "Savings Rate", value: "63%", tone: "mint" },
          { label: "Receipts Attached", value: "100%", tone: "mint" },
          { label: "Reporting", value: "USD ($)", tone: "neutral" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Log income or spending",
        description: "Record any transaction with category, amount, date, and optional receipt.",
        previewBadge: "STEP 01 · CAPTURE",
        previewTitle: "Transaction Saved",
        previewRows: [
          { label: "Currency", value: "USD ($)" },
          { label: "Receipts", value: "Supported" },
        ],
      },
      {
        number: "02",
        title: "Filter by any timeframe",
        description: "Switch between current month, year, or lifetime totals seamlessly.",
        previewBadge: "STEP 02 · FILTER",
        previewTitle: "Timeframe Active",
        previewRows: [
          { label: "Periods", value: "Month / Year / All" },
          { label: "Updates", value: "Instant" },
        ],
      },
      {
        number: "03",
        title: "Export & review cashflow",
        description: "Print clean income reports and keep your net cashflow positive.",
        previewBadge: "STEP 03 · REVIEW",
        previewTitle: "Report Ready",
        previewRows: [
          { label: "Net Savings", value: "Tracked Live" },
          { label: "Export", value: "Print / PDF" },
        ],
      },
    ],
  },
  "position-calculator": {
    slug: "position-calculator",
    eyebrow: "POSITION CALCULATOR",
    title: "Exact lot sizes in seconds",
    subtitle:
      "Calculate your exact position size from account balance, risk percentage, and stop-loss pips before placing any order.",
    heroWindowTitle: "Personal Wallet — Position Size Calculator",
    heroKpis: [
      { label: "Account Balance", value: "$50,000", sub: "Capital" },
      { label: "Risk %", value: "1.0%", sub: "$500 max loss" },
      { label: "Lot Size", value: "2.50 lots", sub: "20 pip SL" },
    ],
    heroRows: [
      { col1: "EURUSD · 20 pips SL", col2: "1% ($500)", col3: "2.50 Lots", badge: "Exact" },
      { col1: "GBPUSD · 25 pips SL", col2: "1% ($500)", col3: "2.00 Lots", badge: "Exact" },
      { col1: "XAUUSD · 50 pips SL", col2: "0.5% ($250)", col3: "0.50 Lots", badge: "Exact" },
    ],
    sections: [
      {
        title: "Never over-leverage a trade again",
        description:
          "Know the exact dollar risk and lot size before clicking Buy or Sell—protecting both personal accounts and strict prop firm drawdown limits.",
        bullets: [
          "Instant calculation from Balance, Risk %, and Stop-Loss pips",
          "Shows exact dollar risk alongside recommended lot size",
          "Built right inside the Forex workspace",
        ],
        cardLabel: "Risk Check",
        cardMetric: "1.0% = $500",
        cardRows: [
          { label: "Recommended Lots", value: "2.50", tone: "mint" },
          { label: "Dollar Risk", value: "$500.00", tone: "neutral" },
          { label: "Drawdown Safe", value: "Yes", tone: "mint" },
        ],
      },
      {
        title: "Built for Prop Firm rules",
        description:
          "Pair exact lot sizing with your account's Daily Drawdown and Max Drawdown limits so one bad trade never breaks your challenge.",
        bullets: [
          "Supports 0.25%, 0.5%, 1%, or custom risk",
          "Works for Forex majors, crosses, and Gold",
          "Zero mental math under market pressure",
        ],
        cardLabel: "Prop Safety",
        cardMetric: "Within 5% Daily Limit",
        cardRows: [
          { label: "Daily Limit", value: "$2,500", tone: "neutral" },
          { label: "This Trade Risk", value: "$500", tone: "mint" },
          { label: "Buffer Remaining", value: "$2,000", tone: "mint" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Enter balance & risk %",
        description: "Input your account equity and the percentage you are willing to risk.",
        previewBadge: "STEP 01 · RISK",
        previewTitle: "Risk Defined",
        previewRows: [
          { label: "Balance", value: "$50,000" },
          { label: "Max Loss", value: "$500 (1%)" },
        ],
      },
      {
        number: "02",
        title: "Set stop-loss pips",
        description: "Enter your technical stop-loss distance in pips.",
        previewBadge: "STEP 02 · STOP LOSS",
        previewTitle: "Distance Set",
        previewRows: [
          { label: "Pair", value: "EURUSD" },
          { label: "Stop Loss", value: "20 pips" },
        ],
      },
      {
        number: "03",
        title: "Copy your exact lot size",
        description: "Use the calculated lot size to execute cleanly and consistently.",
        previewBadge: "STEP 03 · EXECUTE",
        previewTitle: "2.50 Lots Ready",
        previewRows: [
          { label: "Position Size", value: "2.50 Lots" },
          { label: "Risk Verified", value: "$500.00" },
        ],
      },
    ],
  },
  "crypto-portfolio": {
    slug: "crypto-portfolio",
    eyebrow: "CRYPTO PORTFOLIO",
    title: "Track crypto holdings with live market prices",
    subtitle:
      "Compare your entry cost basis against live CoinGecko spot prices and monitor unrealized P&L in USD automatically.",
    heroWindowTitle: "Personal Wallet — Crypto Investments",
    heroKpis: [
      { label: "Portfolio Value", value: "$14,280", sub: "Live CoinGecko" },
      { label: "Cost Basis", value: "$10,500", sub: "Invested" },
      { label: "Unrealized P&L", value: "+$3,780", sub: "+36.0%" },
    ],
    heroRows: [
      { col1: "Bitcoin (BTC)", col2: "0.10 BTC", col3: "+$2,450", badge: "+34%" },
      { col1: "Ethereum (ETH)", col2: "1.50 ETH", col3: "+$980", badge: "+29%" },
      { col1: "Solana (SOL)", col2: "20.0 SOL", col3: "+$350", badge: "+41%" },
    ],
    sections: [
      {
        title: "Live spot prices without manual spreadsheets",
        description:
          "CoinGecko integration keeps your holdings valued in real time so you always know your true net worth in USD.",
        bullets: [
          "Automatic live price updates via CoinGecko",
          "Tracks entry price, quantity, and total cost basis",
          "Clear unrealized P&L in both USD and percentage",
        ],
        cardLabel: "Live Valuation",
        cardMetric: "$14,280.00",
        cardRows: [
          { label: "BTC Spot", value: "Live Synced", tone: "mint" },
          { label: "Cost Basis", value: "$10,500", tone: "neutral" },
          { label: "Unrealized Gain", value: "+$3,780", tone: "mint" },
        ],
      },
      {
        title: "Unified with your cashflow & trading",
        description:
          "See your crypto investments alongside your lifetime USD ledger and Forex portfolio in one clean dashboard.",
        bullets: [
          "Add or update buys and sells in seconds",
          "Consistent USD reporting across all assets",
          "Private per-user database storage",
        ],
        cardLabel: "Portfolio Mix",
        cardMetric: "3 Assets",
        cardRows: [
          { label: "BTC Allocation", value: "62%", tone: "neutral" },
          { label: "ETH Allocation", value: "26%", tone: "neutral" },
          { label: "SOL Allocation", value: "12%", tone: "mint" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Add your crypto holdings",
        description: "Record the coin, quantity, and your entry cost in USD.",
        previewBadge: "STEP 01 · ADD",
        previewTitle: "Position Logged",
        previewRows: [
          { label: "Asset", value: "Bitcoin (BTC)" },
          { label: "Cost Basis", value: "$6,500" },
        ],
      },
      {
        number: "02",
        title: "Live prices update automatically",
        description: "Personal Wallet fetches live CoinGecko spot prices in the background.",
        previewBadge: "STEP 02 · LIVE",
        previewTitle: "Prices Synced",
        previewRows: [
          { label: "Data Source", value: "CoinGecko" },
          { label: "Currency", value: "USD ($)" },
        ],
      },
      {
        number: "03",
        title: "Monitor unrealized P&L",
        description: "Track your portfolio value and gains at a glance.",
        previewBadge: "STEP 03 · TRACK",
        previewTitle: "+$3,780 Unrealized",
        previewRows: [
          { label: "Total Value", value: "$14,280" },
          { label: "Return", value: "+36.0%" },
        ],
      },
    ],
  },
  "economic-calendar": {
    slug: "economic-calendar",
    eyebrow: "ECONOMIC CALENDAR",
    title: "High-impact macro news before you trade",
    subtitle:
      "Stream the live Myfxbook economic calendar inside Personal Wallet, filtered by currency, impact level, and trading session.",
    heroWindowTitle: "Personal Wallet — Economic Calendar",
    heroKpis: [
      { label: "High Impact", value: "3", sub: "Today" },
      { label: "Currencies", value: "USD · EUR · GBP", sub: "Filtered" },
      { label: "Feed", value: "Live", sub: "Myfxbook" },
    ],
    heroRows: [
      { col1: "USD · Core CPI m/m", col2: "15:30", col3: "Forecast 0.3%", badge: "High" },
      { col1: "EUR · ECB Rate Decision", col2: "16:15", col3: "Forecast 3.0%", badge: "High" },
      { col1: "GBP · GDP q/q", col2: "10:00", col3: "Forecast 0.2%", badge: "Medium" },
    ],
    sections: [
      {
        title: "Filter out the noise",
        description:
          "Focus only on the currencies and impact levels that move your pairs—no cluttered ad-heavy websites required.",
        bullets: [
          "Live Myfxbook economic feed inside Forex Tools",
          "Filter by High, Medium, or Low impact events",
          "Filter by currency (USD, EUR, GBP, JPY, etc.)",
        ],
        cardLabel: "Event Filter",
        cardMetric: "USD · High Impact",
        cardRows: [
          { label: "Core CPI m/m", value: "High Impact", tone: "rose" },
          { label: "FOMC Minutes", value: "High Impact", tone: "rose" },
          { label: "Initial Jobless Claims", value: "Medium", tone: "neutral" },
        ],
      },
      {
        title: "Protect funded accounts around news",
        description:
          "Check upcoming red-folder news before entering any setup so you never violate prop firm news-trading rules.",
        bullets: [
          "Clear actual vs forecast vs previous columns",
          "Timezone-aligned event schedule",
          "One click away from your Trading Journal",
        ],
        cardLabel: "News Guard",
        cardMetric: "Pre-Session Check",
        cardRows: [
          { label: "Next Red Folder", value: "In 2h 15m", tone: "rose" },
          { label: "Pairs Affected", value: "EURUSD, XAUUSD", tone: "neutral" },
          { label: "Status", value: "Prepared", tone: "mint" },
        ],
      },
    ],
    howItWorks: [
      {
        number: "01",
        title: "Open Economic Calendar",
        description: "Check today's or this week's upcoming macro releases.",
        previewBadge: "STEP 01 · CHECK",
        previewTitle: "Live Feed Loaded",
        previewRows: [
          { label: "Source", value: "Myfxbook" },
          { label: "Window", value: "This Week" },
        ],
      },
      {
        number: "02",
        title: "Filter currency & impact",
        description: "Select High Impact and the currencies you actively trade.",
        previewBadge: "STEP 02 · FILTER",
        previewTitle: "Red-Folder Focus",
        previewRows: [
          { label: "Currencies", value: "USD, EUR, GBP" },
          { label: "Impact", value: "High Only" },
        ],
      },
      {
        number: "03",
        title: "Plan entries safely",
        description: "Time your Trading Journal entries around major volatility.",
        previewBadge: "STEP 03 · TRADE",
        previewTitle: "Session Protected",
        previewRows: [
          { label: "News Risk", value: "Accounted For" },
          { label: "Journal", value: "Ready" },
        ],
      },
    ],
  },
};

export const FEATURE_LIST = Object.values(FEATURES_CATALOG);
