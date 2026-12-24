"use client";

import Image from "next/image";
import { useActionState, useRef, useState, useTransition } from "react";
import { movePhoto, removePhoto, uploadPhoto } from "@/app/dashboard/actions";
import type { Localized } from "@/lib/merchants/types";
import { Card, Field, inputClass, StateMessage } from "./ui";

/** Downscale to ≤1600px JPEG in the browser so uploads stay small and fast. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", 0.85),
  );
}

export function PhotoManager({
  slug,
  photos,
  readOnly,
}: {
  slug: string;
  photos: { src: string; alt: Localized }[];
  readOnly: boolean;
}) {
  const [state, action, uploading] = useActionState(uploadPhoto.bind(null, slug), {});
  const [busy, startTransition] = useTransition();
  const [preparing, setPreparing] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) return;
    setPreparing(true);
    try {
      const small = await shrink(file);
      form.set("file", new File([small], "photo.jpg", { type: "image/jpeg" }));
    } catch {
      // Unsupported format for canvas (e.g. some HEIC): send as-is, server validates.
    } finally {
      setPreparing(false);
    }
    startTransition(() => action(form));
    formRef.current?.reset();
  }

  return (
    <div className="space-y-6">
      <Card title={`店铺照片（${photos.length}/12）`}>
        <p className="-mt-2 mb-4 text-xs text-muted">第一张会先显示，建议放店面照。顾客页面按这个顺序轮播。</p>
        {photos.length === 0 && <p className="text-sm text-muted">还没有照片。</p>}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p, i) => (
            <li key={p.src} className="overflow-hidden rounded-xl border border-line">
              <div className="relative aspect-[4/3] bg-line/40">
                <Image src={p.src} alt={p.alt.zh} fill sizes="(max-width: 640px) 50vw, 240px" className="object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">封面</span>}
              </div>
              <div className="px-2 py-1.5 text-xs text-muted">{p.alt.zh}</div>
              {!readOnly && (
                <div className="flex border-t border-line text-sm">
                  <button disabled={busy || i === 0} onClick={() => startTransition(() => movePhoto(slug, i, -1))} className="flex-1 py-2 disabled:opacity-30" aria-label="前移">←</button>
                  <button disabled={busy || i === photos.length - 1} onClick={() => startTransition(() => movePhoto(slug, i, 1))} className="flex-1 border-x border-line py-2 disabled:opacity-30" aria-label="后移">→</button>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm("确定删除这张照片吗？")) startTransition(() => removePhoto(slug, i));
                    }}
                    className="flex-1 py-2 text-red-700 disabled:opacity-30"
                  >
                    删除
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {!readOnly && (
        <Card title="上传新照片">
          <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
            <Field label="选择照片" hint="JPG、PNG 或 WebP。请用店家自己的照片。">
              <input name="file" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-1 block w-full text-sm" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="照片说明（中文）">
                <input name="alt_zh" placeholder="例如：店面" maxLength={80} className={inputClass} />
              </Field>
              <Field label="照片说明（英文）">
                <input name="alt_en" placeholder="e.g. Shopfront" maxLength={80} className={inputClass} />
              </Field>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="submit"
                disabled={uploading || preparing || photos.length >= 12}
                className="iris rounded-xl px-5 py-3 font-semibold text-white shadow-sm disabled:opacity-60"
              >
                {preparing ? "处理中…" : uploading ? "上传中…" : "上传"}
              </button>
              <StateMessage state={state} />
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
