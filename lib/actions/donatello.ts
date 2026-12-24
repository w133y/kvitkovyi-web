"use server";

import { revalidatePath } from "next/cache";
import { requireAdminTab } from "@/lib/admin-scopes";
import { logDonatelloAccountChanged } from "@/lib/donate-order-log";
import { checkDonatelloKey, DONATELLO_PAGE_RE } from "@/lib/donatello";
import { prisma } from "@/lib/prisma";

// Saves the page and its key together, only once Donatello itself says they
// belong to each other. The key is never sent back to the browser.
export async function setDonatelloAccount(
  rawPage: string,
  rawKey: string
): Promise<{ ok: true; page: string } | { error: string }> {
  const session = await requireAdminTab("season");
  const page = rawPage.trim().replace(/^(https?:\/\/)?(www\.)?donatello\.to\//i, "").replace(/\/+$/, "");
  const key = rawKey.trim();
  if (!DONATELLO_PAGE_RE.test(page)) return { error: "Вкажіть сторінку на кшталт donatello.to/Ameo" };
  if (!/^[\x21-\x7e]{8,200}$/.test(key)) return { error: "Це не схоже на API-ключ" };

  const problem = await checkDonatelloKey(page, key);
  if (problem) return { error: problem };

  const data = { donatelloPage: page, donatelloKey: key };
  await prisma.siteSettings.upsert({ where: { id: "default" }, update: data, create: { id: "default", ...data } });
  await logDonatelloAccountChanged(page, session.user?.name ?? "адмін");
  revalidatePath("/admin");
  return { ok: true, page };
}
