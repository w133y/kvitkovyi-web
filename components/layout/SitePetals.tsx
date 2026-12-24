"use client";

import type { CSSProperties } from "react";
import { usePathname } from "next/navigation";

// Petals drifting down behind the whole site. Not over tools people work in.
export default function SitePetals() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/map")) return null;

  return (
    <div className="site-petals" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <i key={i} style={{ "--i": i, left: `${(i * 37 + 5) % 100}%` } as CSSProperties} />
      ))}
    </div>
  );
}
