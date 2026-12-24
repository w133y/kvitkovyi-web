"use server";

import { revalidatePath, updateTag } from "next/cache";
import sharp from "sharp";
import { auth } from "@/lib/auth";
import { requireAdminTab } from "@/lib/admin-scopes";
import { prisma } from "@/lib/prisma";
import { getDisabledPages, SITE_SETTINGS_TAG } from "@/lib/page-access";
import { logError } from "@/lib/admin-log";
import { createHeroUploadTarget, deleteGalleryPhoto, getInternalUrl, uploadR2Object, type UploadTarget } from "@/lib/r2";
import { DEFAULT_HERO_IMAGE, SERVER_ADDRESS_RE, SERVER_VERSION_RE, isSitePageKey, type SitePageKey } from "@/lib/site-pages";

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Доступ заборонено");
  }
}

export async function listDisabledPages(): Promise<SitePageKey[]> {
  await requireAdmin();
  return getDisabledPages();
}

// Switches a site section on/off for regular visitors (see lib/page-access.ts).
export async function setSitePageEnabled(key: string, enabled: boolean): Promise<SitePageKey[]> {
  await requireAdminTab("season");
  if (!isSitePageKey(key)) throw new Error("Невідома вкладка");

  // Straight from the DB, not getDisabledPages()'s cache: a read-modify-write
  // must never build on a stale copy.
  const row = await prisma.siteSettings.findUnique({ where: { id: "default" }, select: { disabledPages: true } });
  const current = (row?.disabledPages ?? []) as SitePageKey[];
  const next = enabled ? current.filter((k) => k !== key) : [...new Set([...current, key])];
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: { disabledPages: next },
    create: { id: "default", disabledPages: next },
  });
  updateTag(SITE_SETTINGS_TAG);
  // Nav links and the /shop cards change on every page.
  revalidatePath("/", "layout");
  return next;
}

export async function setServerInfo(
  rawIp: string,
  rawVersion: string
): Promise<{ ok: true; serverIp: string; serverVersion: string } | { error: string }> {
  await requireAdminTab("season");
  const serverIp = rawIp.trim().toLowerCase();
  if (!SERVER_ADDRESS_RE.test(serverIp)) {
    return { error: "Вкажіть адресу на кшталт mc.example.com або 1.2.3.4:25565" };
  }
  const serverVersion = rawVersion.trim().replace(/\s+/g, " ");
  if (!SERVER_VERSION_RE.test(serverVersion)) {
    return { error: "Версія — на кшталт 26.3 або 1.21+" };
  }
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: { serverIp, serverVersion },
    create: { id: "default", serverIp, serverVersion },
  });
  updateTag(SITE_SETTINGS_TAG);
  revalidatePath("/join");
  revalidatePath("/admin");
  return { ok: true, serverIp, serverVersion };
}

// --- Home page picture ---

export async function getHeroUploadTarget(contentType: string): Promise<({ ok: true } & UploadTarget) | { error: string }> {
  await requireAdminTab("season");
  if (!contentType.startsWith("image/")) return { error: "Файл має бути зображенням" };
  try {
    return { ok: true, ...(await createHeroUploadTarget(contentType)) };
  } catch (err) {
    await logError("getHeroUploadTarget: failed", err);
    return { error: "Не вдалося підготувати завантаження" };
  }
}

// Swaps the stored key and removes the picture it replaces.
async function saveHeroImage(heroImageKey: string | null) {
  const old = await prisma.siteSettings.findUnique({ where: { id: "default" }, select: { heroImageKey: true } });
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: { heroImageKey },
    create: { id: "default", heroImageKey },
  });
  updateTag(SITE_SETTINGS_TAG);
  // The header is on every page.
  revalidatePath("/", "layout");
  if (old?.heroImageKey) await deleteGalleryPhoto(old.heroImageKey);
}

// The browser has already put the original at `key` (getHeroUploadTarget).
// Every visitor loads this picture first, so only a compressed copy is kept.
export async function setHeroImage(key: string): Promise<{ ok: true; url: string } | { error: string }> {
  await requireAdminTab("season");
  if (!/^hero\/\d+-[0-9a-f]{16}$/.test(key)) return { error: "Невірне джерело фото" };
  try {
    const res = await fetch(getInternalUrl(key), { cache: "no-store" });
    if (!res.ok) throw new Error(`reading the upload: HTTP ${res.status}`);
    const data = await sharp(Buffer.from(await res.arrayBuffer()))
      .rotate()
      .resize({ width: 2560, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    const url = await uploadR2Object(`${key}.webp`, data, "image/webp");
    await saveHeroImage(`${key}.webp`);
    return { ok: true, url };
  } catch (err) {
    await logError("setHeroImage: failed", key, err);
    return { error: "Не вдалося обробити фото. Спробуйте JPG, PNG або WebP" };
  } finally {
    await deleteGalleryPhoto(key);
  }
}

export async function resetHeroImage(): Promise<{ ok: true; url: string }> {
  await requireAdminTab("season");
  await saveHeroImage(null);
  return { ok: true, url: DEFAULT_HERO_IMAGE };
}
