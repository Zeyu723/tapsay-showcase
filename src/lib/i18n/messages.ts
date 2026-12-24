import type { Locale } from "../merchants/types";

const zh = {
  brand: "TapSay",
  switchTo: "EN",
  demoBadge: "演示",
  demoNote: "演示数据，仅用于展示功能，以店内实际为准。",
  viewOnMaps: "在 Google 地图查看",
  photosPending: "店面照片待上传",
  poweredBy: "由 TapSay 提供",

  stepPlatform: "想发到哪里？",
  morePlatforms: "其他平台",
  stepHighlights: "印象最深的是？",
  stepNote: "还想补充一句吗？（可选）",
  noteHint: "写一句你自己的话，文案会更像你。",
  draftLanguage: "文案语言",
  generate: "帮我写文案",
  generating: "正在写…",
  back: "返回",
  changePlatform: "换平台",

  draftTitle: "你的文案",
  draftHint: "随便改，这是你的文案。我们不会替你发布。",
  sourceAi: "AI 生成",
  sourceTemplate: "模板生成（未接入 AI）",
  regenerate: "换一版",
  copyAndOpen: "复制并打开",
  copyOnly: "只复制文字",
  systemShare: "用手机分享",
  copied: "已复制",
  copyFailed: "复制失败，请长按上面的文字手动复制。",
  openAgain: "再次打开",
  manualOpen: "如果没有自动打开，请手动打开 App。",
  appNotOpened: "本机似乎没有安装{app}。文案已经复制好了，安装后打开 App 粘贴即可，也可以换个平台发。",
  shareCancelled: "已取消分享。",
  photoTip: "配上你自己拍的照片，效果更好。",

  errorGeneric: "出了点问题，请再试一次。",
  errorRateLimited: "请求太频繁，请稍等一会儿再试。",
  errorVisitLimit: "已经写了好几版啦，先改改现有的文案吧。",
  errorUnavailable: "这个标签暂时不可用。",
  retry: "重试",

  unavailableTitle: "页面暂时不可用",
  unavailableBody: "这个链接无效或已停用。如有疑问，请联系店员。",
  pausedBody: "这个活动暂停了，请联系店员。",
  errorPageTitle: "出了点问题",
  errorPageBody: "页面没能正常打开，请再试一次。",

  referralTitle: "朋友推荐你来",
};

export type Messages = typeof zh;

const en: Messages = {
  brand: "TapSay",
  switchTo: "中文",
  demoBadge: "Demo",
  demoNote: "Demo data for showing the product. Details may differ in store.",
  viewOnMaps: "View on Google Maps",
  photosPending: "Photos coming soon",
  poweredBy: "Powered by TapSay",

  stepPlatform: "Where do you want to post?",
  morePlatforms: "Other platforms",
  stepHighlights: "What stood out?",
  stepNote: "Anything to add? (optional)",
  noteHint: "One line in your own words makes it sound like you.",
  draftLanguage: "Post language",
  generate: "Write it for me",
  generating: "Writing…",
  back: "Back",
  changePlatform: "Change platform",

  draftTitle: "Your post",
  draftHint: "Edit anything — it’s your post. We never post for you.",
  sourceAi: "AI draft",
  sourceTemplate: "Template draft (AI not connected)",
  regenerate: "Try another",
  copyAndOpen: "Copy & open",
  copyOnly: "Copy text only",
  systemShare: "Share from phone",
  copied: "Copied",
  copyFailed: "Couldn’t copy. Press and hold the text above to copy it.",
  openAgain: "Open again",
  manualOpen: "If nothing opened, open the app yourself.",
  appNotOpened: "{app} doesn’t seem to be installed on this device. Your text is copied — install the app and paste, or pick another platform.",
  shareCancelled: "Share cancelled.",
  photoTip: "Add your own photos — they work best.",

  errorGeneric: "Something went wrong. Please try again.",
  errorRateLimited: "Too many requests. Please wait a moment and try again.",
  errorVisitLimit: "That’s quite a few versions. Try editing the one you have.",
  errorUnavailable: "This tag isn’t available right now.",
  retry: "Retry",

  unavailableTitle: "Page unavailable",
  unavailableBody: "This link is invalid or no longer active. Please ask the staff.",
  pausedBody: "This page is paused. Please ask the staff.",
  errorPageTitle: "Something went wrong",
  errorPageBody: "This page didn’t load properly. Please try again.",

  referralTitle: "A friend sent you here",
};

export const messages: Record<Locale, Messages> = { zh, en };
