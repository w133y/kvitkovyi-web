"use client";

import { useRef, useState, useTransition } from "react";
import { getHeroUploadTarget, resetHeroImage, setHeroImage } from "@/lib/actions/site-pages";
import { DEFAULT_HERO_IMAGE } from "@/lib/site-pages";

// The big picture behind the logo on the home page (also /join). An
// address that matches no route keeps the built-in one (global-not-found.tsx).
export default function HeroImageAdmin({ initialUrl }: { initialUrl: string }) {
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  function run(change: () => Promise<{ ok: true; url: string } | { error: string }>) {
    setError(null);
    setDone(false);
    startTransition(async () => {
      try {
        const result = await change();
        if ("error" in result) return setError(result.error);
        setUrl(result.url);
        setDone(true);
      } catch (err) {
        console.error("hero image change failed", err);
        setError("Не вдалося змінити фото — спробуйте ще раз");
      }
    });
  }

  function upload(file: File) {
    run(async () => {
      if (file.size > 10 * 1024 * 1024) return { error: "Фото завелике — до 10 МБ" };
      const target = await getHeroUploadTarget(file.type);
      if ("error" in target) return target;
      const res = await fetch(target.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!res.ok) return { error: "Не вдалося завантажити фото" };
      return setHeroImage(target.key);
    });
  }

  return (
    <div className="admin-gallery-settings">
      <p className="admin-privileges-summary">
        Велике фото за логотипом на головній і на сторінці «Приєднатися». Найкраще горизонтальне, від 1920×1080, до 10
        МБ. На телефоні видно середину.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="Поточне фото на головній" className="admin-hero-preview" />
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload(file);
        }}
      />
      {error && <p className="profile-bio-error">{error}</p>}
      {done && <p className="admin-luckperms-success">Збережено.</p>}
      <div className="admin-form-actions">
        <button type="button" onClick={() => input.current?.click()} disabled={pending}>
          {pending ? "Зберігаємо..." : "Вибрати нове фото"}
        </button>
        {url !== DEFAULT_HERO_IMAGE && (
          <button
            type="button"
            disabled={pending}
            onClick={() => confirm("Повернути стандартне фото? Поточне буде видалено.") && run(resetHeroImage)}
          >
            Повернути стандартне
          </button>
        )}
      </div>
    </div>
  );
}
