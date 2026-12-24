import type { Metadata } from "next";
import WikiFlower from "@/components/wiki/WikiFlower";

export const metadata: Metadata = { title: "Вікі - Квітковий" };

export default function WikiIndexPage() {
  return (
    <div className="wiki-home">
      <h1>ВІКІ</h1>
      <WikiFlower />
    </div>
  );
}
