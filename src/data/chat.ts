import type { ChatMessage, ChatSession, LegalSource } from "@/types";

const psychGuide: LegalSource = {
  label: "دليل العنف النفسي",
  reference: "أدلة أمان",
  url: "/violence/psychological-verbal",
};
const adalaLaw: LegalSource = {
  label: "المصدر: عدالة • قانون 103.13",
  reference: "القانون 103.13",
  url: "https://adala.justice.gov.ma",
};

/** Demo transcript shown when the chat opens (mirrors the design). */
export const chatSession: ChatSession = {
  intro: [
    {
      id: "intro-1",
      role: "assistant",
      label: "مساعدة معلوماتية",
      content:
        "مرحباً بكِ. يمكننا فهم ما يحدث، أو استكشاف حقوقكِ، أو البحث عن جهة دعم. لا تشاركي اسمكِ أو عنوانكِ أو أي تفاصيل تكشف هويتكِ.",
    },
    {
      id: "intro-2",
      role: "user",
      content: "يتم تهديدي وإهانتي باستمرار. هل يمكن أن يكون هذا عنفاً؟",
    },
    {
      id: "intro-3",
      role: "assistant",
      content:
        "أنا آسفة لأنكِ تعيشين هذا. التهديد والإهانة المتكررة قد يكونان من علامات العنف النفسي. لستِ مسؤولة عن سلوك الشخص الآخر، والتقييم القانوني يعتمد على الوقائع. هل أنتِ الآن في مكان يمكنكِ فيه القراءة بأمان؟",
      sources: [psychGuide, adalaLaw],
    },
    {
      id: "intro-4",
      role: "assistant",
      label: "خيار ممكن",
      content:
        "إذا كان ذلك آمناً، يمكنكِ التواصل مع جهة استماع لفهم الخيارات، دون أن تكوني ملزمة باتخاذ قرار الآن. إليكِ جهة وطنية يمكنكِ الاستفسار لديها.",
      serviceIds: ["svc-unfm"],
    },
  ],
  suggestedQuestions: [
    "ما العلامات التي أستطيع الانتباه إليها؟",
    "كيف أستعد للتواصل مع مركز استماع؟",
  ],
};

interface MockReply {
  keywords: string[];
  reply: Omit<ChatMessage, "id" | "role">;
}

// Canned answers used until the AI endpoint (POST /chat) is wired.
export const mockReplies: MockReply[] = [
  {
    keywords: ["علامات", "العلامات", "انتباه"],
    reply: {
      content:
        "من العلامات التي تستحق الانتباه: الإهانة أو التحقير المتكرر، التهديد، التحكم في اتصالاتكِ أو خروجكِ، وإشعاركِ بأنكِ المسؤولة دائماً. وجود علامة واحدة لا يكفي للحكم، لكنه سبب كافٍ لطلب الاستماع.",
      sources: [psychGuide],
    },
  },
  {
    keywords: ["مركز", "استماع", "أستعد", "التواصل"],
    reply: {
      label: "خيار ممكن",
      content:
        "قبل التواصل، اختاري وقتاً وجهازاً آمنين. يمكنكِ تحضير أسئلتكِ مسبقاً، والسؤال عن السرية في بداية المكالمة. لا يلزمكِ سرد كل التفاصيل من البداية.",
      serviceIds: ["svc-unfm"],
    },
  },
  {
    keywords: ["شكاية", "قانون", "حق", "حقوق", "تبليغ"],
    reply: {
      content:
        "يمكن طلب التوجيه حول تقديم شكاية لدى النيابة العامة أو الشرطة أو الدرك، كما يمكن لخلايا التكفل بالنساء الاستقبال والتوجيه. الشروط تختلف حسب الحالة، وهذه معلومة للتوعية وليست استشارة قانونية.",
      sources: [adalaLaw],
    },
  },
];

export const fallbackReply: Omit<ChatMessage, "id" | "role"> = {
  content:
    "شكراً لسؤالكِ. هذه جلسة توضيحية بإجابات محدودة. يمكنكِ استكشاف أدلة أشكال العنف أو صفحة حقوقي، أو التواصل مع جهة استماع لفهم خياراتكِ.",
};
