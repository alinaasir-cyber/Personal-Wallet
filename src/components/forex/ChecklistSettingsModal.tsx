"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Camera, Plus, Trash2, X } from "lucide-react";
import {
  getCurrentUserBasicInfoAction,
  sendCurrentUserPasswordResetLinkAction,
  updateCurrentUserNameAction,
} from "@/actions/auth";
import {
  createForexChecklistAction,
  deleteForexChecklistAction,
} from "@/actions/forex/journal";
import { ModalDialog } from "@/components/ui/ModalDialog";

export interface ChecklistItemSummary {
  id: string;
  name: string;
  isDefault: boolean;
  rules: string[];
}

type SettingsTab =
  | "basic"
  | "security"
  | "billing"
  | "affiliate"
  | "customization"
  | "checklists";

const PRESET_RULES = [
  "1- Soo Hel Trend [1H/H4 For S1 15m For S2/3 5m For S4",
  "2- Soo Hel Zone Ka Maamula Order Flow-ga Suuqa",
  "3- Sug Liqudity Laga Helo Meel u dhaw Zone-ka Orderflow-ga hayay",
  "4- Sug In Liquditygii lagu jabiyo dhaqaqyadii ahaa Rversal Volume-ka",
  "5- Hubi in dhaqaaqyada Volume-ka ah ay keneen CTB",
  "6- Hubi in Inside iyo Momentum-Kuba aysan kaso horjeedin",
];

const INITIAL_ITEMS: string[] = [];

type FontChoice = "plus-jakarta" | "inter" | "manrope";

function readStoredTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  try {
    return window.localStorage.getItem("color-scheme") === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

function readStoredHideInfo(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem("pw_hide_personal_info") === "true";
  } catch {
    return false;
  }
}

function readStoredFont(): FontChoice {
  if (typeof window === "undefined") return "plus-jakarta";
  try {
    const val = window.localStorage.getItem("pw_font");
    if (val === "inter" || val === "manrope") return val;
  } catch {
    // ignore
  }
  return "plus-jakarta";
}

export function ChecklistSettingsModal({
  open,
  onClose,
  checklists,
  onChecklistCreated,
  onChecklistDeleted,
  onSelectChecklist,
}: {
  open: boolean;
  onClose: () => void;
  checklists: ChecklistItemSummary[];
  onChecklistCreated: (newChecklistId: string) => void;
  onChecklistDeleted?: (deletedChecklistId: string) => void;
  onSelectChecklist: (checklistId: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("checklists");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [items, setItems] = useState<string[]>(INITIAL_ITEMS);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [themeMode, setThemeMode] = useState<"light" | "dark">(readStoredTheme);
  const [hidePersonalInfo, setHidePersonalInfo] = useState<boolean>(readStoredHideInfo);
  const [fontChoice, setFontChoice] = useState<FontChoice>(readStoredFont);
  const [resetStatus, setResetStatus] = useState<{
    type: "success" | "error";
    message: string;
    devPreviewUrl?: string;
  } | null>(null);
  const [isSendingReset, startResetTransition] = useTransition();

  const [profileInfo, setProfileInfo] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState("");
  const [profilePhoneDraft, setProfilePhoneDraft] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem("pw_profile_phone") || "";
    } catch {
      return "";
    }
  });
  const [profilePhoto, setProfilePhoto] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem("pw_profile_photo");
    } catch {
      return null;
    }
  });
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, startProfileTransition] = useTransition();
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open || profileInfo) return;
    let cancelled = false;
    getCurrentUserBasicInfoAction().then((res) => {
      if (!cancelled && res.ok) {
        setProfileInfo(res.data);
        setProfileNameDraft(res.data.name);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, profileInfo]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setProfileError("Photo must be 5 MB or smaller.");
      return;
    }
    setProfileError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProfilePhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    startProfileTransition(async () => {
      const res = await updateCurrentUserNameAction(profileNameDraft);
      if (!res.ok) {
        setProfileError(res.message);
        return;
      }
      try {
        window.localStorage.setItem("pw_profile_phone", profilePhoneDraft.trim());
        if (profilePhoto) {
          window.localStorage.setItem("pw_profile_photo", profilePhoto);
        }
      } catch {
        // ignore
      }
      setProfileInfo((prev) =>
        prev ? { ...prev, name: res.data.name } : prev
      );
      setEditingProfile(false);
    });
  };

  const handleSendResetLink = () => {
    setResetStatus(null);
    startResetTransition(async () => {
      const res = await sendCurrentUserPasswordResetLinkAction();
      if (!res.ok) {
        setResetStatus({ type: "error", message: res.message });
        return;
      }
      setResetStatus({
        type: "success",
        message: res.message ?? `Reset link sent to ${res.data.email}.`,
        devPreviewUrl: res.data.devPreviewUrl,
      });
    });
  };
  const [idleTimeout, setIdleTimeout] = useState<string>(() => {
    if (typeof window === "undefined") return "default";
    try {
      return window.localStorage.getItem("pw_idle_timeout") || "default";
    } catch {
      return "default";
    }
  });
  const [savedIdleTimeout, setSavedIdleTimeout] = useState<string>(() => {
    if (typeof window === "undefined") return "default";
    try {
      return window.localStorage.getItem("pw_idle_timeout") || "default";
    } catch {
      return "default";
    }
  });

  const handleSaveIdleTimeout = () => {
    setSavedIdleTimeout(idleTimeout);
    try {
      window.localStorage.setItem("pw_idle_timeout", idleTimeout);
    } catch {
      // ignore
    }
  };

  const handleThemeChange = (next: "light" | "dark") => {
    setThemeMode(next);
    try {
      window.localStorage.setItem("color-scheme", next);
    } catch {
      // ignore
    }
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", next);
  };

  const handleHideInfoChange = (next: boolean) => {
    setHidePersonalInfo(next);
    try {
      window.localStorage.setItem("pw_hide_personal_info", String(next));
      window.dispatchEvent(new CustomEvent("pw:privacy-change", { detail: next }));
    } catch {
      // ignore
    }
  };

  const handleFontChange = (next: FontChoice) => {
    setFontChoice(next);
    try {
      window.localStorage.setItem("pw_font", next);
    } catch {
      // ignore
    }
    const varMap: Record<FontChoice, string> = {
      "plus-jakarta": "var(--font-plus-jakarta)",
      inter: "var(--font-inter)",
      manrope: "var(--font-manrope)",
    };
    document.documentElement.style.setProperty("--font-sans", varMap[next]);
    document.body.style.setProperty(
      "font-family",
      `${varMap[next]}, system-ui, -apple-system, sans-serif`
    );
  };

  const customChecklists = checklists.filter((c) => !c.isDefault);
  const filledItemsCount = items.filter((item) => item.trim().length > 0).length;

  const handleClose = () => {
    setCreating(false);
    setError(null);
    setActiveTab("checklists");
    onClose();
  };

  const handleItemChange = (index: number, value: string) => {
    setItems((cur) => cur.map((item, i) => (i === index ? value : item)));
  };

  const handleMoveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    setItems((cur) => {
      const next = [...cur];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleRemoveItem = (index: number) => {
    setItems((cur) => cur.filter((_, i) => i !== index));
  };

  const handleAddItem = () => {
    if (items.length >= 20) return;
    setItems((cur) => {
      const nextPreset = PRESET_RULES.find((rule) => !cur.includes(rule));
      return [...cur, nextPreset ?? ""];
    });
  };

  const handleDeleteChecklist = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await deleteForexChecklistAction(id);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      onChecklistDeleted?.(id);
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const rules = items.map((l) => l.trim()).filter(Boolean);
    if (rules.length === 0) {
      setError("Add at least one confirmation rule.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await createForexChecklistAction({ name, rules });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setName("");
      setItems(INITIAL_ITEMS);
      setCreating(false);
      onChecklistCreated(res.data.id);
    });
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title="Settings"
      maxWidthClass="forex-settings-dialog"
    >
      <div className="relative flex min-h-[540px] flex-col bg-white md:flex-row">
        {/* Close button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close settings"
          className="absolute right-4 top-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-[#0f1728]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Left Sidebar */}
        <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-200/75 bg-white p-5 md:w-[232px] md:border-b-0 md:border-r">
          <div>
            <h2 className="text-[20px] font-extrabold tracking-[-0.025em] text-[#0f1728]">
              Settings
            </h2>
            <p className="mt-1 text-[12px] leading-snug text-slate-400">
              Manage your profile, preferences and customization
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <p className="px-2.5 text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                  Profile Settings
                </p>
                <nav className="mt-1.5 space-y-0.5">
                  {[
                    { id: "basic" as const, label: "Basic Info" },
                    { id: "security" as const, label: "Security" },
                    { id: "billing" as const, label: "Subscription & Billing" },
                    { id: "affiliate" as const, label: "Affiliate Program" },
                  ].map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
                          active
                            ? "bg-[#12d6a0] font-bold text-white shadow-[0_6px_16px_-6px_rgba(18,214,160,0.6)]"
                            : "text-slate-600 hover:bg-slate-100/80 hover:text-[#0f1728]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div>
                <p className="px-2.5 text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                  App Settings
                </p>
                <nav className="mt-1.5 space-y-0.5">
                  {[
                    { id: "customization" as const, label: "Customization" },
                    { id: "checklists" as const, label: "Checklists" },
                  ].map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
                          active
                            ? "bg-[#12d6a0] font-bold text-white shadow-[0_6px_16px_-6px_rgba(18,214,160,0.6)]"
                            : "text-slate-600 hover:bg-slate-100/80 hover:text-[#0f1728]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-3.5 text-[12px] text-slate-400">
            Need help?{" "}
            <Link
              href="/settings"
              className="font-bold text-[#0ec493] hover:underline"
            >
              Contact us
            </Link>
          </div>
        </aside>

        {/* Right Content */}
        <div className="flex-1 p-6 sm:p-7 md:pr-14">
          {activeTab === "checklists" ? (
            <div>
              {creating ? (
                <form onSubmit={handleSave} className="space-y-4">
                  <h3 className="text-[16px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                    New checklist
                  </h3>

                  {error ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                    >
                      {error}
                    </div>
                  ) : null}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-cl-name"
                      className="block text-[11px] font-bold uppercase tracking-[0.05em] text-slate-500"
                    >
                      Checklist Name
                    </label>
                    <input
                      id="settings-cl-name"
                      type="text"
                      required
                      placeholder="e.g., My Trading Checklist"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[13.5px] text-[#0f1728] placeholder:text-slate-400 focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-slate-500">
                        Items ({filledItemsCount}/20)
                      </p>
                      <p className="mt-1 text-[12px] text-slate-400">
                        Write each rule the way you want it to appear in the trade checklist. Order here is the order in the trade.
                      </p>
                    </div>

                    {items.length > 0 ? (
                      <div className="space-y-2">
                        {items.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-1.5">
                            <input
                              type="text"
                              autoFocus={idx === items.length - 1}
                              aria-label={`Checklist rule ${idx + 1}`}
                              placeholder={`Enter rule ${idx + 1}...`}
                              value={item}
                              onChange={(e) =>
                                handleItemChange(idx, e.target.value)
                              }
                              className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-[13px] text-[#0f1728] placeholder:text-slate-400 focus:border-[#0ec493] focus:outline-none focus:ring-2 focus:ring-[#0ec493]/20"
                            />
                            <button
                              type="button"
                              onClick={() => handleMoveItem(idx, -1)}
                              disabled={idx === 0}
                              aria-label={`Move rule ${idx + 1} up`}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-35"
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveItem(idx, 1)}
                              disabled={idx === items.length - 1}
                              aria-label={`Move rule ${idx + 1} down`}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-35"
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              aria-label={`Remove rule ${idx + 1}`}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <button
                      type="button"
                      onClick={handleAddItem}
                      disabled={items.length >= 20}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-bold text-[#0f1728] transition-colors hover:bg-slate-50 disabled:opacity-45"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add item</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="min-h-[46px] flex-1 rounded-2xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-5 text-[13.5px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(16,185,129,0.55)] transition-all hover:brightness-[1.03] disabled:opacity-60"
                    >
                      {isPending ? "Saving..." : "Save Checklist"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreating(false);
                        setError(null);
                      }}
                      className="min-h-[46px] rounded-2xl border border-slate-200 bg-white px-5 text-[13.5px] font-bold text-[#0f1728] transition-colors hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[16px] font-extrabold tracking-[-0.015em] text-[#0f1728]">
                        Your Checklists
                      </h3>
                      <p className="mt-1 text-[13px] text-slate-400">
                        The default one is preselected when you add a trade.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setCreating(true);
                      }}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-4 py-2 text-[13px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(16,185,129,0.55)] transition-all hover:-translate-y-[1px] hover:brightness-[1.03]"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                      <span>New checklist</span>
                    </button>
                  </div>

                  {error ? (
                    <div
                      role="alert"
                      className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                    >
                      {error}
                    </div>
                  ) : null}

                  {customChecklists.length === 0 ? (
                    <p className="mt-7 text-[13.5px] font-medium text-slate-400">
                      No custom checklists created yet.
                    </p>
                  ) : (
                    <div className="mt-5 space-y-2.5">
                      {customChecklists.map((cl) => (
                        <div
                          key={cl.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 transition-colors hover:border-[#bceee0] hover:bg-[#effcf8]/50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-bold text-[#0f1728]">
                              {cl.name}
                            </p>
                            <p className="text-[11.5px] font-medium text-slate-400">
                              {cl.rules.length}{" "}
                              {cl.rules.length === 1 ? "rule" : "rules"}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectChecklist(cl.id);
                                handleClose();
                              }}
                              className="rounded-xl border border-[#bceee0] bg-white px-3 py-1.5 text-xs font-bold text-[#0c9c74] transition-colors hover:bg-[#0ec493] hover:text-white"
                            >
                              Use
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDeleteChecklist(cl.id)}
                              aria-label={`Delete checklist ${cl.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200/80 bg-white text-rose-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : activeTab === "customization" ? (
            <div className="space-y-3.5 pt-1">
              {/* Theme */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
                <div>
                  <h3 className="text-[14px] font-bold text-[#0f1728]">Theme</h3>
                  <p className="mt-0.5 text-[12px] text-slate-400">
                    Light or dark appearance.
                  </p>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Theme appearance"
                  className="inline-flex items-center rounded-xl border border-slate-200/90 bg-white p-0.5"
                >
                  {[
                    { id: "light" as const, label: "Light" },
                    { id: "dark" as const, label: "Dark" },
                  ].map((opt) => {
                    const active = themeMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleThemeChange(opt.id)}
                        className={`rounded-lg px-3.5 py-1.5 text-[12.5px] font-bold transition-colors ${
                          active
                            ? "bg-[#12d6a0] text-white"
                            : "text-slate-600 hover:text-[#0f1728]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hide Personal Info */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
                <div>
                  <h3 className="text-[14px] font-bold text-[#0f1728]">
                    Hide Personal Info
                  </h3>
                  <p className="mt-0.5 text-[12px] text-slate-400">
                    Mask balances and P&amp;L, handy when screen-sharing.
                  </p>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Hide personal info"
                  className="inline-flex items-center rounded-xl border border-slate-200/90 bg-white p-0.5"
                >
                  {[
                    { id: false, label: "Off" },
                    { id: true, label: "On" },
                  ].map((opt) => {
                    const active = hidePersonalInfo === opt.id;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleHideInfoChange(opt.id)}
                        className={`rounded-lg px-3.5 py-1.5 text-[12.5px] font-bold transition-colors ${
                          active
                            ? "bg-[#12d6a0] text-white"
                            : "text-slate-600 hover:text-[#0f1728]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
                <div>
                  <h3 className="text-[14px] font-bold text-[#0f1728]">Font</h3>
                  <p className="mt-0.5 text-[12px] text-slate-400">
                    Stored on this device.
                  </p>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Interface font"
                  className="inline-flex flex-wrap items-center rounded-xl border border-slate-200/90 bg-white p-0.5"
                >
                  {[
                    { id: "plus-jakarta" as const, label: "Plus Jakarta Sans" },
                    { id: "inter" as const, label: "Inter" },
                    { id: "manrope" as const, label: "Manrope" },
                  ].map((opt) => {
                    const active = fontChoice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleFontChange(opt.id)}
                        className={`rounded-lg px-3 py-1.5 text-[12.5px] font-bold transition-colors ${
                          active
                            ? "bg-[#12d6a0] text-white"
                            : "text-slate-600 hover:text-[#0f1728]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : activeTab === "billing" ? (
            <div className="space-y-3.5 pt-1">
              {/* Subscription */}
              <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
                <h3 className="text-[14px] font-bold text-[#0f1728]">
                  Subscription
                </h3>
                <p className="mt-0.5 text-[12px] text-slate-400">
                  Your current plan and renewal date.
                </p>

                <div className="mt-4 space-y-2 text-[12.5px]">
                  <div className="flex items-center">
                    <span className="w-24 text-slate-400">Plan</span>
                    <span className="font-semibold text-[#0f1728]">Trial</span>
                  </div>
                  <div className="flex items-center">
                    <span className="w-24 text-slate-400">Status</span>
                    <span className="font-semibold text-[#0f1728]">Trial</span>
                  </div>
                  <div className="flex items-center">
                    <span className="w-24 text-slate-400">Days left</span>
                    <span className="font-semibold text-[#0f1728]">6</span>
                  </div>
                  <div className="flex items-center">
                    <span className="w-24 text-slate-400">Trial ends</span>
                    <span className="font-semibold text-[#0f1728]">
                      Jan 4, 2027
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <Link
                    href="/settings"
                    onClick={handleClose}
                    className="inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-5 text-[12.5px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(18,214,160,0.55)] transition-all hover:brightness-105"
                  >
                    Upgrade / Renew
                  </Link>
                </div>
              </div>

              {/* Billing history */}
              <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
                <h3 className="text-[14px] font-bold text-[#0f1728]">
                  Billing history
                </h3>
                <p className="mt-2 text-[12.5px] text-slate-400">
                  No payments yet
                </p>
              </div>
            </div>
          ) : activeTab === "security" ? (
            <div className="space-y-3.5 pt-1">
              {/* Password */}
              <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
                <h3 className="text-[14px] font-bold text-[#0f1728]">
                  Password
                </h3>
                <p className="mt-0.5 text-[12px] text-slate-400">
                  Change the password you use to sign in.
                </p>
                <p className="mt-3.5 text-[12.5px] text-[#0f1728]">
                  You signed in with Google. Set a password by email.
                </p>
                <div className="mt-3.5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isSendingReset}
                    onClick={handleSendResetLink}
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-5 text-[12.5px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(18,214,160,0.55)] transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSendingReset ? "Sending..." : "Email me a link"}
                  </button>
                  {resetStatus?.type === "error" && (
                    <span className="text-[12px] font-medium text-rose-500">
                      {resetStatus.message}
                    </span>
                  )}
                </div>
              </div>

              {/* Session timeout */}
              <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
                <h3 className="text-[14px] font-bold text-[#0f1728]">
                  Session timeout
                </h3>
                <p className="mt-0.5 text-[12px] leading-relaxed text-slate-400">
                  Choose when inactivity signs you out. Never turns off idle
                  sign-out only; signing out and session expiry still apply.
                </p>

                <label
                  htmlFor="security-idle-timeout"
                  className="mt-4 block text-[10.5px] font-bold uppercase tracking-wider text-slate-400"
                >
                  IDLE TIMEOUT
                </label>

                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <select
                    id="security-idle-timeout"
                    value={idleTimeout}
                    onChange={(e) => setIdleTimeout(e.target.value)}
                    className="h-10 min-w-[175px] rounded-xl border border-slate-200/90 bg-white px-3.5 text-[12.5px] font-medium text-[#0f1728] outline-none transition-colors focus:border-[#12d6a0]"
                  >
                    <option value="default">Default</option>
                    <option value="15m">15 minutes</option>
                    <option value="30m">30 minutes</option>
                    <option value="1h">1 hour</option>
                    <option value="4h">4 hours</option>
                    <option value="never">Never</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleSaveIdleTimeout}
                    className="inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-5 text-[12.5px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(18,214,160,0.55)] transition-all hover:brightness-105"
                  >
                    Save
                  </button>

                  <span className="text-[12px] text-slate-400">
                    {savedIdleTimeout === "default"
                      ? "Using default"
                      : `Saved (${
                          savedIdleTimeout === "15m"
                            ? "15 minutes"
                            : savedIdleTimeout === "30m"
                              ? "30 minutes"
                              : savedIdleTimeout === "1h"
                                ? "1 hour"
                                : savedIdleTimeout === "4h"
                                  ? "4 hours"
                                  : "Never"
                        })`}
                  </span>
                </div>
              </div>
            </div>
          ) : activeTab === "basic" ? (
            <div className="space-y-3.5 pt-1">
              {!editingProfile ? (
                <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)]">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e65c00] text-[19px] font-bold text-white shadow-xs"
                        style={
                          profilePhoto
                            ? {
                                backgroundImage: `url(${profilePhoto})`,
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                              }
                            : undefined
                        }
                      >
                        {!profilePhoto &&
                          (profileInfo?.name || "U").trim().charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-[14.5px] font-bold text-[#0f1728]">
                          {profileInfo?.name ?? "Loading..."}
                        </h3>
                        <p className="mt-0.5 text-[12.5px] text-slate-400">
                          {profileInfo?.email ?? "—"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileNameDraft(profileInfo?.name ?? "");
                        setProfileError(null);
                        setEditingProfile(true);
                      }}
                      className="cursor-pointer rounded-xl border border-slate-200/90 bg-white px-4 py-2 text-[12.5px] font-bold text-[#0f1728] shadow-xs transition-all hover:border-slate-300 hover:bg-slate-50"
                    >
                      Edit Profile
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSaveProfile}
                  className="rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]"
                >
                  <h3 className="text-[15px] font-bold text-[#0f1728]">
                    Edit profile
                  </h3>

                  <div className="mt-4 flex flex-col items-center">
                    <div
                      className="flex h-20 w-20 items-center justify-center rounded-full bg-[#e65c00] text-[32px] font-semibold text-white ring-2 ring-[#c4b5fd]"
                      style={
                        profilePhoto
                          ? {
                              backgroundImage: `url(${profilePhoto})`,
                              backgroundSize: "cover",
                              backgroundPosition: "center",
                            }
                          : undefined
                      }
                    >
                      {!profilePhoto &&
                        (profileNameDraft || profileInfo?.name || "U")
                          .trim()
                          .charAt(0)
                          .toUpperCase()}
                    </div>

                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="mt-3.5 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2 text-[12.5px] font-bold text-[#0f1728] shadow-xs transition-all hover:border-slate-300 hover:bg-slate-50"
                    >
                      <Camera className="h-3.5 w-3.5 text-slate-600" />
                      Upload Photo
                    </button>

                    <p className="mt-2 text-[11px] text-slate-400">
                      JPG, PNG, WebP or GIF · Max 5 MB
                    </p>
                  </div>

                  <div className="mt-5 max-w-[440px] space-y-4">
                    <div>
                      <label
                        htmlFor="edit-profile-name"
                        className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400"
                      >
                        FULL NAME
                      </label>
                      <input
                        id="edit-profile-name"
                        type="text"
                        value={profileNameDraft}
                        onChange={(e) => setProfileNameDraft(e.target.value)}
                        placeholder="Full name"
                        className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-[#0f1728] outline-none transition-colors focus:border-[#12d6a0]"
                        required
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="edit-profile-email"
                        className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400"
                      >
                        EMAIL
                      </label>
                      <input
                        id="edit-profile-email"
                        type="email"
                        value={profileInfo?.email ?? ""}
                        readOnly
                        disabled
                        className="mt-1.5 h-11 w-full cursor-not-allowed rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 text-[13px] font-medium text-slate-400 outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="edit-profile-phone"
                        className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400"
                      >
                        PHONE NUMBER
                      </label>
                      <input
                        id="edit-profile-phone"
                        type="tel"
                        value={profilePhoneDraft}
                        onChange={(e) => setProfilePhoneDraft(e.target.value)}
                        placeholder="+252 XXXXXX"
                        className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-[#0f1728] placeholder:text-slate-400 outline-none transition-colors focus:border-[#12d6a0]"
                      />
                    </div>

                    {profileError && (
                      <p className="text-[12px] font-medium text-rose-500">
                        {profileError}
                      </p>
                    )}

                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="submit"
                        disabled={isSavingProfile}
                        className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-5 text-[13px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(18,214,160,0.55)] transition-all hover:brightness-105 disabled:opacity-60"
                      >
                        {isSavingProfile ? "Saving..." : "Save Changes"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileError(null);
                          setEditingProfile(false);
                        }}
                        className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-200/90 bg-white px-5 text-[13px] font-bold text-[#0f1728] transition-all hover:border-slate-300 hover:bg-slate-50"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="flex h-full flex-col justify-center py-10">
              <h3 className="text-[16px] font-extrabold text-[#0f1728]">
                Affiliate Program
              </h3>
              <p className="mt-1.5 text-[13px] text-slate-400">
                Manage these preferences from the main Workspace Settings page.
              </p>
              <div className="mt-4">
                <Link
                  href="/settings"
                  className="inline-flex min-h-10 items-center rounded-xl bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-4 text-xs font-bold text-white shadow-sm hover:brightness-105"
                >
                  Open Workspace Settings →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
