import type { Metadata } from "next";
import { ChatSidebar } from "@/components/features/chat/ChatSidebar";
import { ChatWindow } from "@/components/features/chat/ChatWindow";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getChatSession } from "@/lib/api/chat-session";
import { getServices } from "@/lib/api/services";
import { getMessages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "اسألي أمان",
  description: "مساحة لطرح الأسئلة والحصول على معلومات مبسّطة مع مصادر.",
};

export default async function ChatPage() {
  const t = getMessages();
  const [session, services] = await Promise.all([getChatSession(), getServices()]);

  return (
    <>
      <PageHeader eyebrow={t.chat.eyebrow} titleLines={t.chat.titleLines} highlight={t.chat.titleHighlight} lead={t.chat.lead} />
      <Section className="pt-0 sm:pt-0">
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:gap-10">
          <ChatWindow session={session} services={services} t={t.chat} servicesT={t.services} common={t.common} />
          <ChatSidebar t={t.chat} />
        </div>
      </Section>
    </>
  );
}
