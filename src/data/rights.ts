import type { Localized, Translatable } from "@/lib/i18n";
import type { LegalSource, RightTopic } from "@/types";

// PLACEHOLDER – simplified explanations drafted for the prototype. They require
// legal review before publication (lastReviewedAt is intentionally undefined).

const ADALA_URL = "https://adala.justice.gov.ma";

const law = (reference: Localized): Translatable<LegalSource> => ({
  label: {
    ar: "وزارة العدل — بوابة عدالة",
    en: "Ministry of Justice — Adala portal",
    fr: "Ministère de la Justice — portail Adala",
  },
  reference,
  url: ADALA_URL,
});

const law10313Source: Localized = {
  ar: "المصدر: القانون 103.13",
  en: "Source: Law 103.13",
  fr: "Source : Loi 103.13",
};

export const rightTopics: Translatable<RightTopic>[] = [
  {
    id: "rt-1",
    slug: "what-the-law-covers",
    order: 1,
    category: { ar: "التعريف", en: "Definition", fr: "Définition" },
    title: {
      ar: "ما الذي يشمله القانون؟",
      en: "What does the law cover?",
      fr: "Que couvre la loi ?",
    },
    summary: {
      ar: "يعرّف القانون 103.13 أشكالاً من العنف ضد النساء، منها الجسدي والنفسي والجنسي والاقتصادي. فهم التعريف لا يغني عن تقييم الحالة.",
      en: "Law 103.13 defines several forms of violence against women, including physical, psychological, sexual and economic violence. Understanding the definition does not replace an assessment of your situation.",
      fr: "La loi 103.13 définit plusieurs formes de violence à l’égard des femmes, notamment physique, psychologique, sexuelle et économique. Comprendre la définition ne remplace pas l’évaluation de votre situation.",
    },
    body: [
      {
        ar: "يعتبر القانون 103.13 أن العنف ضد المرأة هو كل فعل مادي أو معنوي أو امتناع أساسه التمييز بسبب الجنس، يترتب عليه ضرر جسدي أو نفسي أو جنسي أو اقتصادي.",
        en: "Law 103.13 defines violence against women as any act, physical or moral, or any omission, based on gender discrimination that causes physical, psychological, sexual or economic harm.",
        fr: "La loi 103.13 considère comme violence à l’égard des femmes tout acte matériel ou moral, ou toute abstention, fondé sur la discrimination liée au sexe et entraînant un préjudice physique, psychologique, sexuel ou économique.",
      },
      {
        ar: "هذا يعني أن الأذى لا يقتصر على الضرب. التهديد، والإهانة، والحرمان من الموارد قد تدخل أيضاً في نطاق القانون حسب الوقائع.",
        en: "This means harm is not limited to physical blows. Threats, insults and being deprived of resources may also fall within the scope of the law, depending on the facts.",
        fr: "Cela signifie que le préjudice ne se limite pas aux coups. Les menaces, les insultes et la privation de ressources peuvent aussi relever de la loi, selon les faits.",
      },
      {
        ar: "التعريف يساعدكِ على تسمية ما تعيشينه، لكن التكييف القانوني لكل حالة يحتاج إلى مختصة أو مختص.",
        en: "The definition can help you put a name to what you are going through, but the legal qualification of each situation requires a professional.",
        fr: "La définition vous aide à nommer ce que vous vivez, mais la qualification juridique de chaque situation nécessite l’avis d’une ou d’un spécialiste.",
      },
    ],
    source: law({
      ar: "المادة 1 • قانون 103.13",
      en: "Article 1 • Law 103.13",
      fr: "Article 1 • Loi 103.13",
    }),
  },
  {
    id: "rt-2",
    slug: "harassment",
    order: 2,
    category: { ar: "التحرش", en: "Harassment", fr: "Harcèlement" },
    title: {
      ar: "التحرش ليس أمراً عادياً",
      en: "Harassment is not normal",
      fr: "Le harcèlement n’est pas normal",
    },
    summary: {
      ar: "يتضمن الإطار القانوني أحكاماً بشأن التحرش الجنسي، بما فيه بعض الأفعال عبر الوسائل الإلكترونية. تختلف الشروط حسب الوقائع.",
      en: "The legal framework includes provisions on sexual harassment, including some acts committed through electronic means. The conditions vary depending on the facts.",
      fr: "Le cadre juridique comporte des dispositions relatives au harcèlement sexuel, y compris certains actes commis par voie électronique. Les conditions varient selon les faits.",
    },
    body: [
      {
        ar: "أدرج القانون 103.13 أحكاماً تجرّم التحرش الجنسي في الفضاءات العمومية، وعبر الرسائل المكتوبة أو الهاتفية أو الإلكترونية أو الصور.",
        en: "Law 103.13 introduced provisions criminalising sexual harassment in public spaces, as well as through written, telephone or electronic messages, or images.",
        fr: "La loi 103.13 a introduit des dispositions incriminant le harcèlement sexuel dans les espaces publics, ainsi que par messages écrits, téléphoniques ou électroniques, ou par images.",
      },
      {
        ar: "تُشدَّد العقوبة في بعض الحالات، مثلاً عندما يكون الفاعل زميلاً في العمل أو شخصاً له سلطة على الضحية.",
        en: "Penalties are increased in some cases, for example when the perpetrator is a work colleague or someone with authority over the victim.",
        fr: "La peine est aggravée dans certains cas, par exemple lorsque l’auteur est un collègue de travail ou une personne ayant autorité sur la victime.",
      },
    ],
    steps: [
      {
        ar: "دوّني ما حدث: التاريخ، المكان، والشهود إن وُجدوا.",
        en: "Write down what happened: the date, the place, and any witnesses.",
        fr: "Notez ce qui s’est passé : la date, le lieu et les témoins éventuels.",
      },
      {
        ar: "احتفظي بالرسائل أو لقطات الشاشة في مكان آمن.",
        en: "Keep messages or screenshots in a safe place.",
        fr: "Conservez les messages ou les captures d’écran en lieu sûr.",
      },
      {
        ar: "استفسري لدى جهة استماع أو خلية تكفل عن إمكانية تقديم شكاية.",
        en: "Ask a listening service or a support unit about the possibility of filing a complaint.",
        fr: "Renseignez-vous auprès d’un service d’écoute ou d’une cellule de prise en charge sur la possibilité de porter plainte.",
      },
    ],
    source: law(law10313Source),
  },
  {
    id: "rt-3",
    slug: "privacy",
    order: 3,
    category: { ar: "الخصوصية", en: "Privacy", fr: "Vie privée" },
    title: {
      ar: "حماية الحياة الخاصة",
      en: "Protecting your private life",
      fr: "Protection de la vie privée",
    },
    summary: {
      ar: "قد يكون تسجيل أو نشر محتوى خاص دون موافقة مشمولاً بأحكام جنائية. اسألي مختصاً عن القواعد المنطبقة على حالتكِ.",
      en: "Recording or sharing private content without consent may be covered by criminal provisions. Ask a professional about the rules that apply to your situation.",
      fr: "Enregistrer ou diffuser un contenu privé sans consentement peut relever de dispositions pénales. Interrogez un spécialiste sur les règles applicables à votre situation.",
    },
    body: [
      {
        ar: "أضاف القانون 103.13 إلى القانون الجنائي أحكاماً تتعلق بالتقاط أو تسجيل أو بث أقوال أو صور شخص دون موافقته.",
        en: "Law 103.13 added provisions to the Penal Code on capturing, recording or broadcasting a person’s words or images without their consent.",
        fr: "La loi 103.13 a ajouté au Code pénal des dispositions relatives à la captation, l’enregistrement ou la diffusion des propos ou des images d’une personne sans son consentement.",
      },
      {
        ar: "كما يشمل ذلك في بعض الحالات تركيب أو نشر ادعاءات أو وقائع كاذبة بقصد المس بالحياة الخاصة أو التشهير.",
        en: "In some cases, this also covers fabricating or spreading false allegations or facts with the intent to violate someone’s private life or defame them.",
        fr: "Dans certains cas, cela couvre aussi le montage ou la diffusion d’allégations ou de faits mensongers dans le but de porter atteinte à la vie privée ou de diffamer.",
      },
    ],
    steps: [
      {
        ar: "لا تحذفي الأدلة إذا كان الاحتفاظ بها آمناً.",
        en: "Don’t delete evidence if it is safe to keep it.",
        fr: "Ne supprimez pas les preuves s’il est sans danger de les conserver.",
      },
      {
        ar: "اطلبي من المنصة حذف المحتوى عبر أدوات الإبلاغ المتاحة.",
        en: "Ask the platform to remove the content using its reporting tools.",
        fr: "Demandez à la plateforme de supprimer le contenu via les outils de signalement disponibles.",
      },
      {
        ar: "استشيري مختصة أو مختصاً حول الخيارات القانونية.",
        en: "Consult a professional about your legal options.",
        fr: "Consultez une ou un spécialiste sur les options juridiques.",
      },
    ],
    source: law({
      ar: "القانون الجنائي • تعديلات 103.13",
      en: "Penal Code • Law 103.13 amendments",
      fr: "Code pénal • Modifications de la loi 103.13",
    }),
  },
  {
    id: "rt-4",
    slug: "filing-a-complaint",
    order: 4,
    category: { ar: "التبليغ", en: "Reporting", fr: "Signalement" },
    title: {
      ar: "كيف أفهم خيار الشكاية؟",
      en: "Understanding the option of filing a complaint",
      fr: "Comprendre l’option de la plainte",
    },
    summary: {
      ar: "يمكن طلب التوجيه حول تقديم شكاية لدى الجهات المختصة. الشروط والوثائق والمسار تختلف باختلاف الحالة.",
      en: "You can ask for guidance on filing a complaint with the competent authorities. The conditions, documents and process vary from case to case.",
      fr: "Vous pouvez demander à être orientée pour déposer une plainte auprès des autorités compétentes. Les conditions, les documents et la procédure varient selon les cas.",
    },
    body: [
      {
        ar: "يمكن تقديم شكاية لدى النيابة العامة أو لدى الشرطة أو الدرك الملكي. خلايا التكفل بالنساء يمكنها الاستقبال والتوجيه.",
        en: "A complaint can be filed with the Public Prosecutor’s Office, the police or the Royal Gendarmerie. Support units for women can receive you and guide you.",
        fr: "Une plainte peut être déposée auprès du Ministère public, de la police ou de la Gendarmerie royale. Les cellules de prise en charge des femmes peuvent vous accueillir et vous orienter.",
      },
      {
        ar: "تقديم الشكاية قرار شخصي. يمكنكِ أولاً طلب المعلومة دون الالتزام بأي خطوة.",
        en: "Filing a complaint is a personal decision. You can first ask for information without committing to any step.",
        fr: "Porter plainte est une décision personnelle. Vous pouvez d’abord vous informer sans vous engager dans aucune démarche.",
      },
    ],
    steps: [
      {
        ar: "حددي الجهة الأقرب والأكثر أماناً بالنسبة لكِ.",
        en: "Identify the nearest and safest place for you.",
        fr: "Repérez l’instance la plus proche et la plus sûre pour vous.",
      },
      {
        ar: "جهّزي ما هو متاح من وثائق دون تعريض نفسكِ للخطر.",
        en: "Gather whatever documents are available without putting yourself at risk.",
        fr: "Rassemblez les documents disponibles sans vous mettre en danger.",
      },
      {
        ar: "اسألي عن رقم الشكاية وطريقة تتبعها.",
        en: "Ask for the complaint number and how to follow up on it.",
        fr: "Demandez le numéro de la plainte et la manière d’en assurer le suivi.",
      },
    ],
    source: {
      label: {
        ar: "وزارة العدل",
        en: "Ministry of Justice",
        fr: "Ministère de la Justice",
      },
      reference: {
        ar: "المصدر: وزارة العدل",
        en: "Source: Ministry of Justice",
        fr: "Source : Ministère de la Justice",
      },
      url: ADALA_URL,
    },
  },
  {
    id: "rt-5",
    slug: "support-units",
    order: 5,
    category: { ar: "التكفل", en: "Support", fr: "Prise en charge" },
    title: {
      ar: "خلايا مخصصة للمواكبة",
      en: "Dedicated support units",
      fr: "Des cellules dédiées à l’accompagnement",
    },
    summary: {
      ar: "ينص القانون على خلايا للتكفل بالنساء ضحايا العنف لدى قطاعات معنية، للمساعدة في الاستقبال والتوجيه والمواكبة.",
      en: "The law provides for units supporting women victims of violence within the relevant sectors, to help with reception, guidance and accompaniment.",
      fr: "La loi prévoit des cellules de prise en charge des femmes victimes de violence au sein des secteurs concernés, pour aider à l’accueil, à l’orientation et à l’accompagnement.",
    },
    body: [
      {
        ar: "نص القانون 103.13 على إحداث خلايا للتكفل بالنساء ضحايا العنف بالمحاكم وبالمصالح المركزية واللاممركزة لعدد من القطاعات، ومنها الصحة والأمن الوطني والدرك الملكي.",
        en: "Law 103.13 provides for the creation of units supporting women victims of violence in the courts and in the central and decentralised services of several sectors, including health, the National Security services and the Royal Gendarmerie.",
        fr: "La loi 103.13 prévoit la création de cellules de prise en charge des femmes victimes de violence au sein des tribunaux et des services centraux et déconcentrés de plusieurs secteurs, dont la santé, la Sûreté nationale et la Gendarmerie royale.",
      },
      {
        ar: "تقوم هذه الخلايا بالاستقبال والاستماع والتوجيه والمواكبة.",
        en: "These units provide reception, listening, guidance and accompaniment.",
        fr: "Ces cellules assurent l’accueil, l’écoute, l’orientation et l’accompagnement.",
      },
    ],
    source: law(law10313Source),
  },
  {
    id: "rt-6",
    slug: "protection-measures",
    order: 6,
    category: { ar: "الحماية", en: "Protection", fr: "Protection" },
    title: {
      ar: "هل توجد تدابير للحماية؟",
      en: "Are there protection measures?",
      fr: "Existe-t-il des mesures de protection ?",
    },
    summary: {
      ar: "قد تُتخذ تدابير وفق الشروط والإجراءات القانونية. ليست تلقائية؛ تساعدكِ المواكبة القانونية على فهم ما يمكن طلبه.",
      en: "Measures may be taken under the legal conditions and procedures. They are not automatic; legal support can help you understand what you can request.",
      fr: "Des mesures peuvent être prises selon les conditions et procédures légales. Elles ne sont pas automatiques ; un accompagnement juridique vous aide à comprendre ce que vous pouvez demander.",
    },
    body: [
      {
        ar: "يتضمن القانون تدابير حمائية يمكن أن تأمر بها الجهات القضائية، مثل منع الشخص المعتدي من الاقتراب من الضحية أو التواصل معها.",
        en: "The law includes protective measures that the judicial authorities can order, such as prohibiting the aggressor from approaching or contacting the victim.",
        fr: "La loi prévoit des mesures de protection que les autorités judiciaires peuvent ordonner, comme l’interdiction pour l’agresseur de s’approcher de la victime ou d’entrer en contact avec elle.",
      },
      {
        ar: "هذه التدابير تخضع لشروط وإجراءات، ويُستحسن طلب المواكبة لفهم ما يناسب وضعكِ.",
        en: "These measures are subject to conditions and procedures, so it is a good idea to seek support to understand what suits your situation.",
        fr: "Ces mesures sont soumises à des conditions et à des procédures ; il est conseillé de demander un accompagnement pour comprendre ce qui convient à votre situation.",
      },
    ],
    source: law(law10313Source),
  },
];

export const legalReferenceLinks = [
  { label: "adala.justice.gov.ma", url: ADALA_URL },
  { label: "sgg.gov.ma", url: "https://www.sgg.gov.ma" },
];
