// Thin client for Donatello's donation-history API — used to verify Флорист/
// Меценат payments by polling for a donation whose message contains the
// buyer's order code (see lib/donate-orders.ts). Donatello has no
// webhook, so this is the only way to confirm a donation went through.

import { logError } from "@/lib/admin-log";
import { prisma } from "@/lib/prisma";

export type DonatelloDonate = {
  pubId: string;
  clientName: string;
  message: string | null;
  amount: string; // whole hryvnias as a string, e.g. "99"
  currency: string; // e.g. "UAH"
  isPublished: boolean;
  createdAt: string;
};

export const DONATELLO_PAGE_RE = /^[\w.-]{1,60}$/;

// The account set in /admin, or the original one from .env. Page and key
// always come from the same place: payments on one page can't be seen with
// another page's key.
async function getAccount(): Promise<{ page: string; key: string | undefined }> {
  const row = await prisma.siteSettings.findUnique({
    where: { id: "default" },
    select: { donatelloPage: true, donatelloKey: true },
  });
  if (row?.donatelloPage && row.donatelloKey) return { page: row.donatelloPage, key: row.donatelloKey };
  return { page: "w1z4r_d", key: process.env.DONATELLO_API_KEY };
}

// The public page donors are sent to.
export async function getDonatelloPageUrl(): Promise<string> {
  return `https://donatello.to/${(await getAccount()).page}`;
}

// Asks Donatello whose key this is. Returns what's wrong, or null if it's the
// key of `page` and can read donations.
export async function checkDonatelloKey(page: string, key: string): Promise<string | null> {
  const get = (path: string) =>
    fetch(`https://donatello.to/api/v1/${path}`, {
      headers: { "X-Token": key },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  try {
    const [me, donates] = await Promise.all([get("me"), get("donates?page=0&size=1")]);
    if (me.status === 401 || me.status === 403) return "Donatello не прийняв цей ключ. Перевірте, чи скопіювали його повністю";
    if (!me.ok || !donates.ok) return `Donatello відповів помилкою (${me.status}/${donates.status}). Спробуйте пізніше`;
    const owner = (await me.json()) as { page?: string; nickname?: string };
    // `page` may be a full address or just its last part.
    const names = [owner.page, owner.nickname].map((n) => String(n ?? "").split("/").pop()!.toLowerCase());
    if (names.includes(page.toLowerCase())) return null;
    return `Цей ключ від іншої сторінки: ${owner.page || owner.nickname || "невідомо якої"}`;
  } catch (err) {
    await logError("donatello: key check failed", err);
    return "Donatello не відповідає. Спробуйте пізніше";
  }
}

export async function fetchRecentDonates(size = 30): Promise<DonatelloDonate[]> {
  const { key } = await getAccount();
  if (!key) {
    throw new Error("Donatello API не налаштовано (/admin → Сезон і сервер → Донати)");
  }

  const res = await fetch(`https://donatello.to/api/v1/donates?page=0&size=${size}`, {
    headers: { "X-Token": key },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    await logError("donatello: fetchRecentDonates failed", res.status, body);
    throw new Error(`Не вдалося отримати список донатів (${res.status})`);
  }

  const data = (await res.json()) as { content?: DonatelloDonate[] };
  return data.content ?? [];
}
