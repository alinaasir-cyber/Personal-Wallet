"use client";

import { useEffect } from "react";

/**
 * Synchronizes native :user-invalid CSS state with aria-invalid and announces
 * post-interaction field errors via a single polite aria-live region.
 */
export function FormA11yHelper() {
  useEffect(() => {
    const announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.className = "visually-hidden";
    document.body.append(announcer);

    let timer: ReturnType<typeof setTimeout> | undefined;
    const flagged = new WeakSet<Element>();

    const linkError = (el: HTMLElement, shown: boolean) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const syncAria = (target: EventTarget | null, announce = false) => {
      if (!(target instanceof HTMLElement)) return;
      if (!target.matches("input, select, textarea")) return;

      let invalid = false;
      try {
        invalid = target.matches(":user-invalid");
      } catch {
        invalid = target.classList.contains("user-invalid-fallback");
      }

      if (invalid) {
        target.setAttribute("aria-invalid", "true");
        linkError(target, true);
        flagged.add(target);
        if (announce && target.dataset.error) {
          const errEl = document.getElementById(target.dataset.error);
          if (errEl?.textContent) {
            clearTimeout(timer);
            announcer.textContent = "";
            timer = setTimeout(() => {
              announcer.textContent = errEl.textContent?.trim() ?? "";
            }, 350);
          }
        }
      } else if (flagged.has(target) || target.getAttribute("aria-invalid") !== "true") {
        target.setAttribute("aria-invalid", "false");
        linkError(target, false);
        flagged.delete(target);
      }
    };

    document.querySelectorAll("input, select, textarea").forEach((el) => {
      if (!el.hasAttribute("aria-invalid")) {
        el.setAttribute("aria-invalid", "false");
      }
    });

    const onBlur = (e: FocusEvent) => syncAria(e.target, true);
    const onInput = (e: Event) => {
      if (e.target instanceof HTMLElement && e.target.hasAttribute("aria-invalid")) {
        syncAria(e.target, false);
      }
    };
    const onChange = (e: Event) => syncAria(e.target, true);
    const onInvalid = (e: Event) => syncAria(e.target, false);

    document.addEventListener("blur", onBlur, true);
    document.addEventListener("input", onInput);
    document.addEventListener("change", onChange, true);
    document.addEventListener("invalid", onInvalid, true);

    return () => {
      clearTimeout(timer);
      announcer.remove();
      document.removeEventListener("blur", onBlur, true);
      document.removeEventListener("input", onInput);
      document.removeEventListener("change", onChange, true);
      document.removeEventListener("invalid", onInvalid, true);
    };
  }, []);

  return null;
}
