"use client";

import { useActionState, useState } from "react";
import { saveMenu } from "@/app/dashboard/actions";
import { businessWording } from "@/lib/merchants/business";
import type { BusinessType } from "@/lib/merchants/types";
import type { ExperienceOption } from "@/lib/merchants/types";
import { Card, inputClass, StateMessage, SubmitButton } from "./ui";

/** Short random id for a new option. Existing ids are kept so history stays consistent. */
function newId(prefix: string) {
  const r = crypto.getRandomValues(new Uint8Array(4));
  return `${prefix}-${[...r].map((x) => x.toString(36)).join("").slice(0, 6)}`;
}

function OptionList({
  title,
  hint,
  items,
  onChange,
  prefix,
  readOnly,
}: {
  title: string;
  hint: string;
  items: ExperienceOption[];
  onChange: (items: ExperienceOption[]) => void;
  prefix: string;
  readOnly: boolean;
}) {
  const update = (i: number, lang: "zh" | "en", value: string) =>
    onChange(items.map((it, j) => (j === i ? { ...it, label: { ...it.label, [lang]: value } } : it)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <Card
      title={title}
      action={
        !readOnly && (
          <button
            type="button"
            onClick={() => onChange([...items, { id: newId(prefix), label: { zh: "", en: "" } }])}
            className="rounded-full border border-line px-3 py-1.5 text-sm"
          >
            + 添加
          </button>
        )
      }
    >
      <p className="-mt-2 mb-3 text-xs text-muted">{hint}</p>
      {items.length === 0 && <p className="text-sm text-muted">还没有内容。</p>}
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={it.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-2 sm:flex-nowrap">
            <input
              aria-label="中文名称"
              placeholder="中文"
              value={it.label.zh}
              onChange={(e) => update(i, "zh", e.target.value)}
              disabled={readOnly}
              maxLength={60}
              className={`${inputClass} mt-0 min-w-0 flex-1`}
            />
            <input
              aria-label="英文名称"
              placeholder="English"
              value={it.label.en}
              onChange={(e) => update(i, "en", e.target.value)}
              disabled={readOnly}
              maxLength={60}
              className={`${inputClass} mt-0 min-w-0 flex-1`}
            />
            {!readOnly && (
              <div className="flex shrink-0 gap-1 text-sm">
                <button type="button" onClick={() => move(i, -1)} aria-label="上移" className="rounded-lg border border-line px-2 py-2">↑</button>
                <button type="button" onClick={() => move(i, 1)} aria-label="下移" className="rounded-lg border border-line px-2 py-2">↓</button>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, j) => j !== i))}
                  aria-label="删除"
                  className="rounded-lg border border-line px-2 py-2 text-red-700"
                >
                  删除
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function MenuEditor({
  slug,
  businessType,
  dishes: initialDishes,
  highlights: initialHighlights,
  readOnly,
}: {
  slug: string;
  businessType: BusinessType;
  dishes: ExperienceOption[];
  highlights: ExperienceOption[];
  readOnly: boolean;
}) {
  const w = businessWording[businessType].dashboard;
  const [dishes, setDishes] = useState(initialDishes);
  const [highlights, setHighlights] = useState(initialHighlights);
  const [state, action] = useActionState(saveMenu.bind(null, slug), {});

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="dishes" value={JSON.stringify(dishes)} />
      <input type="hidden" name="highlights" value={JSON.stringify(highlights)} />
      <OptionList
        title={w.itemsTitle}
        hint={w.itemsHint}
        items={dishes}
        onChange={setDishes}
        prefix="d"
        readOnly={readOnly}
      />
      <OptionList
        title="印象"
        hint={w.highlightsHint}
        items={highlights}
        onChange={setHighlights}
        prefix="h"
        readOnly={readOnly}
      />
      {!readOnly && (
        <div className="flex items-center gap-4">
          <SubmitButton>保存</SubmitButton>
          <StateMessage state={state} />
        </div>
      )}
    </form>
  );
}
