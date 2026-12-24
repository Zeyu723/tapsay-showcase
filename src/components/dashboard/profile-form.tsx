"use client";

import { useActionState } from "react";
import { saveProfile } from "@/app/dashboard/actions";
import { BUSINESS_TYPES, businessWording } from "@/lib/merchants/business";
import { Card, Field, inputClass, StateMessage, SubmitButton } from "./ui";

type Values = Record<
  | "business_type" | "name_zh" | "name_en" | "cuisine_zh" | "cuisine_en" | "tagline_zh" | "tagline_en" | "address"
  | "accent" | "google_cid" | "google_place_id" | "hashtags_zh" | "hashtags_en" | "status",
  string
>;

export function ProfileForm({ slug, values, readOnly }: { slug: string; values: Values; readOnly: boolean }) {
  const [state, action] = useActionState(saveProfile.bind(null, slug), {});
  const text = (name: keyof Values, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input name={name} defaultValue={values[name]} disabled={readOnly} className={inputClass} />
    </Field>
  );

  return (
    <form action={action} className="space-y-6">
      <Card title="店名与介绍">
        <div className="mb-4">
          <Field label="店铺类型" hint="决定顾客页面的用词和 AI 文案的写法">
            <select name="business_type" defaultValue={values.business_type} disabled={readOnly} className={inputClass}>
              {BUSINESS_TYPES.map((type) => (
                <option key={type} value={type}>{businessWording[type].dashboard.label}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name_zh", "中文店名")}
          {text("name_en", "英文店名")}
          {text("cuisine_zh", "店铺类别（中文）", "例如：咖啡店、礼品店、桌游店")}
          {text("cuisine_en", "店铺类别（英文）")}
          {text("tagline_zh", "一句话介绍（中文）")}
          {text("tagline_en", "一句话介绍（英文）")}
        </div>
        <div className="mt-4">{text("address", "地址")}</div>
      </Card>

      <Card title="Google 地图">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("google_cid", "Google CID", "店铺在 Google 地图上的编号（数字）")}
          {text("google_place_id", "Place ID（可选）", "填了以后，顾客能直接打开「写评价」")}
        </div>
      </Card>

      <Card title="社交平台">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("hashtags_zh", "中文话题标签", "用空格分开，不用写 #")}
          {text("hashtags_en", "英文话题标签")}
        </div>
      </Card>

      <Card title="外观与状态">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="主题颜色">
            <input type="color" name="accent" defaultValue={values.accent} disabled={readOnly} className="mt-1 h-11 w-20 rounded-lg border border-line" />
          </Field>
          <Field label="店铺状态" hint="暂停后，顾客碰卡会看到「活动暂停」">
            <select name="status" defaultValue={values.status} disabled={readOnly} className={inputClass}>
              <option value="active">营业中</option>
              <option value="paused">暂停</option>
            </select>
          </Field>
        </div>
      </Card>

      {readOnly ? (
        <p className="text-sm text-muted">你的账号是只读权限。</p>
      ) : (
        <div className="flex items-center gap-4">
          <SubmitButton>保存</SubmitButton>
          <StateMessage state={state} />
        </div>
      )}
    </form>
  );
}
