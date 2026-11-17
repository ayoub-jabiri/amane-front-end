"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface MapFullscreenButtonProps {
  active: boolean;
  onToggle: () => void;
  labels: { enter: string; exit: string };
  className?: string;
}

/** Full-screen toggle styled to match the map's enlarged zoom/compass bar (white, 2px translucent border, 48px). */
export function MapFullscreenButton({
  active,
  onToggle,
  labels,
  className,
}: MapFullscreenButtonProps) {
  const label = active ? labels.exit : labels.enter;
  const Icon = active ? Minimize2 : Maximize2;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-12 place-items-center rounded border-2 border-black/20 bg-white bg-clip-padding text-navy hover:bg-surface",
        className,
      )}
    >
      <Icon aria-hidden="true" size={18} strokeWidth={2.25} />
    </button>
  );
}
