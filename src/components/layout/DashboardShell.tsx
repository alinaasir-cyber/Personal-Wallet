"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import {
  Activity,
  Award,
  BookOpen,
  Briefcase,
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarHeart,
  CandlestickChart,
  ChevronLeft,
  ChevronRight,
  Coins,
  Dumbbell,
  FileSpreadsheet,
  FolderTree,
  Globe,
  Heart,
  HeartPulse,
  History,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  MapPin,
  Menu,
  MoreHorizontal,
  NotebookPen,
  Pill,
  Plane,
  Settings,
  Shirt,
  Sparkles,
  TrendingUp,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { ThemeToggle } from "@/components/ui/ThemeControl";

interface DashboardShellProps {
  user: {
    name: string;
    email: string;
    role: "USER";
  };
  children: React.ReactNode;
}

interface SubNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchQuery?: { key: string; value: string };
  sectionHeading?: string;
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  matchPrefixes?: string[];
  children?: SubNavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
  },
  {
    id: "transactions",
    label: "Transactions",
    icon: ListOrdered,
    href: "/transactions",
  },
  {
    id: "income",
    label: "Income",
    icon: TrendingUp,
    matchPrefixes: ["/income", "/transactions"],
    children: [
      {
        href: "/income",
        label: "Income Overview",
        icon: TrendingUp,
      },
      {
        href: "/transactions?domain=INCOME",
        label: "Income Ledger",
        icon: TrendingUp,
        matchQuery: { key: "domain", value: "INCOME" },
      },
    ],
  },
  {
    id: "gym",
    label: "Gym & Fitness",
    icon: Dumbbell,
    matchPrefixes: ["/gym"],
    children: [
      { href: "/gym", label: "All Gym & Fitness", icon: Dumbbell },
      {
        href: "/gym?sub=MEMBERSHIP",
        label: "Gym Memberships",
        icon: Building2,
        matchQuery: { key: "sub", value: "MEMBERSHIP" },
      },
      {
        href: "/gym?sub=GEAR",
        label: "Gear & Apparel",
        icon: Shirt,
        matchQuery: { key: "sub", value: "GEAR" },
      },
      {
        href: "/gym?sub=SUPPLEMENT",
        label: "Supplements",
        icon: Sparkles,
        matchQuery: { key: "sub", value: "SUPPLEMENT" },
      },
      {
        href: "/gym?sub=VITAMIN",
        label: "Vitamins",
        icon: Pill,
        matchQuery: { key: "sub", value: "VITAMIN" },
      },
    ],
  },
  {
    id: "vacation",
    label: "Vacation",
    icon: Plane,
    matchPrefixes: ["/vacation"],
    children: [
      { href: "/vacation", label: "All Trips", icon: Plane },
      {
        href: "/vacation?party=SOLO",
        label: "Solo",
        icon: User,
        matchQuery: { key: "party", value: "SOLO" },
      },
      {
        href: "/vacation?party=TWO_PEOPLE",
        label: "2 People",
        icon: Users,
        matchQuery: { key: "party", value: "TWO_PEOPLE" },
      },
      {
        href: "/vacation?party=GROUP",
        label: "Group / Family",
        icon: Users,
        matchQuery: { key: "party", value: "GROUP" },
      },
    ],
  },
  {
    id: "health",
    label: "Health",
    icon: HeartPulse,
    matchPrefixes: ["/health"],
    children: [
      { href: "/health", label: "All Medical", icon: Activity },
      {
        href: "/health?for=SELF",
        label: "My Health (Self)",
        icon: User,
        matchQuery: { key: "for", value: "SELF" },
      },
      {
        href: "/health?for=OTHER",
        label: "Paid for Others",
        icon: Users,
        matchQuery: { key: "for", value: "OTHER" },
      },
    ],
  },
  {
    id: "date",
    label: "Dates & Outings",
    icon: Heart,
    matchPrefixes: ["/date"],
    children: [
      { href: "/date", label: "All Outings", icon: CalendarHeart },
      {
        href: "/date?view=upcoming",
        label: "Upcoming Outings",
        icon: CalendarCheck,
        matchQuery: { key: "view", value: "upcoming" },
      },
      {
        href: "/date?view=venues",
        label: "Venues & Places",
        icon: MapPin,
        matchQuery: { key: "view", value: "venues" },
      },
      {
        href: "/date?view=completed",
        label: "Completed Outings",
        icon: History,
        matchQuery: { key: "view", value: "completed" },
      },
      {
        href: "/date?view=calendar",
        label: "Outing Calendar",
        icon: CalendarCheck,
        matchQuery: { key: "view", value: "calendar" },
      },
      {
        href: "/date?view=expenses",
        label: "Outing Expenses",
        icon: Wallet,
        matchQuery: { key: "view", value: "expenses" },
      },
      {
        href: "/date?view=memories",
        label: "Photos & Memories",
        icon: Sparkles,
        matchQuery: { key: "view", value: "memories" },
      },
    ],
  },
  {
    id: "investments",
    label: "Crypto & Investments",
    icon: Coins,
    matchPrefixes: ["/investments"],
    children: [
      { href: "/investments", label: "Live Portfolio", icon: Coins },
      { href: "/investments#history", label: "Trade History", icon: History },
    ],
  },
  {
    id: "forex",
    label: "Forex",
    icon: CandlestickChart,
    matchPrefixes: ["/forex"],
    children: [
      { href: "/forex", label: "Dashboard", icon: LayoutDashboard },
      { href: "/forex/routine", label: "Routine & Goal tracker", icon: CalendarCheck },
      { href: "/forex/journal", label: "Trading Journal", icon: BookOpen },
      { href: "/forex/accounts", label: "My Portfolio", icon: Briefcase },
      { href: "/forex/certificates", label: "Certificates", icon: Award },
      { href: "/forex/notebook", label: "Notebook", icon: NotebookPen },
      {
        href: "/forex?view=analytics",
        label: "Analytics",
        icon: BarChart3,
        matchQuery: { key: "view", value: "analytics" },
      },
      {
        href: "/forex/economic-calendar",
        label: "Economic Calendar",
        icon: Globe,
        sectionHeading: "TOOLS",
      },
      {
        href: "/forex/payouts",
        label: "Dashboard",
        icon: LayoutDashboard,
        sectionHeading: "PAYOUTS",
      },
      {
        href: "/forex/payouts/journal",
        label: "Payout Journal",
        icon: FileSpreadsheet,
      },
    ],
  },
  {
    id: "categories",
    label: "Categories",
    icon: FolderTree,
    href: "/categories",
  },
];

function SidebarNavContent({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isSubActive = (sub: SubNavItem) => {
    const basePath = sub.href.split("?")[0].split("#")[0];
    if (pathname !== basePath) return false;
    if (sub.matchQuery) {
      return searchParams.get(sub.matchQuery.key) === sub.matchQuery.value;
    }
    return (
      !searchParams.get("sub") &&
      !searchParams.get("party") &&
      !searchParams.get("for") &&
      !searchParams.get("domain") &&
      !searchParams.get("view")
    );
  };

  const isGroupDefaultOpen = (group: NavGroup) => {
    if (group.id === "income" && searchParams.get("domain") === "INCOME") {
      return true;
    }
    if (group.id === "transactions") return false;
    return Boolean(
      group.matchPrefixes?.some(
        (prefix) =>
          prefix !== "/transactions" &&
          (pathname === prefix || pathname.startsWith(`${prefix}/`))
      )
    );
  };

  return (
    <nav
      aria-label="Main navigation"
      className="nav-accordion flex-1 space-y-1 px-3 py-4"
    >
      {NAV_GROUPS.map((group) => {
        const Icon = group.icon;

        if (collapsed) {
          const targetHref = group.href ?? group.children?.[0]?.href ?? "/dashboard";
          const active = group.href
            ? pathname === group.href
            : Boolean(
                group.matchPrefixes?.some(
                  (p) => pathname === p || pathname.startsWith(`${p}/`)
                )
              );
          return (
            <Link
              key={group.id}
              href={targetHref}
              title={group.label}
              aria-label={group.label}
              onClick={onNavigate}
              className={`flex h-10 w-full items-center justify-center rounded-xl transition-colors ${
                active
                  ? "bg-emerald-100/85 text-emerald-900 shadow-[inset_0_0_0_1px_rgba(14,165,233,0.25)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
            </Link>
          );
        }

        if (!group.children && group.href) {
          const active =
            pathname === group.href &&
            !(group.id === "transactions" && searchParams.get("domain") === "INCOME");
          return (
            <Link
              key={group.id}
              href={group.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-emerald-100/85 text-emerald-900 font-semibold shadow-[inset_0_0_0_1px_rgba(14,165,233,0.25)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{group.label}</span>
            </Link>
          );
        }

        const defaultOpen = isGroupDefaultOpen(group);
        return (
          <details key={group.id} open={defaultOpen || undefined} className="group">
            <summary
              className={`flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                defaultOpen
                  ? "text-[var(--foreground)] bg-[var(--surface-muted)]/60"
                  : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{group.label}</span>
              </span>
              <ChevronRight className="nav-chevron h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
            </summary>

            <div className="ml-5 mt-1 space-y-0.5 border-l-2 border-emerald-300/60 pl-3 dark:border-emerald-500/30">
              {group.children?.map((sub) => {
                const SubIcon = sub.icon;
                const subActive = isSubActive(sub);
                return (
                  <div key={sub.href}>
                    {sub.sectionHeading ? (
                      <p className="px-2.5 pt-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                        {sub.sectionHeading}
                      </p>
                    ) : null}
                    <Link
                      href={sub.href}
                      onClick={onNavigate}
                      aria-current={subActive ? "page" : undefined}
                      className={`flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                        subActive
                          ? "bg-emerald-100/85 font-semibold text-emerald-900 shadow-[inset_0_0_0_1px_rgba(14,165,233,0.25)]"
                          : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      <SubIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{sub.label}</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}
    </nav>
  );
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => setDrawerOpen(false);
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  return (
    <div className="min-h-screen flex bg-[var(--background)] text-[var(--foreground)]">
      {/* Desktop Sidebar */}
      <aside
        className={`relative hidden lg:flex lg:shrink-0 lg:flex-col border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen transition-[width] duration-200 pf-card ${
          sidebarCollapsed ? "lg:w-[76px]" : "lg:w-64"
        }`}
      >
        <div
          className={`flex h-16 items-center border-b border-[var(--border)] ${
            sidebarCollapsed ? "justify-center px-2" : "gap-3 px-5"
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            <Wallet className="h-5 w-5" />
          </div>
          {!sidebarCollapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight">
                Personal Wallet
              </p>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3.5 top-5 z-20 hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)] shadow-sm transition-colors"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        <div className="flex flex-1 flex-col overflow-y-auto">
          <Suspense>
            <SidebarNavContent collapsed={sidebarCollapsed} />
          </Suspense>
        </div>
        <AccountMenu
          user={user}
          collapsed={sidebarCollapsed}
        />
      </aside>

      {/* Mobile Navigation Drawer (<dialog>) */}
      <dialog
        ref={dialogRef}
        aria-label="Navigation menu"
        {...({ closedby: "any" } as Record<string, string>)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setDrawerOpen(false);
        }}
        className="m-0 h-dvh max-h-dvh w-72 max-w-[82vw] border-r border-[var(--border)] bg-[var(--surface)] p-0 text-[var(--foreground)] backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-[var(--border)] px-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                <Wallet className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold">Personal Wallet</span>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto">
            <Suspense>
              <SidebarNavContent onNavigate={() => setDrawerOpen(false)} />
            </Suspense>
          </div>
          <AccountMenu
            user={user}
            onNavigate={() => setDrawerOpen(false)}
          />
        </div>
      </dialog>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface)]/90 px-4 backdrop-blur-md sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold">Personal Wallet</span>
          <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            USD
          </span>
        </header>

        <main className="dashboard-content w-full flex-1 px-3 py-5 sm:px-4 lg:px-5 2xl:px-6 pf-animate-in">
          {children}
        </main>
      </div>
    </div>
  );
}

function AccountMenu({
  user,
  collapsed = false,
  onNavigate,
}: {
  user: DashboardShellProps["user"];
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const initials =
    user.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U";

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative border-t border-[var(--border)] p-3">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${user.name} account options`}
        title={collapsed ? `${user.name} account options` : undefined}
        onClick={() => setOpen((current) => !current)}
        className={`flex min-h-11 w-full items-center rounded-xl bg-[var(--surface-muted)] px-2.5 py-2 text-left transition-colors hover:bg-[var(--surface-muted)]/75 ${
          collapsed ? "justify-center gap-1" : "gap-2.5"
        }`}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-400 text-xs font-bold text-white">
          {initials}
        </span>
        {!collapsed ? (
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--foreground)]">
            {user.name}
          </span>
        ) : null}
        <MoreHorizontal className="h-4 w-4 shrink-0 text-[var(--muted)]" />
      </button>

      {open ? (
        <div
          id={panelId}
          className={`absolute bottom-full z-30 mb-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg ${
            collapsed ? "left-0 w-56" : "left-3 right-3"
          }`}
        >
          <div className="mb-1 border-b border-[var(--border)] px-2 py-2">
            <p className="truncate text-sm font-semibold text-[var(--foreground)]">
              {user.name}
            </p>
            <p className="truncate text-xs text-[var(--muted)]">{user.email}</p>
          </div>
          <Link
            href="/settings"
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
            aria-current={pathname === "/settings" ? "page" : undefined}
            className="flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </Link>
          <div className="my-1">
            <ThemeToggle />
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
