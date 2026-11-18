import type { Translatable } from "@/lib/i18n";
import type { PathwayStep } from "@/types";

export const pathwaySteps: Translatable<PathwayStep>[] = [
  {
    id: "ps-1",
    order: 1,
    title: {
      ar: "الاستماع: ابدئي بما تشعرين به",
      en: "Listening: start with how you feel",
      fr: "L’écoute : commencez par ce que vous ressentez",
    },
    description: {
      ar: "مركز استماع أو شخص موثوق يمكنه مساعدتكِ على ترتيب أفكاركِ وفهم احتياجاتكِ، دون إلزامكِ بتقديم شكاية.",
      en: "A listening centre or someone you trust can help you sort through your thoughts and understand your needs, without any obligation to file a complaint.",
      fr: "Un centre d’écoute ou une personne de confiance peut vous aider à mettre de l’ordre dans vos pensées et à comprendre vos besoins, sans vous obliger à porter plainte.",
    },
    helpLabel: {
      ar: "ما قد يفيدكِ",
      en: "What may help",
      fr: "Ce qui peut vous aider",
    },
    helpText: {
      ar: "أسئلتكِ، ووسيلة آمنة للتواصل. لا يلزم سرد كل التفاصيل من البداية.",
      en: "Your questions, and a safe way to stay in touch. You don’t need to share every detail from the start.",
      fr: "Vos questions, et un moyen de contact sûr. Il n’est pas nécessaire de tout raconter dès le début.",
    },
  },
  {
    id: "ps-2",
    order: 2,
    title: {
      ar: "الشرطة أو الدرك الملكي",
      en: "Police or Royal Gendarmerie",
      fr: "Police ou Gendarmerie royale",
    },
    description: {
      ar: "إذا اخترتِ التبليغ، يمكن طلب التوجيه لدى الشرطة أو الدرك بحسب المكان. اشرحي مخاوفكِ واطلبي معلومات عن الخطوات.",
      en: "If you choose to report, you can ask the police or the gendarmerie for guidance, depending on where you are. Explain your concerns and ask about the steps involved.",
      fr: "Si vous choisissez de signaler les faits, vous pouvez demander à être orientée auprès de la police ou de la gendarmerie, selon le lieu. Exposez vos craintes et renseignez-vous sur les démarches.",
    },
    helpLabel: {
      ar: "ما قد يُطلب",
      en: "What may be asked for",
      fr: "Ce qui peut être demandé",
    },
    helpText: {
      ar: "وثيقة هوية إن توفرت، وما لديكِ من معلومات أو وثائق. تحققي من المطلوب حسب حالتكِ.",
      en: "An identity document if you have one, and any information or documents you have. Check what is required in your situation.",
      fr: "Une pièce d’identité si vous en disposez, ainsi que les informations ou documents dont vous disposez. Vérifiez ce qui est requis selon votre situation.",
    },
  },
  {
    id: "ps-3",
    order: 3,
    title: {
      ar: "النيابة العامة",
      en: "Public Prosecutor’s Office",
      fr: "Ministère public",
    },
    description: {
      ar: "يمكن الاستفسار عن تقديم شكاية لدى النيابة العامة المختصة، ومتابعة ما يلزم من إجراءات بتوجيه قانوني.",
      en: "You can ask about filing a complaint with the competent Public Prosecutor’s Office, and follow the necessary procedures with legal guidance.",
      fr: "Vous pouvez vous renseigner sur le dépôt d’une plainte auprès du parquet compétent et suivre les procédures nécessaires avec un accompagnement juridique.",
    },
    helpLabel: {
      ar: "ما قد يفيدكِ",
      en: "What may help",
      fr: "Ce qui peut vous aider",
    },
    helpText: {
      ar: "سرد موجز للوقائع، تواريخ تقريبية، ونسخ وثائق متاحة بأمان.",
      en: "A brief account of what happened, approximate dates, and copies of documents you can access safely.",
      fr: "Un bref récit des faits, des dates approximatives et des copies des documents accessibles en toute sécurité.",
    },
  },
  {
    id: "ps-4",
    order: 4,
    title: {
      ar: "خلايا التكفل بالنساء",
      en: "Support units for women",
      fr: "Cellules de prise en charge des femmes",
    },
    description: {
      ar: "قد تساعدكِ خلايا التكفل لدى المحاكم أو الصحة أو الأمن في الاستقبال والتوجيه والمواكبة بحسب اختصاصها.",
      en: "Support units within the courts, health services or security services may help with reception, guidance and accompaniment, within their remit.",
      fr: "Les cellules de prise en charge auprès des tribunaux, de la santé ou de la sûreté peuvent vous accueillir, vous orienter et vous accompagner selon leurs compétences.",
    },
    helpLabel: {
      ar: "ما قد يفيدكِ",
      en: "What may help",
      fr: "Ce qui peut vous aider",
    },
    helpText: {
      ar: "وثائق سابقة أو رقم ملف إن وجد. اطلبي توضيح طريقة الإحالة والمواكبة.",
      en: "Previous documents or a case number, if any. Ask them to explain how referral and accompaniment work.",
      fr: "Des documents antérieurs ou un numéro de dossier, le cas échéant. Demandez des précisions sur l’orientation et l’accompagnement.",
    },
  },
  {
    id: "ps-5",
    order: 5,
    title: {
      ar: "الجمعيات والمواكبة المستمرة",
      en: "Associations and ongoing support",
      fr: "Associations et accompagnement continu",
    },
    description: {
      ar: "يمكن للجمعيات تقديم الاستماع أو التوجيه أو الدعم بحسب إمكاناتها. اسألي عن السرية والمواعيد والخدمات المتاحة.",
      en: "Associations can offer listening, guidance or support, depending on their resources. Ask about confidentiality, opening hours and the services available.",
      fr: "Les associations peuvent proposer une écoute, une orientation ou un soutien selon leurs moyens. Renseignez-vous sur la confidentialité, les horaires et les services disponibles.",
    },
    helpLabel: {
      ar: "ما قد يفيدكِ",
      en: "What may help",
      fr: "Ce qui peut vous aider",
    },
    helpText: {
      ar: "نوع المساعدة التي تبحثين عنها، وطريقة تواصل لا تعرضكِ للخطر.",
      en: "The kind of help you are looking for, and a way to be contacted that doesn’t put you at risk.",
      fr: "Le type d’aide que vous recherchez, et un moyen de contact qui ne vous met pas en danger.",
    },
  },
];
