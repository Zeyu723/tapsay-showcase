import type { ExperienceOption, Merchant, Tag } from "./types";

/**
 * DEMO DATA. Every shop here is fictional: names, menus and illustrations were
 * made up for this repository and describe no real business.
 *
 * The app runs on this file when no database is configured. With a database, the
 * same shops come from supabase/seed.sql, generated from here by `pnpm seed:gen`.
 */

const photos = (scene: string, zh: string, en: string) => [
  { src: `/demo/${scene}.svg`, alt: { zh, en } },
  { src: "/demo/shopfront.svg", alt: { zh: "店面插画", en: "Illustrated shopfront" } },
];

const foodHighlights: ExperienceOption[] = [
  { id: "portion", label: { zh: "分量足", en: "Generous portions" } },
  { id: "value", label: { zh: "性价比高", en: "Good value" } },
  { id: "fast", label: { zh: "上菜快", en: "Quick service" } },
  { id: "service", label: { zh: "服务热情", en: "Friendly staff" } },
  { id: "clean", label: { zh: "环境干净", en: "Clean and tidy" } },
];

export const merchants: Merchant[] = [
  {
    id: "m_harbour_coffee",
    slug: "harbour-coffee-roasters",
    status: "active",
    isDemo: true,
    businessType: "food",
    name: { zh: "Harbour Coffee Roasters", en: "Harbour Coffee Roasters" },
    cuisine: { zh: "精品咖啡", en: "Specialty coffee" },
    tagline: { zh: "虚构的演示咖啡店", en: "A fictional demo café" },
    address: "1 Example Street",
    accent: "#8a4b2a",
    google: { cid: "" },
    photos: photos("coffee", "咖啡插画", "Illustrated cup of coffee"),
    hashtags: { zh: "咖啡 咖啡店", en: "coffee cafe" },
    dishes: [
      { id: "flat-white", label: { zh: "澳白", en: "Flat white" } },
      { id: "cold-brew", label: { zh: "冷萃咖啡", en: "Cold brew" } },
      { id: "banana-bread", label: { zh: "香蕉面包", en: "Banana bread" } },
      { id: "avocado-toast", label: { zh: "牛油果吐司", en: "Avocado toast" } },
    ],
    highlights: foodHighlights,
  },
  {
    id: "m_lantern_noodle",
    slug: "lantern-noodle-house",
    status: "active",
    isDemo: true,
    businessType: "food",
    name: { zh: "Lantern Noodle House", en: "Lantern Noodle House" },
    cuisine: { zh: "手工面馆", en: "Hand-pulled noodles" },
    tagline: { zh: "虚构的演示面馆", en: "A fictional demo noodle shop" },
    address: "2 Example Street",
    accent: "#b91c1c",
    google: { cid: "" },
    photos: photos("noodles", "面条插画", "Illustrated bowl of noodles"),
    hashtags: { zh: "面馆 面条", en: "noodles noodlehouse" },
    dishes: [
      { id: "beef-noodles", label: { zh: "牛肉面", en: "Beef noodle soup" } },
      { id: "wontons", label: { zh: "红油馄饨", en: "Wontons in chilli oil" } },
      { id: "sesame-noodles", label: { zh: "芝麻凉面", en: "Cold sesame noodles" } },
      { id: "cucumber", label: { zh: "拍黄瓜", en: "Smashed cucumber" } },
    ],
    highlights: foodHighlights,
  },
  {
    id: "m_banksia_gifts",
    slug: "banksia-gift-studio",
    status: "active",
    isDemo: true,
    businessType: "retail",
    name: { zh: "Banksia Gift Studio", en: "Banksia Gift Studio" },
    cuisine: { zh: "礼品店", en: "Gift shop" },
    tagline: { zh: "虚构的演示礼品店", en: "A fictional demo gift shop" },
    address: "3 Example Street",
    accent: "#c2255c",
    google: { cid: "" },
    photos: photos("gift", "礼盒插画", "Illustrated gift box"),
    hashtags: { zh: "礼品店 礼物", en: "giftshop giftideas" },
    dishes: [
      { id: "candle", label: { zh: "香薰蜡烛", en: "Scented candle" } },
      { id: "mug", label: { zh: "手工陶瓷杯", en: "Handmade ceramic mug" } },
      { id: "cards", label: { zh: "贺卡", en: "Greeting cards" } },
    ],
    highlights: [
      { id: "range", label: { zh: "选择很多", en: "Great range" } },
      { id: "advice", label: { zh: "店员会搭配", en: "Staff helped me choose" } },
      { id: "wrapping", label: { zh: "包装好看", en: "Lovely wrapping" } },
    ],
  },
  {
    id: "m_corner_table",
    slug: "corner-table-games",
    status: "active",
    isDemo: true,
    businessType: "leisure",
    name: { zh: "Corner Table Games", en: "Corner Table Games" },
    cuisine: { zh: "桌游店", en: "Board-game lounge" },
    tagline: { zh: "虚构的演示桌游店", en: "A fictional demo board-game lounge" },
    address: "4 Example Street",
    accent: "#00695c",
    google: { cid: "" },
    photos: photos("games", "桌游插画", "Illustrated dice and game piece"),
    hashtags: { zh: "桌游 周末", en: "boardgames gamesnight" },
    dishes: [
      { id: "board-games", label: { zh: "桌游", en: "Board games" } },
      { id: "private-room", label: { zh: "包间", en: "Private room" } },
      { id: "trivia", label: { zh: "问答之夜", en: "Trivia night" } },
    ],
    highlights: [
      { id: "quiet", label: { zh: "环境安静", en: "Nice and quiet" } },
      { id: "clean", label: { zh: "干净整洁", en: "Clean and tidy" } },
      { id: "host", label: { zh: "店员热情", en: "Friendly host" } },
    ],
  },
  {
    id: "m_juniper_hair",
    slug: "juniper-hair-studio",
    status: "active",
    isDemo: true,
    businessType: "service",
    name: { zh: "Juniper Hair Studio", en: "Juniper Hair Studio" },
    cuisine: { zh: "发型屋", en: "Hair salon" },
    tagline: { zh: "虚构的演示发型屋", en: "A fictional demo hair salon" },
    address: "5 Example Street",
    accent: "#6741d9",
    google: { cid: "" },
    photos: photos("salon", "剪刀插画", "Illustrated scissors"),
    hashtags: { zh: "发型 剪发", en: "haircut hairsalon" },
    dishes: [
      { id: "cut", label: { zh: "剪发", en: "Haircut" } },
      { id: "colour", label: { zh: "染发", en: "Hair colour" } },
      { id: "care", label: { zh: "头皮护理", en: "Scalp treatment" } },
    ],
    highlights: [
      { id: "listens", label: { zh: "沟通耐心", en: "Really listened" } },
      { id: "skill", label: { zh: "手艺好", en: "Skilled stylist" } },
      { id: "booking", label: { zh: "预约方便", en: "Easy to book" } },
    ],
  },
];

/**
 * Demo tokens are readable on purpose. Real ones are 16 random bytes
 * (createTag in src/app/dashboard/actions.ts).
 */
export const tags: Tag[] = [
  { token: "demo-harbour-coffee", merchantId: "m_harbour_coffee", status: "active", label: "Demo tag" },
  { token: "demo-lantern-noodle", merchantId: "m_lantern_noodle", status: "active", label: "Demo tag" },
  { token: "demo-banksia-gifts", merchantId: "m_banksia_gifts", status: "active", label: "Demo tag" },
  { token: "demo-corner-table", merchantId: "m_corner_table", status: "active", label: "Demo tag" },
  { token: "demo-juniper-hair", merchantId: "m_juniper_hair", status: "active", label: "Demo tag" },
  { token: "demo-paused-tag", merchantId: "m_lantern_noodle", status: "paused", label: "Demo paused tag" },
];
