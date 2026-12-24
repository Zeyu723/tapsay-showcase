"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientIp } from "@/lib/client-ip";
import { adminDb } from "@/lib/db/admin";
import { sessionDb } from "@/lib/db/session";
import { requireMerchant, requireUser } from "@/lib/dashboard/access";
import { RESET_COOKIE, RESET_PATH } from "@/lib/dashboard/reset";
import { merchantCacheTag, tokenCacheTag } from "@/lib/merchants";
import { BUSINESS_TYPES } from "@/lib/merchants/business";
import { optionsSchema, photosSchema } from "@/lib/merchants/schema";
import { hashForLimit, takeToken } from "@/lib/rate-limit";

export type ActionState = { ok?: boolean; error?: string; message?: string };

const EDITORS = ["owner", "editor"] as const;

// ------------------------------------------------------------------ auth

export async function signIn(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "请输入邮箱和密码" };
  const ip = hashForLimit(clientIp(await headers()));
  if (!(await takeToken(`login-ip:${ip}`, 20, 900)) || !(await takeToken(`login-email:${hashForLimit(email)}`, 8, 900))) {
    return { error: "尝试次数太多，请 15 分钟后再试" };
  }
  const db = await sessionDb();
  if (!db) return { error: "后台还没有连接数据库" };
  const { error } = await db.auth.signInWithPassword({ email, password });
  // Same message for unknown email and wrong password.
  if (error) return { error: "邮箱或密码不正确" };
  redirect("/dashboard");
}

export async function signOut() {
  const db = await sessionDb();
  await db?.auth.signOut();
  redirect("/login");
}

export async function changePassword(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, email, userId } = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 10) return { error: "新密码至少 10 位" };
  if (next === current) return { error: "新密码不能和旧密码相同" };
  if (next !== String(form.get("confirm") ?? "")) return { error: "两次输入的新密码不一致" };
  if (!(await takeToken(`password:${userId}`, 8, 900))) return { error: "尝试次数太多，请 15 分钟后再试" };

  const check = await db.auth.signInWithPassword({ email, password: current });
  if (check.error) return { error: "旧密码不正确" };
  const { error } = await db.auth.updateUser({ password: next, data: { password_changed: true } });
  if (error) return { error: "修改失败，请换一个更复杂的密码再试" };
  return { ok: true, message: "密码已修改" };
}

/** Same answer whether or not the email has an account, so nobody can probe for merchants. */
export async function requestPasswordReset(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!z.email().safeParse(email).success) return { error: "请输入正确的邮箱" };
  const h = await headers();
  const ip = hashForLimit(clientIp(h));
  if (!(await takeToken(`reset-ip:${ip}`, 5, 3600)) || !(await takeToken(`reset-email:${hashForLimit(email)}`, 3, 3600))) {
    return { error: "申请太频繁，请一小时后再试" };
  }
  const db = await sessionDb();
  if (!db) return { error: "后台还没有连接数据库" };
  const host = h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  // Supabase only accepts this if it is in the project's Redirect URLs list.
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: `${proto}://${host}/auth/confirm?next=${encodeURIComponent(RESET_PATH)}`,
  });
  if (error) console.warn("[reset] request failed", { status: error.status });
  // Supabase limits how many emails the project can send; say so instead of promising an email.
  if (error?.status === 429) return { error: "邮件发送太频繁，请过一会儿再试" };
  return { ok: true, message: "如果这个邮箱开通过后台，几分钟内会收到一封重设密码的邮件。没收到的话，看看垃圾邮件。" };
}

/** Choose a new password after opening a reset link (no old password needed). */
export async function setNewPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, userId } = await requireUser();
  const store = await cookies();
  if (store.get(RESET_COOKIE)?.value !== "1") return { error: "重设链接已过期，请重新申请" };
  const next = String(form.get("next") ?? "");
  if (next.length < 10) return { error: "新密码至少 10 位" };
  if (next !== String(form.get("confirm") ?? "")) return { error: "两次输入的新密码不一致" };
  if (!(await takeToken(`password:${userId}`, 8, 900))) return { error: "尝试次数太多，请 15 分钟后再试" };
  const { error } = await db.auth.updateUser({ password: next, data: { password_changed: true } });
  if (error) return { error: "修改失败，请换一个更复杂的密码再试" };
  store.delete(RESET_COOKIE);
  redirect("/dashboard");
}

// ------------------------------------------------------------------ profile

const text = (max: number) => z.string().trim().max(max);

const profileSchema = z.object({
  business_type: z.enum(BUSINESS_TYPES),
  name_zh: text(80).min(1, "中文店名必填"),
  name_en: text(80).min(1, "英文店名必填"),
  cuisine_zh: text(80),
  cuisine_en: text(80),
  tagline_zh: text(160),
  tagline_en: text(160),
  address: text(200),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "颜色格式应为 #RRGGBB"),
  google_cid: z.union([z.literal(""), z.string().regex(/^[0-9]{1,25}$/, "Google CID 只能是数字")]),
  google_place_id: z.union([z.literal(""), z.string().regex(/^[A-Za-z0-9_-]{10,200}$/, "Place ID 格式不对")]),
  hashtags_zh: text(200),
  hashtags_en: text(200),
  status: z.enum(["active", "paused"]),
});

export async function saveProfile(slug: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { db, row } = await requireMerchant(slug, [...EDITORS]);
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "内容有误" };
  const v = parsed.data;
  const { error } = await db
    .from("merchants")
    .update({ ...v, google_cid: v.google_cid || null, google_place_id: v.google_place_id || null })
    .eq("id", row.id);
  if (error) return { error: "保存失败，请重试" };
  updateTag(merchantCacheTag(row.id));
  return { ok: true, message: "已保存，顾客页面已更新" };
}

// ------------------------------------------------------------------ options

export async function saveMenu(slug: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { db, row } = await requireMerchant(slug, [...EDITORS]);
  let dishes: unknown, highlights: unknown;
  try {
    dishes = JSON.parse(String(form.get("dishes") ?? "[]"));
    highlights = JSON.parse(String(form.get("highlights") ?? "[]"));
  } catch {
    return { error: "内容格式有误" };
  }
  const d = optionsSchema.safeParse(dishes);
  const h = optionsSchema.safeParse(highlights);
  if (!d.success || !h.success) return { error: "每一项都要填中文和英文名称（最多 30 项）" };
  const ids = [...d.data, ...h.data].map((o) => o.id);
  if (new Set(ids).size !== ids.length) return { error: "有重复的项目，请检查" };
  const { error } = await db.from("merchants").update({ dishes: d.data, highlights: h.data }).eq("id", row.id);
  if (error) return { error: "保存失败，请重试" };
  updateTag(merchantCacheTag(row.id));
  return { ok: true, message: "已保存，顾客页面已更新" };
}

// ------------------------------------------------------------------ photos

async function writePhotos(slug: string, change: (photos: z.infer<typeof photosSchema>) => z.infer<typeof photosSchema>) {
  const { db, row } = await requireMerchant(slug, [...EDITORS]);
  const current = photosSchema.safeParse(row.photos);
  const before = current.success ? current.data : [];
  const after = change([...before]);
  const { error } = await db.from("merchants").update({ photos: after }).eq("id", row.id);
  if (error) throw new Error("save failed");
  updateTag(merchantCacheTag(row.id));
  return { before, after };
}

const MAX_UPLOAD = 2.5 * 1024 * 1024;

/** Real file type from the first bytes; never trust the browser's MIME type. */
function sniffImage(b: Uint8Array): "jpg" | "png" | "webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

export async function uploadPhoto(slug: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { row } = await requireMerchant(slug, [...EDITORS]);
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "请选择一张照片" };
  if (file.size > MAX_UPLOAD) return { error: "照片太大了（最大 2.5 MB）" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniffImage(bytes);
  if (!ext) return { error: "只支持 JPG、PNG、WebP 图片" };

  const current = photosSchema.safeParse(row.photos);
  if ((current.success ? current.data.length : 0) >= 12) return { error: "最多 12 张照片，请先删掉几张" };

  const admin = adminDb();
  if (!admin) return { error: "后台还没有连接数据库" };
  const path = `${row.id}/${randomBytes(12).toString("base64url")}.${ext}`;
  const contentType = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  const up = await admin.storage.from("merchant-photos").upload(path, bytes, { contentType, upsert: false });
  if (up.error) return { error: "上传失败，请重试" };
  const src = admin.storage.from("merchant-photos").getPublicUrl(path).data.publicUrl;

  const altZh = String(form.get("alt_zh") ?? "").trim().slice(0, 80) || "店铺照片";
  const altEn = String(form.get("alt_en") ?? "").trim().slice(0, 80) || "Shop photo";
  try {
    await writePhotos(slug, (p) => [...p, { src, path, alt: { zh: altZh, en: altEn } }]);
  } catch {
    await admin.storage.from("merchant-photos").remove([path]);
    return { error: "保存失败，请重试" };
  }
  return { ok: true, message: "照片已上传" };
}

export async function movePhoto(slug: string, index: number, delta: -1 | 1) {
  await writePhotos(slug, (p) => {
    const j = index + delta;
    if (index < 0 || j < 0 || index >= p.length || j >= p.length) return p;
    [p[index], p[j]] = [p[j], p[index]];
    return p;
  });
}

export async function removePhoto(slug: string, index: number) {
  const { before } = await writePhotos(slug, (p) => p.filter((_, i) => i !== index));
  const removed = before[index];
  // Only delete files we uploaded ourselves (never the bundled demo images).
  if (removed?.path) await adminDb()?.storage.from("merchant-photos").remove([removed.path]);
}

// ------------------------------------------------------------------ tags

export async function createTag(slug: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { db, row } = await requireMerchant(slug, [...EDITORS]);
  const label = String(form.get("label") ?? "").trim().slice(0, 60);
  // 16 random bytes → 22 url-safe chars. Unguessable, but not a credential.
  const token = randomBytes(16).toString("base64url");
  const { error } = await db.from("tags").insert({ merchant_id: row.id, token, label, status: "active" });
  if (error) return { error: "创建失败，请重试" };
  updateTag(merchantCacheTag(row.id));
  return { ok: true, message: "已创建新标签" };
}

export async function setTagStatus(slug: string, tagId: string, status: "active" | "paused") {
  const { db, row } = await requireMerchant(slug, [...EDITORS]);
  const { data } = await db
    .from("tags")
    .update({ status })
    .eq("id", tagId)
    .eq("merchant_id", row.id)
    .select("token")
    .maybeSingle<{ token: string }>();
  if (data) updateTag(tokenCacheTag(data.token));
  updateTag(merchantCacheTag(row.id));
}

export async function renameTag(slug: string, tagId: string, label: string) {
  const { db, row } = await requireMerchant(slug, [...EDITORS]);
  await db.from("tags").update({ label: label.trim().slice(0, 60) }).eq("id", tagId).eq("merchant_id", row.id);
}

/** Only a stopped tag can be archived, so a card in use never disappears from the list by accident. */
export async function archiveTag(slug: string, tagId: string) {
  const { db, row } = await requireMerchant(slug, [...EDITORS]);
  await db
    .from("tags")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", tagId)
    .eq("merchant_id", row.id)
    .eq("status", "paused");
  updateTag(merchantCacheTag(row.id));
}

/** Back to the list, still stopped: the owner decides when the card works again. */
export async function restoreTag(slug: string, tagId: string): Promise<ActionState> {
  const { db, row } = await requireMerchant(slug, [...EDITORS]);
  const { error } = await db.from("tags").update({ archived_at: null }).eq("id", tagId).eq("merchant_id", row.id);
  if (error) return { error: "恢复失败，请重试" };
  updateTag(merchantCacheTag(row.id));
  return { ok: true };
}

/** Permanent. Only an archived tag can be deleted (also enforced by the database policy). */
export async function deleteTag(slug: string, tagId: string): Promise<ActionState> {
  const { db, row } = await requireMerchant(slug, [...EDITORS]);
  const { data, error } = await db
    .from("tags")
    .delete()
    .eq("id", tagId)
    .eq("merchant_id", row.id)
    .not("archived_at", "is", null)
    .select("token")
    .maybeSingle<{ token: string }>();
  if (error || !data) return { error: "删除失败，请刷新后重试" };
  updateTag(tokenCacheTag(data.token));
  updateTag(merchantCacheTag(row.id));
  return { ok: true };
}
