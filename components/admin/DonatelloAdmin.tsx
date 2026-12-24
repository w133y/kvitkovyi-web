"use client";

import { useState, useTransition } from "react";
import { setDonatelloAccount } from "@/lib/actions/donatello";

// Which Donatello page donors pay on, and the key the site checks payments with.
export default function DonatelloAdmin({ initialPage }: { initialPage: string }) {
  const [saved, setSaved] = useState(initialPage);
  const [page, setPage] = useState(initialPage);
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function save() {
    setError(null);
    setDone(false);
    startTransition(async () => {
      try {
        const result = await setDonatelloAccount(page, key);
        if ("error" in result) return setError(result.error);
        setSaved(`https://donatello.to/${result.page}`);
        setPage(`https://donatello.to/${result.page}`);
        setKey("");
        setDone(true);
      } catch (err) {
        console.error("donatello account change failed", err);
        setError("Не вдалося зберегти — спробуйте ще раз");
      }
    });
  }

  return (
    <div className="admin-gallery-settings">
      <p className="admin-privileges-summary">
        Зараз донати йдуть на{" "}
        <a href={saved} target="_blank" rel="noreferrer">
          {saved.replace("https://", "")}
        </a>
        . Щоб змінити, вкажіть сторінку й API-ключ того самого акаунта: сайт перевірить, що вони збігаються. Краще
        робити це, коли ніхто саме не оплачує.
      </p>
      <label className="admin-field">
        Сторінка
        <input type="text" value={page} onChange={(e) => setPage(e.target.value)} placeholder="https://donatello.to/Ameo" />
      </label>
      <label className="admin-field">
        API-ключ
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          autoComplete="new-password"
          placeholder="З налаштувань акаунта на Donatello"
        />
      </label>
      {error && <p className="profile-bio-error">{error}</p>}
      {done && <p className="admin-luckperms-success">Ключ підійшов. Донати тепер йдуть на цю сторінку.</p>}
      <div className="admin-form-actions">
        <button type="button" onClick={save} disabled={pending || !page.trim() || !key.trim()}>
          {pending ? "Перевіряємо ключ..." : "Перевірити й зберегти"}
        </button>
      </div>
    </div>
  );
}
