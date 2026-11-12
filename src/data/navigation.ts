import type { NavItem } from "@/types";

export const mainNav: NavItem[] = [
  { href: "/", label: "الرئيسية" },
  { href: "/map", label: "خريطة التحرش" },
  { href: "/violence", label: "أشكال العنف" },
  { href: "/rights", label: "حقوقي" },
  { href: "/pathway", label: "مسار الدعم" },
  { href: "/services", label: "الخدمات" },
  { href: "/chat", label: "اسألي أمان" },
];

export interface EntryTile {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  href: string;
}

export const homeEntryTiles: EntryTile[] = [
  {
    id: "understand",
    eyebrow: "01 / افهمي",
    title: "فهم العنف",
    description: "تعرّفي على أشكال العنف والعلامات التي تستحق الانتباه.",
    href: "/violence",
  },
  {
    id: "know",
    eyebrow: "02 / اعرفي",
    title: "حقوقي في المغرب",
    description: "معلومة قانونية مبسطة، مع مصدر رسمي للرجوع إليه.",
    href: "/rights",
  },
  {
    id: "choose",
    eyebrow: "03 / اختاري",
    title: "مسار الدعم",
    description: "خيارات الاستماع والمواكبة، وما يمكن أن تحتاجيه.",
    href: "/pathway",
  },
  {
    id: "connect",
    eyebrow: "04 / تواصلي",
    title: "إيجاد خدمة قريبة",
    description: "ابحثي حسب الجهة والمدينة ونوع الدعم المناسب لكِ.",
    href: "/services",
  },
];
