"use client";

import { useRef, useState, useTransition } from "react";
import { sendCurrentUserPasswordResetLinkAction } from "@/actions/auth";

interface AccountSettingsClientProps {
  name: string;
  email: string;
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  danger = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 ${
        checked
          ? danger
            ? "bg-rose-500"
            : "bg-gradient-to-r from-[#12d6a0] to-[#34d399]"
          : "bg-slate-200"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export function AccountSettingsClient({
  name,
  email,
}: AccountSettingsClientProps) {
  const [picture, setPicture] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem("pw_profile_photo");
    } catch {
      return null;
    }
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [showChangeEmail, setShowChangeEmail] = useState(false);
  const [emailInput, setEmailInput] = useState(email);
  const [emailNote, setEmailNote] = useState<string | null>(null);

  const [passwordToggle, setPasswordToggle] = useState(false);
  const [passwordNote, setPasswordNote] = useState<string | null>(null);
  const [, startPasswordTransition] = useTransition();

  const [twoStep, setTwoStep] = useState(false);
  const [supportAccess, setSupportAccess] = useState(false);
  const [logOutDevices, setLogOutDevices] = useState(false);
  const [deleteAccount, setDeleteAccount] = useState(false);

  const initial = (name || email || "U").trim().charAt(0).toUpperCase();

  const handleUploadPicture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 5 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPicture(reader.result);
        try {
          window.localStorage.setItem("pw_profile_photo", reader.result);
        } catch {
          // ignore
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeletePicture = () => {
    setPicture(null);
    try {
      window.localStorage.removeItem("pw_profile_photo");
    } catch {
      // ignore
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handlePasswordToggle = (next: boolean) => {
    setPasswordToggle(next);
    setPasswordNote(null);
    if (next) {
      startPasswordTransition(async () => {
        const res = await sendCurrentUserPasswordResetLinkAction();
        if (res.ok) {
          setPasswordNote("Password reset link sent to your email.");
        } else {
          setPasswordNote(res.message);
        }
      });
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_10px_34px_-14px_rgba(15,23,42,0.1)]">
        {/* Header */}
        <div className="border-b border-slate-100 px-6 py-4">
          <h1 className="text-[15.5px] font-bold text-[#0f1728]">Account</h1>
        </div>

        {/* Profile Picture */}
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-6 py-5">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#12d6a0] to-[#34d399] text-xl font-bold text-white shadow-sm ring-2 ring-[#12d6a0]/20"
            style={
              picture
                ? {
                    backgroundImage: `url(${picture})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }
                : undefined
            }
          >
            {!picture && initial}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleUploadPicture}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-xl border border-slate-200/90 bg-white px-4 py-2 text-[12.5px] font-semibold text-[#0f1728] shadow-xs transition-all hover:border-[#12d6a0]/60 hover:bg-slate-50"
            >
              Upload new Picture
            </button>
            <button
              type="button"
              onClick={handleDeletePicture}
              className="cursor-pointer rounded-xl bg-slate-100 px-4 py-2 text-[12.5px] font-semibold text-slate-600 transition-colors hover:bg-slate-200/80"
            >
              Delete
            </button>
          </div>
        </div>

        {/* Account Security - Top */}
        <div className="space-y-5 border-b border-slate-100 px-6 py-5">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            ACCOUNT SECURITY
          </p>

          {/* Email */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-[13.5px] font-semibold text-[#0f1728]">
                  Email
                </h2>
                <p className="mt-0.5 text-[12.5px] text-slate-400">{email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmailNote(null);
                  setShowChangeEmail((prev) => !prev);
                }}
                className="cursor-pointer rounded-xl border border-slate-200/90 bg-white px-4 py-2 text-[12.5px] font-semibold text-[#0f1728] shadow-xs transition-all hover:border-[#12d6a0]/60 hover:bg-slate-50"
              >
                Change email
              </button>
            </div>

            {showChangeEmail && (
              <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="h-9 min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] text-[#0f1728] outline-none focus:border-[#12d6a0]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setEmailNote(
                      "Email verification request noted. Contact support to finalize primary email changes."
                    )
                  }
                  className="cursor-pointer rounded-lg bg-gradient-to-r from-[#12d6a0] to-[#34d399] px-4 py-2 text-[12px] font-bold text-white shadow-xs hover:brightness-105"
                >
                  Save
                </button>
                {emailNote && (
                  <p className="w-full text-[12px] font-medium text-[#12d6a0]">
                    {emailNote}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Password */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[13.5px] font-semibold text-[#0f1728]">
                Password
              </h2>
              <p className="mt-0.5 text-[12.5px] text-slate-400">
                {passwordNote ??
                  "Your password cannot be set at this time. Please try again later."}
              </p>
            </div>
            <ToggleSwitch
              checked={passwordToggle}
              onChange={handlePasswordToggle}
              label="Toggle password reset"
            />
          </div>

          {/* 2-step verification */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[13.5px] font-semibold text-[#0f1728]">
                2-step verification
              </h2>
              <p className="mt-0.5 text-[12.5px] text-slate-400">
                Add an additional layer of security to your account during login.
              </p>
            </div>
            <ToggleSwitch
              checked={twoStep}
              onChange={setTwoStep}
              label="Toggle 2-step verification"
            />
          </div>
        </div>

        {/* Account Security - Bottom */}
        <div className="space-y-5 px-6 py-5">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            ACCOUNT SECURITY
          </p>

          {/* Support access */}
          <div className="flex items-center justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="text-[13.5px] font-semibold text-[#0f1728]">
                Support access
              </h2>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-400">
                Support temporary access to your account so we can troubleshoot
                problems or recover content on your behalf. You can revoke
                access at any time.
              </p>
            </div>
            <ToggleSwitch
              checked={supportAccess}
              onChange={setSupportAccess}
              label="Toggle support access"
            />
          </div>

          {/* Log out of all devices */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[13.5px] font-semibold text-[#0f1728]">
                Log out of all devices
              </h2>
              <p className="mt-0.5 text-[12.5px] text-slate-400">
                Log out of all other active sessions on other devices besides
                this one.
              </p>
            </div>
            <ToggleSwitch
              checked={logOutDevices}
              onChange={setLogOutDevices}
              label="Toggle log out of all devices"
            />
          </div>

          {/* Delete my account */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[13.5px] font-semibold text-rose-500">
                Delete my account
              </h2>
              <p className="mt-0.5 text-[12.5px] text-slate-400">
                Permanently delete the account and remove access from all
                workspaces.
              </p>
            </div>
            <ToggleSwitch
              checked={deleteAccount}
              onChange={setDeleteAccount}
              label="Toggle delete my account"
              danger
            />
          </div>
        </div>
      </div>
    </div>
  );
}
