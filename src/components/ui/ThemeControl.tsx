"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type ColorScheme = "system" | "light" | "dark";

const THEME_EVENT = "pf-color-scheme-change";

function subscribeScheme(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === "color-scheme") callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getSchemeSnapshot(): ColorScheme {
  try {
    const val = localStorage.getItem("color-scheme");
    if (val === "light" || val === "dark") return val;
  } catch {
    // Ignore storage denial
  }
  return "system";
}

function subscribeSystemDark(callback: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getSystemDarkSnapshot(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyScheme(scheme: ColorScheme) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", scheme === "system" ? "light dark" : scheme);
  }
  try {
    if (scheme === "system") {
      localStorage.removeItem("color-scheme");
    } else {
      localStorage.setItem("color-scheme", scheme);
    }
  } catch {
    // Ignore storage denial
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

/**
 * Three-state theme preference control (System, Light, Dark) for Settings.
 */
export function ThemeControl() {
  const scheme = useSyncExternalStore<ColorScheme>(
    subscribeScheme,
    getSchemeSnapshot,
    () => "system"
  );
  const systemDark = useSyncExternalStore<boolean>(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    () => false
  );

  const options: { id: ColorScheme; label: string; icon: React.ReactNode }[] = [
    {
      id: "system",
      label: `System (${systemDark ? "Currently dark" : "Currently light"})`,
      icon: <Monitor className="h-4 w-4" />,
    },
    {
      id: "light",
      label: "Light",
      icon: <Sun className="h-4 w-4" />,
    },
    {
      id: "dark",
      label: "Dark",
      icon: <Moon className="h-4 w-4" />,
    },
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Color theme">
      {options.map((opt) => {
        const active = scheme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => applyScheme(opt.id)}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
              active
                ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--foreground)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {opt.icon}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ThemeToggle({ collapsed = false }: { collapsed?: boolean }) {
  const scheme = useSyncExternalStore<ColorScheme>(
    subscribeScheme,
    getSchemeSnapshot,
    () => "system"
  );
  const systemDark = useSyncExternalStore<boolean>(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    () => false
  );
  const isDark = scheme === "dark" || (scheme === "system" && systemDark);

  return (
    <button
      type="button"
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label="Dark Mode"
      aria-pressed={isDark}
      onClick={() => applyScheme(isDark ? "light" : "dark")}
      className={`flex min-h-10 w-full items-center rounded-xl px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] ${
        collapsed ? "justify-center" : "gap-3"
      }`}
    >
      <Moon className="h-4 w-4 shrink-0" />
      {!collapsed ? <span>Dark Mode</span> : null}
    </button>
  );
}
