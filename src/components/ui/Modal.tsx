"use client";

import { useEffect, useRef } from "react";
import { lockScroll } from "@/lib/scroll";

type Props = {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  className?: string;
};

/**
 * Thin wrapper over the native <dialog> element: showModal() gives us focus trapping,
 * Escape-to-close and a top-layer backdrop for free. Clicking the backdrop also closes.
 * Page scrolling (Lenis or native) is paused while it is open.
 */
export function Modal({ open, onClose, label, children, className = "" }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      lockScroll(true);
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  useEffect(() => () => lockScroll(false), []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={() => {
        lockScroll(false);
        onClose();
      }}
      // the dialog element itself is only "hit" when clicking outside the inner panel
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto max-h-[94dvh] w-[min(1120px,94vw)] overflow-hidden rounded-3xl border border-line bg-raised p-0 text-fg shadow-2xl backdrop:bg-black/80 backdrop:backdrop-blur-sm open:animate-[dialog-in_.35s_cubic-bezier(.2,.8,.2,1)] ${className}`}
    >
      {open && (
        <div data-lenis-prevent className="max-h-[94dvh] overflow-y-auto overscroll-contain">
          {children}
        </div>
      )}
    </dialog>
  );
}
