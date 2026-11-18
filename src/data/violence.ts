import type { Translatable } from "@/lib/i18n";
import type { LegalSource, ViolenceType } from "@/types";

// PLACEHOLDER – all guide content below is a draft and must be reviewed by a
// specialist before publication (lastReviewedAt is intentionally undefined).

const adalaLabel = {
  ar: "وزارة العدل — بوابة عدالة",
  en: "Ministry of Justice — Adala portal",
  fr: "Ministère de la Justice — portail Adala",
};

const law10313: Translatable<LegalSource> = {
  label: adalaLabel,
  reference: {
    ar: "القانون رقم 103.13، ولا سيما تعريف العنف في المادة الأولى.",
    en: "Law No. 103.13, in particular the definition of violence in Article 1.",
    fr: "Loi n° 103.13, notamment la définition de la violence à l’article premier.",
  },
  url: "https://adala.justice.gov.ma",
};

export const violenceTypes: Translatable<ViolenceType>[] = [
  {
    id: "vt-1",
    slug: "psychological-verbal",
    order: 1,
    category: { ar: "نفسي ولفظي", en: "Psychological", fr: "Psychologique" },
    title: {
      ar: "العنف النفسي واللفظي",
      en: "Psychological and verbal violence",
      fr: "Violence psychologique et verbale",
    },
    summary: {
      ar: "التقليل من قيمتكِ، الإهانة، التهديد أو عزلُكِ عن محيطكِ. قد يكون الأذى غير مرئي، لكنه يستحق الانتباه.",
      en: "Being belittled, insulted, threatened or cut off from the people around you. The harm may be invisible, but it deserves attention.",
      fr: "Être dévalorisée, insultée, menacée ou isolée de votre entourage. Le préjudice peut être invisible, mais il mérite qu’on y prête attention.",
    },
    headline: {
      lines: [
        {
          ar: "قد لا يُرى الأذى.",
          en: "The harm may not be seen.",
          fr: "La blessure ne se voit pas toujours.",
        },
        {
          ar: "لكن إحساسكِ مهم.",
          en: "But your feelings matter.",
          fr: "Mais votre ressenti compte.",
        },
      ],
      highlight: { ar: "مهم", en: "matter", fr: "compte" },
    },
    lead: {
      ar: "العنف النفسي واللفظي — فهم العلامات، ومعرفة الخيارات دون لوم أو أحكام.",
      en: "Psychological and verbal violence — understanding the signs and knowing your options, without blame or judgement.",
      fr: "Violence psychologique et verbale — comprendre les signes et connaître vos options, sans reproche ni jugement.",
    },
    readingMinutes: 5,
    definition: {
      ar: "قد يشمل الإهانة أو التهديد أو التخويف أو سلوكاً متكرراً يهدف إلى التحكم فيكِ أو التقليل من قيمتكِ. ليس وجود إصابة جسدية شرطاً كي تأخذي ما تشعرين به بجدية.",
      en: "It can include insults, threats, intimidation or repeated behaviour aimed at controlling you or making you feel worthless. You don’t need a physical injury to take what you feel seriously.",
      fr: "Elle peut prendre la forme d’insultes, de menaces, d’intimidation ou de comportements répétés visant à vous contrôler ou à vous dévaloriser. Nul besoin d’une blessure physique pour prendre au sérieux ce que vous ressentez.",
    },
    warningSignsIntro: {
      ar: "قد تظهر واحدة أو أكثر من هذه العلامات:",
      en: "One or more of these signs may appear:",
      fr: "Un ou plusieurs de ces signes peuvent apparaître :",
    },
    warningSigns: [
      {
        ar: "إهانتكِ أو تحقيركِ بشكل متكرر، وحدكِ أو أمام الآخرين.",
        en: "Being repeatedly insulted or humiliated, in private or in front of others.",
        fr: "Être insultée ou rabaissée de façon répétée, en privé ou devant d’autres personnes.",
      },
      {
        ar: "تهديدكِ، أو التحكم في اتصالاتكِ وخروجكِ وعلاقاتكِ.",
        en: "Being threatened, or having your communications, outings and relationships controlled.",
        fr: "Être menacée, ou voir vos communications, vos sorties et vos relations contrôlées.",
      },
      {
        ar: "إشعاركِ بأنكِ المسؤولة دائماً، أو دفعكِ للخوف من التعبير عن رأيكِ.",
        en: "Being made to feel that you are always to blame, or afraid to express your opinion.",
        fr: "Être amenée à vous sentir toujours responsable, ou à craindre d’exprimer votre avis.",
      },
    ],
    example: {
      ar: "مثال توضيحي متخيّل: شابة يهددها شريكها كلما أرادت زيارة عائلتها، ويهينها أمام الآخرين. هذا السلوك قد يشير إلى عنف نفسي؛ التقييم القانوني يحتاج إلى دراسة الوقائع.",
      en: "Fictional example: a young woman’s partner threatens her whenever she wants to visit her family, and insults her in front of others. This behaviour may indicate psychological violence; a legal assessment requires examining the facts.",
      fr: "Exemple fictif : une jeune femme est menacée par son partenaire chaque fois qu’elle veut rendre visite à sa famille, et il l’insulte devant les autres. Ce comportement peut relever de la violence psychologique ; une évaluation juridique nécessite l’examen des faits.",
    },
    whatToDoIntro: {
      ar: "اختاري الخطوة الأقل خطراً والأكثر ملاءمة لوضعكِ. لستِ ملزمة باتخاذ كل الخطوات دفعة واحدة.",
      en: "Choose the step that is least risky and best suited to your situation. You don’t have to take every step at once.",
      fr: "Choisissez la démarche la moins risquée et la plus adaptée à votre situation. Vous n’êtes pas obligée de tout faire en même temps.",
    },
    whatToDo: [
      {
        ar: "تحدثي إلى شخص موثوق أو جهة استماع إذا كان ذلك آمناً.",
        en: "Talk to someone you trust or a listening service, if it is safe to do so.",
        fr: "Parlez-en à une personne de confiance ou à un service d’écoute, si cela est sans danger.",
      },
      {
        ar: "احتفظي بما قد يفيدكِ من رسائل أو تواريخ فقط إذا لم يعرّضكِ ذلك للخطر.",
        en: "Keep messages or dates that may help you, but only if doing so does not put you at risk.",
        fr: "Conservez les messages ou les dates qui pourraient vous être utiles, uniquement si cela ne vous met pas en danger.",
      },
      {
        ar: "اطلبي توجيهاً من مختصة أو مختص لفهم الخيارات القانونية المتاحة.",
        en: "Ask a professional for guidance to understand the legal options available to you.",
        fr: "Demandez conseil à une ou un spécialiste pour comprendre les options juridiques qui s’offrent à vous.",
      },
    ],
    reminder: {
      ar: "ما يحدث ليس خطأكِ. لا تحتاجين إلى إثبات كل شيء كي تطلبي الاستماع أو المعلومة.",
      en: "What is happening is not your fault. You don’t need to prove everything to ask to be heard or to get information.",
      fr: "Ce qui se passe n’est pas de votre faute. Vous n’avez pas besoin de tout prouver pour demander une écoute ou une information.",
    },
    source: law10313,
  },
  {
    id: "vt-2",
    slug: "digital",
    order: 2,
    category: { ar: "رقمي", en: "Digital", fr: "Numérique" },
    title: {
      ar: "العنف الرقمي",
      en: "Digital violence",
      fr: "Violence numérique",
    },
    summary: {
      ar: "مراقبة الهاتف، التهديد بنشر الصور أو رسائل متكررة غير مرغوب فيها. سلامتكِ الرقمية جزء من سلامتكِ.",
      en: "Phone monitoring, threats to share photos, or repeated unwanted messages. Your digital safety is part of your safety.",
      fr: "Surveillance du téléphone, menaces de diffuser des photos ou messages répétés non désirés. Votre sécurité numérique fait partie de votre sécurité.",
    },
    headline: {
      lines: [
        {
          ar: "شاشتكِ مساحتكِ.",
          en: "Your screen is your space.",
          fr: "Votre écran est votre espace.",
        },
        {
          ar: "وسلامتكِ الرقمية حق.",
          en: "And digital safety is your right.",
          fr: "Et votre sécurité numérique est un droit.",
        },
      ],
      highlight: { ar: "حق", en: "right", fr: "droit" },
    },
    lead: {
      ar: "العنف الرقمي — التعرّف على المراقبة والابتزاز والتحرش عبر الإنترنت، ومعرفة الخطوات الممكنة.",
      en: "Digital violence — recognising online surveillance, blackmail and harassment, and knowing the possible steps.",
      fr: "Violence numérique — reconnaître la surveillance, le chantage et le harcèlement en ligne, et connaître les démarches possibles.",
    },
    readingMinutes: 6,
    definition: {
      ar: "يشمل كل سلوك يستعمل الهاتف أو الإنترنت أو وسائل التواصل لإيذائكِ أو مراقبتكِ أو تهديدكِ أو التحكم فيكِ، مثل نشر صور أو معلومات خاصة دون موافقتكِ.",
      en: "It covers any behaviour that uses a phone, the internet or social media to harm, monitor, threaten or control you, such as sharing private photos or information without your consent.",
      fr: "Elle englobe tout comportement utilisant le téléphone, Internet ou les réseaux sociaux pour vous nuire, vous surveiller, vous menacer ou vous contrôler, comme la diffusion de photos ou d’informations privées sans votre consentement.",
    },
    warningSignsIntro: {
      ar: "انتبهي إذا لاحظتِ مثلاً:",
      en: "Be alert if, for example, you notice:",
      fr: "Soyez attentive si vous remarquez par exemple :",
    },
    warningSigns: [
      {
        ar: "طلب كلمات السر أو تفقد هاتفكِ ورسائلكِ دون موافقتكِ.",
        en: "Demands for your passwords, or someone checking your phone and messages without your consent.",
        fr: "Des demandes de mots de passe, ou la consultation de votre téléphone et de vos messages sans votre consentement.",
      },
      {
        ar: "التهديد بنشر صور أو محادثات خاصة، أو طلب مال أو صور مقابل عدم نشرها.",
        en: "Threats to share private photos or conversations, or demands for money or photos in exchange for not sharing them.",
        fr: "Des menaces de diffuser des photos ou des conversations privées, ou des demandes d’argent ou de photos en échange de leur non-diffusion.",
      },
      {
        ar: "رسائل أو حسابات مزيفة تلاحقكِ رغم طلبكِ التوقف.",
        en: "Messages or fake accounts that keep following you even though you have asked them to stop.",
        fr: "Des messages ou de faux comptes qui vous poursuivent alors que vous avez demandé que cela cesse.",
      },
    ],
    example: {
      ar: "مثال توضيحي متخيّل: طالبة يتوصل إليها شخص من حساب مجهول بصور خاصة ويطالبها بالمال. هذا قد يشكل ابتزازاً إلكترونياً؛ التكييف القانوني يتوقف على تفاصيل الحالة.",
      en: "Fictional example: a student is contacted from an anonymous account by someone holding private photos of her, who demands money. This may amount to online blackmail; the legal qualification depends on the details of the case.",
      fr: "Exemple fictif : une étudiante est contactée depuis un compte anonyme par une personne détenant des photos privées d’elle, qui lui réclame de l’argent. Cela peut constituer un chantage en ligne ; la qualification juridique dépend des détails de la situation.",
    },
    whatToDoIntro: {
      ar: "سلامتكِ أولاً. بعض الخطوات التقنية قد تنبّه الشخص الآخر، فاختاري ما هو آمن لكِ.",
      en: "Your safety comes first. Some technical steps may alert the other person, so choose what is safe for you.",
      fr: "Votre sécurité d’abord. Certaines démarches techniques peuvent alerter l’autre personne : choisissez ce qui est sûr pour vous.",
    },
    whatToDo: [
      {
        ar: "لا تستجيبي للابتزاز، واطلبي المساعدة من جهة استماع أو شخص موثوق.",
        en: "Don’t give in to blackmail, and ask a listening service or someone you trust for help.",
        fr: "Ne cédez pas au chantage, et demandez de l’aide à un service d’écoute ou à une personne de confiance.",
      },
      {
        ar: "احتفظي بلقطات شاشة وروابط وتواريخ في مكان آمن إذا أمكن ذلك دون خطر.",
        en: "Keep screenshots, links and dates in a safe place, if you can do so without risk.",
        fr: "Conservez des captures d’écran, des liens et des dates en lieu sûr, si cela est possible sans danger.",
      },
      {
        ar: "راجعي إعدادات الخصوصية وكلمات السر من جهاز موثوق.",
        en: "Review your privacy settings and passwords from a device you trust.",
        fr: "Vérifiez vos paramètres de confidentialité et vos mots de passe depuis un appareil de confiance.",
      },
    ],
    reminder: {
      ar: "نشر صوركِ أو ابتزازكِ مسؤولية من يقوم به، وليس خطأكِ لأنكِ وثقتِ بأحد.",
      en: "Sharing your photos or blackmailing you is the responsibility of the person doing it. Trusting someone is not your fault.",
      fr: "La diffusion de vos photos ou le chantage relèvent de la responsabilité de leur auteur. Avoir fait confiance à quelqu’un n’est pas une faute.",
    },
    source: {
      label: adalaLabel,
      reference: {
        ar: "القانون الجنائي كما تم تعديله بالقانون رقم 103.13.",
        en: "Penal Code as amended by Law No. 103.13.",
        fr: "Code pénal tel que modifié par la loi n° 103.13.",
      },
      url: "https://adala.justice.gov.ma",
    },
  },
  {
    id: "vt-3",
    slug: "harassment",
    order: 3,
    category: { ar: "تحرّش", en: "Harassment", fr: "Harcèlement" },
    title: { ar: "التحرش", en: "Harassment", fr: "Le harcèlement" },
    summary: {
      ar: "أقوال أو تصرفات ذات طابع جنسي غير مرغوب فيها، في الفضاء العام أو العمل أو عبر الوسائل الرقمية.",
      en: "Unwanted words or behaviour of a sexual nature, in public spaces, at work or through digital means.",
      fr: "Des propos ou comportements à caractère sexuel non désirés, dans l’espace public, au travail ou par voie numérique.",
    },
    headline: {
      lines: [
        {
          ar: "ليس أمراً عادياً.",
          en: "It isn’t acceptable.",
          fr: "Ce n’est pas normal.",
        },
        {
          ar: "ولكِ أن تقولي لا.",
          en: "And you can say no.",
          fr: "Et vous pouvez dire non.",
        },
      ],
      highlight: { ar: "لا", en: "no", fr: "non" },
    },
    lead: {
      ar: "التحرش — في الشارع أو العمل أو عبر الإنترنت، كيف تتعرّفين عليه وما هي خياراتكِ.",
      en: "Harassment — on the street, at work or online: how to recognise it and what your options are.",
      fr: "Le harcèlement — dans la rue, au travail ou en ligne : comment le reconnaître et quelles sont vos options.",
    },
    readingMinutes: 5,
    definition: {
      ar: "التحرش هو كل قول أو فعل أو إشارة ذات طابع جنسي أو لأغراض جنسية لا ترغبين فيها، سواء في الفضاء العام أو في العمل أو عبر الرسائل والوسائل الإلكترونية.",
      en: "Harassment is any unwanted word, act or gesture of a sexual nature or with a sexual purpose, whether in public spaces, at work or through messages and electronic means.",
      fr: "Le harcèlement désigne tout propos, acte ou geste à caractère sexuel ou à des fins sexuelles que vous ne souhaitez pas, que ce soit dans l’espace public, au travail ou par messages et moyens électroniques.",
    },
    warningSignsIntro: {
      ar: "من الأمثلة الشائعة:",
      en: "Common examples include:",
      fr: "Exemples courants :",
    },
    warningSigns: [
      {
        ar: "تعليقات أو إيحاءات جنسية متكررة رغم انزعاجكِ.",
        en: "Repeated sexual comments or innuendo, even though they make you uncomfortable.",
        fr: "Des commentaires ou sous-entendus sexuels répétés malgré votre gêne.",
      },
      {
        ar: "ملاحقتكِ في الشارع أو في وسائل النقل أو عبر الرسائل.",
        en: "Being followed in the street, on public transport or through messages.",
        fr: "Être suivie dans la rue, dans les transports ou par messages.",
      },
      {
        ar: "استغلال سلطة في العمل أو الدراسة للضغط عليكِ.",
        en: "Someone using their authority at work or in your studies to pressure you.",
        fr: "L’abus d’une position d’autorité au travail ou dans les études pour faire pression sur vous.",
      },
    ],
    example: {
      ar: "مثال توضيحي متخيّل: موظفة يرسل لها مسؤولها رسائل ذات طابع جنسي ويلمّح إلى أن ترقيتها مرتبطة بالرد. هذا السلوك قد يدخل في التحرش؛ التقييم يحتاج إلى دراسة الوقائع.",
      en: "Fictional example: an employee’s manager sends her messages of a sexual nature and hints that her promotion depends on her reply. This behaviour may amount to harassment; an assessment requires examining the facts.",
      fr: "Exemple fictif : une employée reçoit de son supérieur des messages à caractère sexuel, qui laisse entendre que sa promotion dépend de sa réponse. Ce comportement peut relever du harcèlement ; une évaluation nécessite l’examen des faits.",
    },
    whatToDoIntro: {
      ar: "يمكنكِ اختيار ما يناسبكِ، خطوة بخطوة:",
      en: "You can choose what suits you, step by step:",
      fr: "Vous pouvez choisir ce qui vous convient, étape par étape :",
    },
    whatToDo: [
      {
        ar: "ابتعدي عن الموقف إذا استطعتِ، واطلبي مساعدة من حولكِ إذا شعرتِ بالخطر.",
        en: "Move away from the situation if you can, and ask people around you for help if you feel in danger.",
        fr: "Éloignez-vous de la situation si vous le pouvez, et demandez de l’aide autour de vous si vous vous sentez en danger.",
      },
      {
        ar: "دوّني التواريخ والأماكن وأسماء الشهود إن وُجدوا.",
        en: "Note down dates, places and the names of any witnesses.",
        fr: "Notez les dates, les lieux et les noms des éventuels témoins.",
      },
      {
        ar: "تحدثي إلى جهة استماع أو اطلبي توجيهاً حول إمكانية تقديم شكاية.",
        en: "Talk to a listening service or ask for guidance about filing a complaint.",
        fr: "Parlez-en à un service d’écoute ou demandez conseil sur la possibilité de porter plainte.",
      },
    ],
    reminder: {
      ar: "لباسكِ أو مكان وجودكِ لا يبرر التحرش. المسؤولية على من يقوم به.",
      en: "What you wear or where you are never justifies harassment. The responsibility lies with the harasser.",
      fr: "Votre tenue ou l’endroit où vous vous trouvez ne justifient pas le harcèlement. La responsabilité incombe à son auteur.",
    },
    source: {
      label: adalaLabel,
      reference: {
        ar: "القانون رقم 103.13 والقانون الجنائي.",
        en: "Law No. 103.13 and the Penal Code.",
        fr: "Loi n° 103.13 et Code pénal.",
      },
      url: "https://adala.justice.gov.ma",
    },
  },
  {
    id: "vt-4",
    slug: "stereotypes-discrimination",
    order: 4,
    category: { ar: "تمييز", en: "Discrimination", fr: "Discrimination" },
    title: {
      ar: "الصور النمطية والتمييز",
      en: "Stereotypes and discrimination",
      fr: "Stéréotypes et discrimination",
    },
    summary: {
      ar: "أحكام أو ممارسات تقلل من فرصكِ بسبب كونكِ امرأة. نفهم أثرها، ونميّز بين التوعية والتكييف القانوني.",
      en: "Judgements or practices that limit your opportunities because you are a woman. We look at their impact, and distinguish between awareness and legal qualification.",
      fr: "Des préjugés ou pratiques qui réduisent vos chances parce que vous êtes une femme. Nous en comprenons l’impact, en distinguant la sensibilisation de la qualification juridique.",
    },
    headline: {
      lines: [
        {
          ar: "كونكِ امرأة",
          en: "Being a woman",
          fr: "Être une femme",
        },
        {
          ar: "ليس سبباً لفرص أقل.",
          en: "is no reason for fewer opportunities.",
          fr: "ne justifie pas moins de chances.",
        },
      ],
      highlight: { ar: "فرص", en: "opportunities", fr: "chances" },
    },
    lead: {
      ar: "الصور النمطية والتمييز — كيف تؤثر الأحكام المسبقة على حياتكِ، ومتى تحتاجين إلى توجيه.",
      en: "Stereotypes and discrimination — how prejudice affects your life, and when you may need guidance.",
      fr: "Stéréotypes et discrimination — comment les préjugés influencent votre vie, et quand demander à être orientée.",
    },
    readingMinutes: 4,
    definition: {
      ar: "الصور النمطية أحكام مسبقة حول ما يجب أن تكون عليه المرأة أو ما تستطيع فعله. قد تتحول إلى تمييز عندما تُحرمين من فرصة أو حق أو معاملة متساوية بسبب جنسكِ.",
      en: "Stereotypes are preconceived ideas about what a woman should be or what she can do. They can become discrimination when you are denied an opportunity, a right or equal treatment because of your sex.",
      fr: "Les stéréotypes sont des idées préconçues sur ce qu’une femme devrait être ou sur ce qu’elle est capable de faire. Ils peuvent devenir une discrimination lorsque vous êtes privée d’une opportunité, d’un droit ou d’un traitement égal en raison de votre sexe.",
    },
    warningSignsIntro: {
      ar: "قد تلاحظين مثلاً:",
      en: "For example, you may notice:",
      fr: "Vous pouvez remarquer par exemple :",
    },
    warningSigns: [
      {
        ar: "حرمانكِ من فرصة دراسة أو عمل أو ترقية بحجة أنكِ امرأة.",
        en: "Being denied an opportunity to study, work or be promoted on the grounds that you are a woman.",
        fr: "Être privée d’une possibilité d’études, d’emploi ou de promotion au motif que vous êtes une femme.",
      },
      {
        ar: "تعليقات تقلل من قدراتكِ أو تحصر دوركِ في مهام معينة.",
        en: "Comments that belittle your abilities or confine you to certain roles.",
        fr: "Des remarques qui minimisent vos capacités ou cantonnent votre rôle à certaines tâches.",
      },
      {
        ar: "معاملة مختلفة في الأجر أو في الولوج إلى الخدمات.",
        en: "Different treatment in pay or in access to services.",
        fr: "Un traitement différent en matière de salaire ou d’accès aux services.",
      },
    ],
    example: {
      ar: "مثال توضيحي متخيّل: شابة تُستبعد من مقابلة عمل بعد سؤالها عن نيتها في الزواج. هذا قد يشير إلى تمييز؛ الحماية القانونية تختلف حسب السياق والوقائع.",
      en: "Fictional example: a young woman is turned down after a job interviewer asks whether she plans to marry. This may indicate discrimination; legal protection varies depending on the context and the facts.",
      fr: "Exemple fictif : une jeune femme est écartée d’un entretien d’embauche après avoir été interrogée sur son intention de se marier. Cela peut relever de la discrimination ; la protection juridique varie selon le contexte et les faits.",
    },
    whatToDoIntro: {
      ar: "التوعية خطوة أولى، والتوجيه يساعدكِ على معرفة ما يمكن فعله:",
      en: "Awareness is a first step, and guidance can help you find out what can be done:",
      fr: "La sensibilisation est une première étape, et l’orientation vous aide à savoir ce qui peut être fait :",
    },
    whatToDo: [
      {
        ar: "دوّني ما حدث بالتواريخ والتفاصيل المتاحة.",
        en: "Write down what happened, with dates and any available details.",
        fr: "Notez ce qui s’est passé, avec les dates et les détails disponibles.",
      },
      {
        ar: "اطلبي معلومات من جمعية أو جهة مختصة في حقوق النساء.",
        en: "Ask an association or organisation specialising in women’s rights for information.",
        fr: "Renseignez-vous auprès d’une association ou d’un organisme spécialisé dans les droits des femmes.",
      },
      {
        ar: "استفسري عن المساطر الممكنة قبل اتخاذ أي قرار.",
        en: "Ask about the possible procedures before making any decision.",
        fr: "Informez-vous sur les procédures possibles avant de prendre une décision.",
      },
    ],
    reminder: {
      ar: "قدراتكِ لا يحددها جنسكِ. من حقكِ أن تُعاملي بإنصاف.",
      en: "Your abilities are not defined by your sex. You have the right to be treated fairly.",
      fr: "Vos capacités ne sont pas définies par votre sexe. Vous avez le droit d’être traitée équitablement.",
    },
    source: {
      label: {
        ar: "الأمانة العامة للحكومة",
        en: "General Secretariat of the Government",
        fr: "Secrétariat général du Gouvernement",
      },
      reference: {
        ar: "دستور المملكة المغربية، الفصل 19 (المساواة بين الرجل والمرأة).",
        en: "Constitution of the Kingdom of Morocco, Article 19 (equality between men and women).",
        fr: "Constitution du Royaume du Maroc, article 19 (égalité entre les hommes et les femmes).",
      },
      url: "https://www.sgg.gov.ma",
    },
  },
];
