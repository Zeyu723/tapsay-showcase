"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useActionState, useEffect, useState, useTransition } from "react";
import { archiveTag, createTag, renameTag, setTagStatus } from "@/app/dashboard/actions";
import { useOrigin } from "@/lib/use-browser";
import { Card, inputClass, StateMessage, SubmitButton } from "./ui";

type TagItem = { id: string; token: string; label: string; status: "active" | "paused" };

function TagQr({ url, name }: { url: string; name: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    if (url) QRCode.toString(url, { type: "svg", margin: 1, width: 120 }).then(setSvg, () => setSvg(""));
  }, [url]);

  async function download() {
    // High-resolution PNG for printing table stands and stickers.
    const dataUrl = await QRCode.toDataURL(url, { margin: 2, width: 1024 });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `tapsay-${name || "qr"}.png`;
    a.click();
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="h-[120px] w-[120px] rounded-lg bg-white" dangerouslySetInnerHTML={{ __html: svg }} />
      <button type="button" onClick={download} className="text-xs underline">
        下载二维码
      </button>
    </div>
  );
}

function TagRowView({ slug, tag, origin, readOnly }: { slug: string; tag: TagItem; origin: string; readOnly: boolean }) {
  const [busy, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);
  const [label, setLabel] = useState(tag.label);
  const url = `${origin}/t/${tag.token}`;

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-line p-4 sm:flex-row">
      <TagQr url={origin ? url : ""} name={label || tag.token.slice(0, 6)} />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={() => label !== tag.label && startTransition(() => renameTag(slug, tag.id, label))}
            disabled={readOnly}
            placeholder="名称，例如：3 号桌"
            maxLength={60}
            className={`${inputClass} mt-0`}
          />
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
              tag.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
            }`}
          >
            {tag.status === "active" ? "使用中" : "已停用"}
          </span>
        </div>
        <div className="break-all rounded-lg bg-background px-3 py-2 font-mono text-xs">{url}</div>
        <div className="flex flex-wrap gap-2 text-sm">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard?.writeText(url).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="rounded-lg border border-line px-3 py-1.5"
          >
            {copied ? "已复制" : "复制链接"}
          </button>
          <a href={url} target="_blank" className="rounded-lg border border-line px-3 py-1.5">
            打开看看
          </a>
          {!readOnly && (
            <button
              type="button"
              disabled={busy}
              onClick={() => startTransition(() => setTagStatus(slug, tag.id, tag.status === "active" ? "paused" : "active"))}
              className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-50"
            >
              {tag.status === "active" ? "停用" : "重新启用"}
            </button>
          )}
          {!readOnly && tag.status === "paused" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => startTransition(() => archiveTag(slug, tag.id))}
              className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-50"
            >
              归档
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

function ArchiveLink({ slug, count }: { slug: string; count: number }) {
  return (
    <Link
      href={`/dashboard/${slug}/tags/archive`}
      aria-label={`已归档的标签，共 ${count} 个`}
      title="已归档的标签"
      className="flex shrink-0 items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-sm"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="5" rx="1" />
        <path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" />
        <path d="M10 13h4" />
      </svg>
      {count > 0 && <span>{count}</span>}
    </Link>
  );
}

export function TagManager({
  slug,
  tags,
  archivedCount,
  readOnly,
}: {
  slug: string;
  tags: TagItem[];
  archivedCount: number;
  readOnly: boolean;
}) {
  const origin = useOrigin();
  const [state, action] = useActionState(createTag.bind(null, slug), {});

  return (
    <div className="space-y-6">
      <Card title="NFC 标签与二维码" action={<ArchiveLink slug={slug} count={archivedCount} />}>
        <p className="-mt-2 mb-4 text-xs text-muted">
          每个标签有一个永久链接。写进 NFC 贴纸、印成二维码都用同一个链接。停用后顾客会看到「活动暂停」，重新启用即可恢复，不用重新写卡。不用的标签可以先停用，再归档。
        </p>
        <ul className="space-y-3">
          {tags.map((t) => (
            <TagRowView key={t.id} slug={slug} tag={t} origin={origin} readOnly={readOnly} />
          ))}
        </ul>
        {tags.length === 0 && <p className="text-sm text-muted">还没有标签。</p>}
      </Card>

      {!readOnly && (
        <Card title="新建标签">
          <form action={action} className="flex flex-wrap items-center gap-3">
            <input name="label" placeholder="名称，例如：门口立牌" maxLength={60} className={`${inputClass} mt-0 max-w-xs`} />
            <SubmitButton pendingText="创建中…">创建</SubmitButton>
            <StateMessage state={state} />
          </form>
        </Card>
      )}

      <Card title="怎么写入 NFC 贴纸">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>手机安装免费的「NFC Tools」App（iPhone 和安卓都有）。</li>
          <li>打开 App → Write（写）→ Add a record（添加记录）→ URL。</li>
          <li>把上面的链接粘贴进去，点 Write，把手机贴近 NFC 贴纸。</li>
          <li>写完用另一台手机碰一下，确认能打开店铺页。</li>
        </ol>
        <p className="mt-2 text-xs text-muted">先别锁卡（Lock）。确认链接都没问题后再决定要不要锁。</p>
      </Card>
    </div>
  );
}
