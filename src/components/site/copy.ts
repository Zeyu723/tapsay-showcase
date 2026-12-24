import type { Locale } from "@/lib/merchants/types";

type Item = { title: string; body: string };

export type SiteCopy = {
  login: string;
  title: string;
  sub: string;
  demos: string;
  demosNote: string;
  how: string;
  steps: Item[];
  engineering: string;
  points: Item[];
  footer: string;
};

const en: SiteCopy = {
  login: "Merchant login",
  title: "Tap. Say.\nShare.",
  sub: "A customer taps an NFC tag or scans a QR code in a shop, ticks what they actually had, and gets a draft post to edit and publish themselves.",
  demos: "Try a demo shop",
  demosNote: "All shops are fictional.",
  how: "How it works",
  steps: [
    { title: "Tap", body: "The tag holds a permanent random token. The server resolves it to a shop." },
    { title: "Tick", body: "The customer picks from options the shop configured, and can add a line of their own." },
    { title: "Share", body: "The draft uses only those choices. The customer edits it and posts it themselves." },
  ],
  engineering: "Under the hood",
  points: [
    { title: "Tenant isolation", body: "PostgreSQL row-level security and column grants keep each shop's data apart." },
    { title: "Atomic limits", body: "Rate limits, monthly quotas and duplicate requests are decided by single SQL statements." },
    { title: "Checked AI output", body: "Drafts are checked for invented claims, retried once, and replaced by a template if needed." },
  ],
  footer: "TapSay engineering showcase. For portfolio and technical review only.",
};

const zh: SiteCopy = {
  login: "商户登录",
  title: "碰一碰，\n帮你说。",
  sub: "顾客在店里碰一下 NFC 标签或扫码，勾选真实体验，得到一段可以自己修改、自己发布的文案草稿。",
  demos: "体验演示店铺",
  demosNote: "所有店铺均为虚构。",
  how: "怎么用",
  steps: [
    { title: "碰一下", body: "标签里是一个永久的随机 token，由服务端解析到对应店铺。" },
    { title: "选几样", body: "顾客从店铺配置的选项里勾选，也可以补一句自己的话。" },
    { title: "发出去", body: "草稿只使用顾客选过的内容，由顾客修改并自己发布。" },
  ],
  engineering: "技术实现",
  points: [
    { title: "租户隔离", body: "PostgreSQL 行级安全和列级授权，隔离每家店的数据。" },
    { title: "原子限流", body: "限流、月配额和重复请求都由单条 SQL 语句判定。" },
    { title: "AI 输出检查", body: "检查草稿有没有编造内容，重试一次，必要时改用模板。" },
  ],
  footer: "TapSay 工程展示，仅供作品集与技术审阅。",
};

export const siteCopy: Record<Locale, SiteCopy> = { zh, en };
