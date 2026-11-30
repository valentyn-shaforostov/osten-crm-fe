import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

function isBackdropEvent(event) {
  if (event.target !== event.currentTarget) return false;
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right ||
    event.clientY < rect.top || event.clientY > rect.bottom;
}

export function DialogSurface({ children, className, onDismiss, ...props }) {
  const ref = useRef(null);
  const startedOutside = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    if (dialog.showModal) dialog.showModal();
    else {
      // DOM-based test environments may lack the native dialog methods.
      dialog.setAttribute("open", "");
      dialog.querySelector("button:not(:disabled), [href]")?.focus();
    }
    const viewport = window.visualViewport;
    let previousHeight = viewport?.height;
    function syncViewport() {
      if (!viewport) return;
      dialog.style.setProperty("--dialog-height", `${viewport.height}px`);
      dialog.style.setProperty("--dialog-top", `${viewport.offsetTop}px`);
      const active = document.activeElement;
      if (viewport.height < previousHeight && dialog.contains(active)) {
        active.scrollIntoView({ block: "nearest" });
      }
      previousHeight = viewport.height;
    }
    syncViewport();
    viewport?.addEventListener("resize", syncViewport);
    viewport?.addEventListener("scroll", syncViewport);
    return () => {
      viewport?.removeEventListener("resize", syncViewport);
      viewport?.removeEventListener("scroll", syncViewport);
      if (dialog.open) dialog.close?.();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <dialog
      {...props}
      ref={ref}
      aria-modal="true"
      className={cn("dialog-surface max-w-[calc(100%_-_2rem)] border border-outline bg-surface text-ink shadow-2xl", className)}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss?.();
      }}
      onKeyDown={(event) => {
        if (!ref.current.showModal && event.key === "Escape") onDismiss?.();
        if (event.key !== "Tab") return;
        const controls = [...ref.current.querySelectorAll(
          'button:not(:disabled), a[href], input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
        )].filter((element) => element.tabIndex >= 0 && (!ref.current.showModal || element.getClientRects().length));
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && event.target === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && event.target === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onPointerDown={(event) => { startedOutside.current = isBackdropEvent(event); }}
      onClick={(event) => {
        if (startedOutside.current && isBackdropEvent(event)) onDismiss?.();
        startedOutside.current = false;
      }}
    >
      {children}
    </dialog>,
    document.body,
  );
}
