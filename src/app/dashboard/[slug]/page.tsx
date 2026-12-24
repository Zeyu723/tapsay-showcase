import Link from "next/link";
import { requireMerchant } from "@/lib/dashboard/access";
import { platforms, type PlatformId } from "@/lib/platforms";

const RANGES = [7, 30, 90] as const;

type StatRow = { event_type: string; platform: string | null; total: number; sessions: number };
type DayRow = { day: string; event_type: string; total: number };

function perthDayKey(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(d);
}

export default async function AnalyticsPage({ params, searchParams }: PageProps<"/dashboard/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const days = RANGES.find((r) => String(r) === sp.days) ?? 30;
  const { db, row } = await requireMerchant(slug);

  const to = new Date();
  const from = new Date(to.getTime() - days * 86400_000);
  const [stats, daily, usage, limitRow] = await Promise.all([
    db.rpc("merchant_event_stats", { p_merchant: row.id, p_from: from.toISOString(), p_to: to.toISOString() }),
    db.rpc("merchant_daily_stats", { p_merchant: row.id, p_from: from.toISOString(), p_to: to.toISOString() }),
    db
      .from("usage_counters")
      .select("ai_count")
      .eq("merchant_id", row.id)
      .eq("period_start", `${perthDayKey(to).slice(0, 8)}01`)
      .limit(1),
    db.from("merchants").select("monthly_ai_limit").eq("id", row.id).maybeSingle<{ monthly_ai_limit: number }>(),
  ]);
  const rows = (stats.data ?? []) as StatRow[];
  const dayRows = (daily.data ?? []) as DayRow[];

  const sum = (type: string, field: "total" | "sessions" = "total") =>
    rows.filter((r) => r.event_type === type).reduce((n, r) => n + Number(r[field]), 0);

  // Every count is the number of times it happened: customers come back and post more than once.
  const visits = sum("landing_view");
  const starts = sum("share_start");
  const generations = sum("generation_ai") + sum("generation_template");
  const intents = sum("share_intent");
  const referrals = sum("referral_view");
  const rate = visits ? Math.round((intents / visits) * 100) : null;

  const byPlatform = Object.entries(
    rows
      .filter((r) => r.event_type === "share_intent" && r.platform)
      .reduce<Record<string, number>>((acc, r) => ((acc[r.platform!] = (acc[r.platform!] ?? 0) + Number(r.total)), acc), {}),
  ).sort((a, b) => b[1] - a[1]);
  const maxPlatform = Math.max(1, ...byPlatform.map(([, n]) => n));

  // Daily visits, with empty days filled in.
  const visitsByDay = new Map(dayRows.filter((d) => d.event_type === "landing_view").map((d) => [d.day, Number(d.total)]));
  const series = Array.from({ length: days }, (_, i) => {
    const key = perthDayKey(new Date(to.getTime() - (days - 1 - i) * 86400_000));
    return { day: key, value: visitsByDay.get(key) ?? 0 };
  });
  const maxDay = Math.max(1, ...series.map((s) => s.value));

  const aiUsed = usage.data?.[0]?.ai_count ?? 0;
  const failed = stats.error || daily.error;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="时间范围">
        {RANGES.map((r) => (
          <Link
            key={r}
            href={`?days=${r}`}
            aria-current={r === days ? "true" : undefined}
            className={`rounded-full px-3 py-1.5 text-sm ${r === days ? "bg-foreground text-white" : "border border-line bg-surface"}`}
          >
            近 {r} 天
          </Link>
        ))}
      </div>

      {failed && <p className="text-sm text-red-700">数据暂时读不出来，请稍后刷新。不代表没有访问。</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="扫码 / 碰卡打开" value={visits} hint="按打开次数" />
        <Stat label="进入分享页" value={starts} />
        <Stat label="生成文案" value={generations} hint="服务端记录" />
        <Stat label="点了「复制并打开」" value={intents} hint="不等于已发布" />
        <Stat label="分享意向率" value={rate === null ? "—" : `${rate}%`} hint="复制并打开 ÷ 打开" />
        <Stat label="朋友打开推荐页" value={referrals} hint="不等于新顾客" />
      </div>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-bold">每天打开次数</h2>
        <p className="text-xs text-muted">澳洲珀斯时间 · 近 {days} 天 · 共 {series.reduce((n, s) => n + s.value, 0)} 次</p>
        <div className="mt-4 flex h-32 items-end gap-[2px]" role="img" aria-label={`近 ${days} 天每天打开次数柱状图`}>
          {series.map((s) => (
            <div key={s.day} className="group relative flex h-full flex-1 items-end" title={`${s.day}：${s.value} 次`}>
              <div
                className="w-full rounded-t-[4px] bg-accent"
                style={{ height: `${(s.value / maxDay) * 100}%`, minHeight: s.value ? 3 : 0 }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-muted">
          <span>{series[0]?.day}</span>
          <span>{series.at(-1)?.day}</span>
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">查看表格</summary>
          <table className="mt-2 w-full text-left text-sm">
            <tbody>
              {series.filter((s) => s.value).map((s) => (
                <tr key={s.day} className="border-t border-line">
                  <td className="py-1">{s.day}</td>
                  <td className="py-1 text-right">{s.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-bold">顾客想发到哪里</h2>
        <p className="text-xs text-muted">按「复制并打开」次数</p>
        {byPlatform.length === 0 ? (
          <p className="mt-3 text-sm text-muted">还没有数据。</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {byPlatform.map(([id, n]) => (
              <li key={id} className="text-sm">
                <div className="flex justify-between">
                  <span>{platforms[id as PlatformId]?.name.zh ?? id}</span>
                  <span className="text-muted">{n}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-line/60">
                  <div className="h-2 rounded-full bg-accent" style={{ width: `${(n / maxPlatform) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5 text-sm">
        <h2 className="font-bold">本月 AI 用量</h2>
        <p className="mt-1">
          {aiUsed} / {limitRow.data?.monthly_ai_limit ?? "—"} 次<span className="text-muted">（超出后自动改用模板文案）</span>
        </p>
        <p className="mt-3 text-xs text-muted">
          口径说明：浏览器上报的数据可能被重复打开或预览抓取影响，只作参考；「复制并打开」只表示顾客点了按钮，不代表已经发布。
        </p>
      </section>
    </>
  );
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-3xl font-bold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-[11px] text-muted">{hint}</div>}
    </div>
  );
}

// Reads the login session on every request (see dashboard/layout.tsx).
export const instant = false;
