"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteTag, restoreTag, type ActionState } from "@/app/dashboard/actions";
import { useOrigin } from "@/lib/use-browser";
import { Card, StateMessage } from "./ui";

type ArchivedTag = { id: string; token: string; label: string };

function ArchivedRow({ slug, tag, origin, readOnly }: { slug: string; tag: ArchivedTag; origin: string; readOnly: boolean }) {
  const [busy, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [state, setState] = useState<ActionState>({});
  const run = (action: () => Promise<ActionState>) =>
    startTransition(async () => {
      setState(await action());
    });

  return (
    <li className="space-y-2 rounded-2xl border border-line p-4">
      <p className="font-semibold">{tag.label || "未命名标签"}</p>
      <p className="break-all rounded-lg bg-background px-3 py-2 font-mono text-xs">
        {origin}/t/{tag.token}
      </p>
      {!readOnly && !confirming && (
        <div className="flex flex-wrap gap-2 text-sm">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => restoreTag(slug, tag.id))}
            className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-50"
          >
            恢复
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirming(true)}
            className="rounded-lg border border-line px-3 py-1.5 text-red-700 disabled:opacity-50"
          >
            删除
          </button>
        </div>
      )}
      {!readOnly && confirming && (
        <div className="space-y-2 rounded-xl bg-red-50 p-3 text-sm">
          <p className="text-red-800">
            删除后不能恢复，这个链接会永久失效。如果这张卡或二维码还贴在店里，顾客打开会看到「这个链接无效或已停用」。店铺的总数据会保留，但不再算到这张卡名下。
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => deleteTag(slug, tag.id))}
              className="rounded-lg bg-red-700 px-3 py-1.5 font-semibold text-white disabled:opacity-50"
            >
              {busy ? "删除中…" : "确认删除"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirming(false)}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 disabled:opacity-50"
            >
              取消
            </button>
          </div>
        </div>
      )}
      <StateMessage state={state} />
    </li>
  );
}

export function TagArchive({ slug, tags, readOnly }: { slug: string; tags: ArchivedTag[]; readOnly: boolean }) {
  const origin = useOrigin();
  return (
    <div className="space-y-4">
      <Link href={`/dashboard/${slug}/tags`} className="text-sm underline">
        ← 返回 NFC 与二维码
      </Link>
      <Card title="已归档的标签">
        <p className="-mt-2 mb-4 text-xs text-muted">
          归档的标签处于停用状态，顾客打开会看到「活动暂停」。恢复后回到标签列表，仍是停用状态，要用时再点「重新启用」。
        </p>
        <ul className="space-y-3">
          {tags.map((t) => (
            <ArchivedRow key={t.id} slug={slug} tag={t} origin={origin} readOnly={readOnly} />
          ))}
        </ul>
        {tags.length === 0 && <p className="text-sm text-muted">没有已归档的标签。</p>}
      </Card>
    </div>
  );
}
