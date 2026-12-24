"use client";

import { useEffect, useRef } from "react";
import { initSection } from "./init";
import "./sections.css";

export default function WikiSection({ slug, html }: { slug: string; html: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => initSection(ref.current, slug), [slug]);

  return <div ref={ref} className="wiki-section" dangerouslySetInnerHTML={{ __html: html }} />;
}
