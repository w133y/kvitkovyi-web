"use client";

import { useEffect, useRef } from "react";
import { GUIDE_HTML } from "./markup";
import { initGuide } from "./init";
import "./guide.css";

export default function Guide() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initGuide(ref.current);
    // The lists above a #section have only just got their height.
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, []);

  return <div ref={ref} className="guide" dangerouslySetInnerHTML={{ __html: GUIDE_HTML }} />;
}
