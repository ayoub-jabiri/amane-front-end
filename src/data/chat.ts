import type { ChatMessage, ChatSession, LegalSource } from "@/types";
import type { Localized, Translatable } from "@/lib/i18n";

const psychGuide: Translatable<LegalSource> = {
  label: {
    ar: "دليل العنف النفسي",
    en: "Psychological violence guide",
    fr: "Guide sur la violence psychologique",
  },
  reference: { ar: "أدلة أمان", en: "Amane guides", fr: "Guides Amane" },
  url: "/violence/psychological-verbal",
};
const adalaLaw: Translatable<LegalSource> = {
  label: {
    ar: "المصدر: عدالة • قانون 103.13",
    en: "Source: Adala • Law 103.13",
    fr: "Source : Adala • Loi 103.13",
  },
  reference: { ar: "القانون 103.13", en: "Law 103.13", fr: "Loi 103.13" },
  url: "https://adala.justice.gov.ma",
};

/** Demo transcript shown when the chat opens (mirrors the design). */
export const chatSession: Translatable<ChatSession> = {
  intro: [
    {
      id: "intro-1",
      role: "assistant",
      label: {
        ar: "مساعدة معلوماتية",
        en: "Information assistant",
        fr: "Assistance informative",
      },
      content: {
        ar: "مرحباً بكِ. يمكننا فهم ما يحدث، أو استكشاف حقوقكِ، أو البحث عن جهة دعم. لا تشاركي اسمكِ أو عنوانكِ أو أي تفاصيل تكشف هويتكِ.",
        en: "Welcome. Together we can make sense of what is happening, explore your rights, or find a support service. Please don't share your name, your address or any details that could identify you.",
        fr: "Bienvenue. Nous pouvons ensemble comprendre ce qui se passe, explorer vos droits ou trouver une structure de soutien. Ne partagez pas votre nom, votre adresse ni aucun détail permettant de vous identifier.",
      },
    },
    {
      id: "intro-2",
      role: "user",
      content: {
        ar: "يتم تهديدي وإهانتي باستمرار. هل يمكن أن يكون هذا عنفاً؟",
        en: "I am constantly being threatened and insulted. Could this be violence?",
        fr: "Je suis constamment menacée et insultée. Est-ce que cela peut être de la violence ?",
      },
    },
    {
      id: "intro-3",
      role: "assistant",
      content: {
        ar: "أنا آسفة لأنكِ تعيشين هذا. التهديد والإهانة المتكررة قد يكونان من علامات العنف النفسي. لستِ مسؤولة عن سلوك الشخص الآخر، والتقييم القانوني يعتمد على الوقائع. هل أنتِ الآن في مكان يمكنكِ فيه القراءة بأمان؟",
        en: "I'm sorry you are going through this. Repeated threats and insults can be signs of psychological violence. You are not responsible for the other person's behaviour, and any legal assessment depends on the facts. Are you somewhere you can read safely right now?",
        fr: "Je suis désolée que vous viviez cela. Les menaces et les insultes répétées peuvent être des signes de violence psychologique. Vous n'êtes pas responsable du comportement de l'autre personne, et l'appréciation juridique dépend des faits. Êtes-vous en ce moment dans un endroit où vous pouvez lire en sécurité ?",
      },
      sources: [psychGuide, adalaLaw],
    },
    {
      id: "intro-4",
      role: "assistant",
      label: {
        ar: "خيار ممكن",
        en: "A possible option",
        fr: "Une option possible",
      },
      content: {
        ar: "إذا كان ذلك آمناً، يمكنكِ التواصل مع جهة استماع لفهم الخيارات، دون أن تكوني ملزمة باتخاذ قرار الآن. إليكِ جهة وطنية يمكنكِ الاستفسار لديها.",
        en: "If it is safe to do so, you can get in touch with a listening service to understand your options, without having to make any decision now. Here is a national service you can ask.",
        fr: "Si vous pouvez le faire en sécurité, vous pouvez contacter un service d'écoute pour comprendre vos options, sans être obligée de prendre une décision maintenant. Voici un service national auprès duquel vous pouvez vous renseigner.",
      },
      serviceIds: ["svc-unfm"],
    },
  ],
  suggestedQuestions: [
    {
      ar: "ما العلامات التي أستطيع الانتباه إليها؟",
      en: "What signs can I look out for?",
      fr: "À quels signes puis-je faire attention ?",
    },
    {
      ar: "كيف أستعد للتواصل مع مركز استماع؟",
      en: "How can I prepare to contact a listening centre?",
      fr: "Comment me préparer à contacter un centre d'écoute ?",
    },
    {
      ar: "هل توجد خريطة للتحرش في المغرب؟",
      en: "Is there a harassment map in Morocco?",
      fr: "Existe-t-il une carte du harcèlement au Maroc ?",
    },
  ],
};

interface MockReply {
  keywords: Localized<readonly string[]>;
  reply: Translatable<Omit<ChatMessage, "id" | "role">>;
}

// Canned answers used until the AI endpoint (POST /chat) is wired.
export const mockReplies: MockReply[] = [
  {
    keywords: {
      ar: ["خريطة", "الخريطة", "منطقة", "أين يحدث"],
      en: [
        "map",
        "area",
        "neighbourhood",
        "neighborhood",
        "where does it happen",
      ],
      fr: ["carte", "quartier", "zone", "où cela arrive"],
    },
    reply: {
      label: { ar: "خريطة مجهولة", en: "Anonymous map", fr: "Carte anonyme" },
      content: {
        ar: "يمكنكِ استكشاف خريطة التحرش المجهولة في أمان: تعرض مشاركات مجمّعة في مناطق تقريبية (حوالي 150 متراً) وبفئات تقريبية، دون أسماء أو عناوين أو مواقع دقيقة، ولا تظهر أي منطقة فيها أقل من 3 تقارير منشورة. الخريطة لا تحدد أماكن خطيرة، وقلة التقارير لا تعني أن المكان آمن. ويمكنكِ أيضاً المشاركة بشكل مجهول دون كشف هويتكِ.",
        en: "You can explore Amane's anonymous harassment map: it shows grouped reports in approximate areas (about 150 metres) and broad categories, without names, addresses or exact locations, and no area with fewer than 3 published reports is shown. The map does not identify dangerous places, and few reports do not mean a place is safe. You can also share a report anonymously, without revealing your identity.",
        fr: "Vous pouvez explorer la carte anonyme du harcèlement d'Amane : elle présente des signalements regroupés par zones approximatives (environ 150 mètres) et par grandes catégories, sans noms, adresses ni positions précises, et aucune zone comptant moins de 3 signalements publiés n'y apparaît. La carte n'indique pas de lieux dangereux, et un faible nombre de signalements ne signifie pas qu'un lieu est sûr. Vous pouvez aussi partager un signalement de manière anonyme, sans révéler votre identité.",
      },
      actions: [
        {
          href: "/map",
          label: {
            ar: "استكشفي الخريطة",
            en: "Explore the map",
            fr: "Explorer la carte",
          },
        },
        {
          href: "/map/report",
          label: {
            ar: "شاركي بلاغاً مجهولاً",
            en: "Share an anonymous report",
            fr: "Partager un signalement anonyme",
          },
        },
      ],
    },
  },
  {
    keywords: {
      ar: ["علامات", "العلامات", "انتباه"],
      en: ["signs", "sign", "warning", "look out"],
      fr: ["signes", "signe", "alerte", "attention"],
    },
    reply: {
      content: {
        ar: "من العلامات التي تستحق الانتباه: الإهانة أو التحقير المتكرر، التهديد، التحكم في اتصالاتكِ أو خروجكِ، وإشعاركِ بأنكِ المسؤولة دائماً. وجود علامة واحدة لا يكفي للحكم، لكنه سبب كافٍ لطلب الاستماع.",
        en: "Signs worth paying attention to include: repeated insults or belittling, threats, controlling your communications or when you go out, and making you feel that you are always to blame. A single sign is not enough to draw conclusions, but it is reason enough to reach out to someone who will listen.",
        fr: "Parmi les signes qui méritent votre attention : les insultes ou le dénigrement répétés, les menaces, le contrôle de vos communications ou de vos sorties, et le fait de vous faire sentir que vous êtes toujours responsable. Un seul signe ne suffit pas pour conclure, mais c'est une raison suffisante pour chercher une écoute.",
      },
      sources: [psychGuide],
    },
  },
  {
    keywords: {
      ar: ["مركز", "استماع", "أستعد", "التواصل"],
      en: ["centre", "center", "listening", "prepare", "contact", "helpline"],
      fr: ["centre", "écoute", "préparer", "contacter", "contact"],
    },
    reply: {
      label: {
        ar: "خيار ممكن",
        en: "A possible option",
        fr: "Une option possible",
      },
      content: {
        ar: "قبل التواصل، اختاري وقتاً وجهازاً آمنين. يمكنكِ تحضير أسئلتكِ مسبقاً، والسؤال عن السرية في بداية المكالمة. لا يلزمكِ سرد كل التفاصيل من البداية.",
        en: "Before getting in touch, choose a safe time and a safe device. You can prepare your questions in advance and ask about confidentiality at the start of the call. You don't have to share every detail right away.",
        fr: "Avant de prendre contact, choisissez un moment et un appareil sûrs. Vous pouvez préparer vos questions à l'avance et vous renseigner sur la confidentialité au début de l'appel. Vous n'êtes pas obligée de tout raconter dès le départ.",
      },
      serviceIds: ["svc-unfm"],
    },
  },
  {
    keywords: {
      ar: ["شكاية", "قانون", "حق", "حقوق", "تبليغ"],
      en: ["complaint", "law", "legal", "rights", "report"],
      fr: [
        "plainte",
        "la loi",
        "juridique",
        "droits",
        "signaler",
        "signalement",
      ],
    },
    reply: {
      content: {
        ar: "يمكن طلب التوجيه حول تقديم شكاية لدى النيابة العامة أو الشرطة أو الدرك، كما يمكن لخلايا التكفل بالنساء الاستقبال والتوجيه. الشروط تختلف حسب الحالة، وهذه معلومة للتوعية وليست استشارة قانونية.",
        en: "You can ask for guidance on filing a complaint with the public prosecutor, the police or the gendarmerie, and the women's support units can also receive and guide you. Conditions vary from case to case; this is general awareness information, not legal advice.",
        fr: "Vous pouvez demander à être orientée pour déposer une plainte auprès du parquet, de la police ou de la gendarmerie ; les cellules de prise en charge des femmes peuvent aussi vous accueillir et vous orienter. Les conditions varient selon les situations ; il s'agit d'une information de sensibilisation et non d'un conseil juridique.",
      },
      sources: [adalaLaw],
    },
  },
];

export const fallbackReply: Translatable<Omit<ChatMessage, "id" | "role">> = {
  content: {
    ar: "شكراً لسؤالكِ. هذه جلسة توضيحية بإجابات محدودة. يمكنكِ استكشاف أدلة أشكال العنف أو صفحة حقوقي، أو التواصل مع جهة استماع لفهم خياراتكِ.",
    en: "Thank you for your question. This is a demo session with limited answers. You can explore the guides on forms of violence or the My rights page, or contact a listening service to understand your options.",
    fr: "Merci pour votre question. Il s'agit d'une session de démonstration aux réponses limitées. Vous pouvez consulter les guides sur les formes de violence ou la page Mes droits, ou contacter un service d'écoute pour comprendre vos options.",
  },
};
