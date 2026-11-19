import type { Localized } from "@/lib/i18n";

/**
 * The only reply of the local mock (NEXT_PUBLIC_USE_API is not "true"). It is never shown as
 * pre-existing history; it just answers each message so the chat can be exercised without a backend.
 */
export const mockAnswer: Localized = {
  ar: "هذه إجابة تجريبية محلية، لأن المساعد غير متصل حالياً.\n\nيمكنكِ في الأثناء:\n- استكشاف أدلة أشكال العنف وصفحة حقوقي\n- البحث عن جهة دعم في دليل الخدمات",
  en: "This is a local test answer, because the assistant isn't connected right now.\n\nIn the meantime, you can:\n- explore the guides on forms of violence and the My rights page\n- find a support service in the services directory",
  fr: "Ceci est une réponse de test locale, car l'assistant n'est pas connecté pour le moment.\n\nEn attendant, vous pouvez :\n- consulter les guides sur les formes de violence et la page Mes droits\n- trouver une structure de soutien dans l'annuaire des services",
};
