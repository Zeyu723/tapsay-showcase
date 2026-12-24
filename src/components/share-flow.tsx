"use client";

import { useEffect, useRef, useState } from "react";
import type { ApiError, DraftSource, GenerateResponse } from "@/lib/ai/schema";
import { NOTE_MAX } from "@/lib/ai/schema";
import { useLocale } from "@/lib/i18n/locale";
import { businessWording } from "@/lib/merchants/business";
import type { Locale } from "@/lib/merchants/types";
import type { PublicMerchant } from "@/lib/merchants";
import {
  appUrl,
  featuredPlatforms,
  handoffUrl,
  otherPlatforms,
  platforms,
  type PlatformId,
} from "@/lib/platforms";
import { sessionId, track } from "@/lib/track";
import { newRequestId, useCanSystemShare, useOrigin } from "@/lib/use-browser";
import { PageFrame } from "./shell";

type Step = "platform" | "details" | "draft";
type Draft = { text: string; source: DraftSource };
type Notice = { kind: "ok" | "warn" | "error"; text: string } | null;

const platformIcon: Record<PlatformId, string> = {
  xiaohongshu: "📕",
  google: "📍",
  instagram: "📸",
  tiktok: "🎵",
  douyin: "🎶",
  facebook: "👍",
  whatsapp: "💬",
};

/** Copy without awaiting first, so a following window.open stays inside the tap. */
function startCopy(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => legacyCopy(text),
    );
  }
  return Promise.resolve(legacyCopy(text));
}

function legacyCopy(text: string): boolean {
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.top = "0";
    el.style.opacity = "0";
    el.style.fontSize = "16px"; // stops iOS zooming in
    document.body.appendChild(el);
    el.focus();
    el.select();
    el.setSelectionRange(0, text.length); // iOS ignores select() alone
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  } catch {
    return false;
  }
}

export function ShareFlow({ merchant, token }: { merchant: PublicMerchant; token: string }) {
  const { t, pick, locale } = useLocale();
  const w = businessWording[merchant.businessType].customer[locale];
  const [step, setStep] = useState<Step>("platform");
  const [platform, setPlatform] = useState<PlatformId>("xiaohongshu");
  const [language, setLanguage] = useState<Locale>("zh");
  const [dishIds, setDishIds] = useState<string[]>([]);
  const [highlightIds, setHighlightIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const origin = useOrigin();
  const canSystemShare = useCanSystemShare();
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  useEffect(() => {
    track("share_start", { tagToken: token });
  }, [token]);

  const referralUrl = `${origin}/m/${merchant.slug}`;
  const p = platforms[platform];

  function choosePlatform(id: PlatformId) {
    track("platform_select", { tagToken: token }, id);
    setPlatform(id);
    setLanguage(platforms[id].defaultLanguage);
    setDraft(null);
    setNotice(null);
    setStep("details");
  }

  // Functional update so quick successive taps never overwrite each other.
  function toggle(id: string, set: React.Dispatch<React.SetStateAction<string[]>>) {
    set((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  }

  async function generate(lang: Locale = language) {
    if (dishIds.length + highlightIds.length === 0 && !note.trim()) {
      setNotice({ kind: "warn", text: w.needOneChoice });
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tagToken: token,
          platform,
          language: lang,
          dishIds,
          highlightIds,
          note: note.slice(0, NOTE_MAX),
          requestId: newRequestId(),
          sessionId: sessionId(),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as ApiError | null;
        const code = body?.error.code;
        setNotice({
          kind: "error",
          text:
            code === "visit_limit"
              ? t.errorVisitLimit
              : code === "rate_limited"
              ? t.errorRateLimited
              : code === "tag_paused" || code === "tag_not_found"
                ? t.errorUnavailable
                : t.errorGeneric,
        });
        return;
      }
      const data = (await res.json()) as GenerateResponse;
      setDraft({ text: data.draft, source: data.source });
      setStep("draft");
    } catch {
      setNotice({ kind: "error", text: t.errorGeneric });
    } finally {
      setLoading(false);
    }
  }

  function textToCopy(): string {
    const text = draft?.text.trim() ?? "";
    // No link in pasted posts: RedNote/Instagram/TikTok/Douyin don't make caption
    // links clickable, and links in reviews look like spam. Links travel via the
    // Facebook/WhatsApp hand-off and the system share sheet instead.
    return text;
  }

  function copyAndOpen() {
    if (!draft) return;
    track("share_intent", { tagToken: token }, platform);
    // WhatsApp carries the text in the link; everything else needs a paste.
    const copying = platform === "whatsapp" ? Promise.resolve(true) : startCopy(textToCopy());
    const scheme = appUrl(platform);

    if (scheme) {
      // Open the installed app directly. Never go through these apps' websites:
      // RedNote's site writes its own "open in app" code to the clipboard,
      // replacing the customer's copied text (seen on a real iPhone).
      window.location.href = scheme;
      window.setTimeout(() => {
        if (document.visibilityState === "visible") {
          setNotice({ kind: "warn", text: t.appNotOpened.replace("{app}", pick(p.name)) });
        }
      }, 1800);
    } else {
      const url = handoffUrl({ platform, text: draft.text, referralUrl, google: merchant.google });
      window.open(url, "_blank", "noopener,noreferrer");
    }

    void copying.then((ok) =>
      setNotice(
        ok
          ? { kind: "ok", text: `${pick(p.afterCopy)} ${p.handoffVerified ? "" : t.manualOpen}`.trim() }
          : { kind: "error", text: t.copyFailed },
      ),
    );
  }

  async function copyOnly() {
    const ok = await startCopy(textToCopy());
    if (ok) track("copy_text", { tagToken: token }, platform);
    setNotice(ok ? { kind: "ok", text: pick(p.afterCopy) } : { kind: "error", text: t.copyFailed });
    if (!ok) textRef.current?.select();
  }

  async function systemShare() {
    if (!draft) return;
    try {
      await navigator.share({ text: draft.text.trim(), url: referralUrl });
      // Success only means the share sheet handed off — not that anything was posted.
      track("share_handoff", { tagToken: token }, platform);
      setNotice(null);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setNotice({ kind: "warn", text: t.shareCancelled });
      } else {
        setNotice({ kind: "error", text: t.errorGeneric });
      }
    }
  }


  return (
    <PageFrame
      accent={merchant.accent}
      backHref={`/t/${token}`}
      onBack={step === "platform" ? undefined : () => setStep(step === "draft" ? "details" : "platform")}
    >
      <p className="text-sm text-muted">{pick(merchant.name)}</p>

      {step === "platform" && (
        <section>
          <h1 className="mt-1 text-2xl font-bold">{t.stepPlatform}</h1>
          <div className="mt-5 grid gap-3">
            {featuredPlatforms.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => choosePlatform(id)}
                className="flex items-center gap-4 rounded-2xl border-2 border-accent/30 bg-surface px-5 py-5 text-left shadow-sm active:scale-[0.99]"
              >
                <span className="text-3xl" aria-hidden>
                  {platformIcon[id]}
                </span>
                <span className="text-lg font-semibold">{pick(platforms[id].name)}</span>
              </button>
            ))}
          </div>
          <h2 className="mt-7 text-sm font-semibold text-muted">{t.morePlatforms}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {otherPlatforms.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => choosePlatform(id)}
                className="flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-left"
              >
                <span aria-hidden>{platformIcon[id]}</span>
                <span className="font-medium">{pick(platforms[id].name)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {step === "details" && (
        <section>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold">
            <span aria-hidden>{platformIcon[platform]}</span>
            {pick(p.name)}
          </h1>

          <fieldset className="mt-6">
            <legend className="font-semibold">{w.stepItems}</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {merchant.dishes.map((d) => (
                <Chip
                  key={d.id}
                  selected={dishIds.includes(d.id)}
                  onClick={() => toggle(d.id, setDishIds)}
                >
                  {d.label[locale]}
                </Chip>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-6">
            <legend className="font-semibold">{t.stepHighlights}</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {merchant.highlights.map((h) => (
                <Chip
                  key={h.id}
                  selected={highlightIds.includes(h.id)}
                  onClick={() => toggle(h.id, setHighlightIds)}
                >
                  {h.label[locale]}
                </Chip>
              ))}
            </div>
          </fieldset>

          <label className="mt-6 block">
            <span className="font-semibold">{t.stepNote}</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))}
              rows={2}
              maxLength={NOTE_MAX}
              placeholder={w.notePlaceholder}
              className="mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3 text-base"
            />
            <span className="mt-1 flex justify-between text-xs text-muted">
              <span>{t.noteHint}</span>
              <span>
                {note.length}/{NOTE_MAX}
              </span>
            </span>
          </label>

          <LanguageSwitch value={language} onChange={setLanguage} label={t.draftLanguage} />

          {notice && <NoticeBox notice={notice} />}

          <button
            type="button"
            onClick={() => generate()}
            disabled={loading}
            className="mt-6 w-full rounded-2xl bg-accent px-5 py-4 text-lg font-bold text-white shadow-md disabled:opacity-60"
          >
            {loading ? t.generating : `✨ ${t.generate}`}
          </button>
        </section>
      )}

      {step === "draft" && draft && (
        <section>
          <div className="mt-1 flex items-center justify-between">
            <h1 className="text-2xl font-bold">{t.draftTitle}</h1>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                draft.source === "ai" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}
            >
              {draft.source === "ai" ? t.sourceAi : t.sourceTemplate}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">{t.draftHint}</p>

          <textarea
            ref={textRef}
            value={draft.text}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            rows={platform === "xiaohongshu" ? 11 : 7}
            className="mt-4 w-full rounded-2xl border border-line bg-surface px-4 py-3 text-base leading-relaxed"
            aria-label={t.draftTitle}
          />

          <div className="mt-2 flex items-center justify-between">
            <LanguageSwitch
              value={language}
              onChange={(l) => {
                if (l === language || loading) return;
                setLanguage(l);
                void generate(l);
              }}
              label={t.draftLanguage}
              compact
            />
            <button
              type="button"
              onClick={() => generate()}
              disabled={loading}
              className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium disabled:opacity-60"
            >
              {loading ? t.generating : `↻ ${t.regenerate}`}
            </button>
          </div>

          {(platform === "xiaohongshu" || platform === "instagram" || platform === "tiktok" || platform === "douyin") && (
            <p className="mt-3 text-sm text-muted">📷 {t.photoTip}</p>
          )}

          {notice && <NoticeBox notice={notice} />}

          <button
            type="button"
            onClick={copyAndOpen}
            className="mt-5 w-full rounded-2xl bg-accent px-5 py-4 text-lg font-bold text-white shadow-md active:scale-[0.99]"
          >
            {t.copyAndOpen} {pick(p.name)}
          </button>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={copyOnly}
              className="rounded-xl border border-line bg-surface px-3 py-3 font-medium"
            >
              {t.copyOnly}
            </button>
            {canSystemShare ? (
              <button
                type="button"
                onClick={systemShare}
                className="rounded-xl border border-line bg-surface px-3 py-3 font-medium"
              >
                {t.systemShare}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep("platform")}
                className="rounded-xl border border-line bg-surface px-3 py-3 font-medium"
              >
                {t.changePlatform}
              </button>
            )}
          </div>
        </section>
      )}
    </PageFrame>
  );
}

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-full border px-4 py-2 text-[15px] transition-colors ${
        selected ? "border-accent bg-accent text-white" : "border-line bg-surface text-foreground"
      }`}
    >
      {selected ? "✓ " : ""}
      {children}
    </button>
  );
}

function LanguageSwitch({
  value,
  onChange,
  label,
  compact,
}: {
  value: Locale;
  onChange: (l: Locale) => void;
  label: string;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "flex items-center gap-2" : "mt-6 flex items-center justify-between"}>
      {!compact && <span className="font-semibold">{label}</span>}
      <div role="radiogroup" aria-label={label} className="flex rounded-full border border-line bg-surface p-1">
        {(["zh", "en"] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={value === l}
            onClick={() => onChange(l)}
            className={`rounded-full px-3 py-1 text-sm ${value === l ? "bg-foreground text-white" : "text-muted"}`}
          >
            {l === "zh" ? "中文" : "English"}
          </button>
        ))}
      </div>
    </div>
  );
}

function NoticeBox({ notice }: { notice: NonNullable<Notice> }) {
  const style =
    notice.kind === "ok"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : notice.kind === "warn"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-red-200 bg-red-50 text-red-900";
  return (
    <p role="status" className={`mt-4 rounded-xl border px-4 py-3 text-sm ${style}`}>
      {notice.text}
    </p>
  );
}
