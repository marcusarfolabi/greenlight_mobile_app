"use client";

import { useRef } from "react";

export function ArenaRail({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  const railRef = useRef<HTMLDivElement>(null);

  return (
    <div className="arena-rail">
      <div className="arena-rail__track" ref={railRef} role="list" aria-label={label}>
        {children}
      </div>
    </div>
  );
}
