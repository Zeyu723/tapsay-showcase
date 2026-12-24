import type { BusinessType, Locale } from "./types";

export const BUSINESS_TYPES = ["food", "retail", "leisure", "service"] as const;

type CustomerWording = {
  shareCta: string;
  shareCtaSub: string;
  stepItems: string;
  notePlaceholder: string;
  needOneChoice: string;
  referralBody: string;
};

type Wording = {
  /** Shown in the merchant dashboard (Chinese only, like the rest of it). */
  dashboard: { label: string; itemsTitle: string; itemsHint: string; highlightsHint: string };
  /** Verbs for the no-AI fallback draft. */
  template: { zhVerb: string; enLead: string };
  customer: Record<Locale, CustomerWording>;
};

/** Wording that changes with the kind of shop. AI prompts are in src/lib/ai/prompts/. */
export const businessWording: Record<BusinessType, Wording> = {
  food: {
    dashboard: {
      label: "餐饮（餐厅、咖啡、甜品）",
      itemsTitle: "菜品",
      itemsHint: "顾客会从这里勾选吃过的菜。AI 只会写顾客勾选的内容，所以请写真实菜单上的名字。",
      highlightsHint: "顾客可以勾选的感受，例如：分量足、上菜快、服务热情。",
    },
    template: { zhVerb: "点了", enLead: "Had" },
    customer: {
      zh: {
        shareCta: "分享我的用餐体验",
        shareCtaSub: "选几样吃过的，帮你写好文案，一键复制去发",
        stepItems: "你吃了什么？",
        notePlaceholder: "比如：和同事午饭来的，辣度刚好",
        needOneChoice: "至少选一样吃过的或者印象深的",
        referralBody: "看看这家店，吃过的人都说不错。",
      },
      en: {
        shareCta: "Share my visit",
        shareCtaSub: "Tick what you had and we’ll draft a post you can copy in one tap",
        stepItems: "What did you have?",
        notePlaceholder: "e.g. lunch with workmates, spice level was spot on",
        needOneChoice: "Pick at least one dish or highlight",
        referralBody: "Take a look — people who’ve eaten here liked it.",
      },
    },
  },
  retail: {
    dashboard: {
      label: "零售（礼品、服饰、花店等）",
      itemsTitle: "商品",
      itemsHint: "顾客会从这里勾选买过或看中的商品。AI 只会写顾客勾选的内容，所以请写店里真实在售的商品或品类。",
      highlightsHint: "顾客可以勾选的感受，例如：选择多、价格实在、店员会搭配。",
    },
    template: { zhVerb: "买了", enLead: "Picked up" },
    customer: {
      zh: {
        shareCta: "分享我的购物体验",
        shareCtaSub: "选几样买过或看中的，帮你写好文案，一键复制去发",
        stepItems: "你买了或看中了什么？",
        notePlaceholder: "比如：来挑生日礼物，店员帮我搭配",
        needOneChoice: "至少选一样买过的或者印象深的",
        referralBody: "看看这家店，来过的人都说不错。",
      },
      en: {
        shareCta: "Share my visit",
        shareCtaSub: "Tick what you bought or liked and we’ll draft a post you can copy in one tap",
        stepItems: "What did you buy or like?",
        notePlaceholder: "e.g. picking up a birthday present",
        needOneChoice: "Pick at least one item or highlight",
        referralBody: "Take a look — people who’ve shopped here liked it.",
      },
    },
  },
  leisure: {
    dashboard: {
      label: "休闲娱乐（桌游、KTV 等）",
      itemsTitle: "娱乐项目",
      itemsHint: "顾客会从这里勾选玩过的项目或用过的设施，例如：包间、桌游。",
      highlightsHint: "顾客可以勾选的感受，例如：环境干净、通风好、茶水贴心。",
    },
    template: { zhVerb: "体验了", enLead: "Tried" },
    customer: {
      zh: {
        shareCta: "分享我的到店体验",
        shareCtaSub: "选几样玩过的，帮你写好文案，一键复制去发",
        stepItems: "你玩了什么？",
        notePlaceholder: "比如：周末和朋友来聚一聚，包间很安静",
        needOneChoice: "至少选一样玩过的或者印象深的",
        referralBody: "看看这家店，来过的人都说不错。",
      },
      en: {
        shareCta: "Share my visit",
        shareCtaSub: "Tick what you enjoyed and we’ll draft a post you can copy in one tap",
        stepItems: "What did you do here?",
        notePlaceholder: "e.g. weekend catch-up with friends, the room was nice and quiet",
        needOneChoice: "Pick at least one activity or highlight",
        referralBody: "Take a look — people who’ve been here liked it.",
      },
    },
  },
  service: {
    dashboard: {
      label: "生活服务（美发、美容、健身等）",
      itemsTitle: "服务项目",
      itemsHint: "顾客会从这里勾选体验过的服务。AI 只会写顾客勾选的内容，所以请写店里真实提供的项目。",
      highlightsHint: "顾客可以勾选的感受，例如：沟通耐心、手艺好、预约方便。",
    },
    template: { zhVerb: "做了", enLead: "Had" },
    customer: {
      zh: {
        shareCta: "分享我的到店体验",
        shareCtaSub: "选几样体验过的，帮你写好文案，一键复制去发",
        stepItems: "你体验了什么？",
        notePlaceholder: "比如：想换个发型，老师很有耐心",
        needOneChoice: "至少选一样体验过的或者印象深的",
        referralBody: "看看这家店，来过的人都说不错。",
      },
      en: {
        shareCta: "Share my visit",
        shareCtaSub: "Tick what you tried and we’ll draft a post you can copy in one tap",
        stepItems: "What did you try?",
        notePlaceholder: "e.g. wanted a new look and the stylist really listened",
        needOneChoice: "Pick at least one service or highlight",
        referralBody: "Take a look — people who’ve been here liked it.",
      },
    },
  },
};
