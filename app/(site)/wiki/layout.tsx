import type { CSSProperties } from "react";
import { assertPageAvailable } from "@/lib/page-access";
import "@/components/wiki/petal.css";

// Switchable from /admin ("Вкладки сайту") — 404 for regular visitors when off.
// The azalea backdrop lives here so it keeps moving between wiki pages.
export default async function Layout({ children }: { children: React.ReactNode }) {
  await assertPageAvailable("wiki");
  return (
    <>
      <div className="wf-bg" aria-hidden="true">
        <i className="wf-back" />
        <i className="wf-front" />
        {Array.from({ length: 12 }, (_, i) => (
          <u key={i} style={{ "--i": i, left: `${(i * 53 + 9) % 100}%`, top: `${(i * 31 + 12) % 90}%` } as CSSProperties} />
        ))}
      </div>
      {children}
    </>
  );
}
