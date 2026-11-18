import type { Metadata } from "next";
import { ChatSidebar } from "@/components/features/chat/ChatSidebar";
import { ChatWindow } from "@/components/features/chat/ChatWindow";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getChatSession } from "@/lib/api/chat-session";
import { getServices } from "@/lib/api/services";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/chat", "chat");
}

export default async function ChatPage() {
  const locale = await getLocale();
  const [t, session, services] = await Promise.all([
    getMessages(locale),
    getChatSession(locale),
    getServices(locale),
  ]);

  return (
    <>
      <PageHeader eyebrow={t.chat.eyebrow} titleLines={t.chat.titleLines} highlight={t.chat.titleHighlight} lead={t.chat.lead} />
      <Section className="pt-0 sm:pt-0">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
          <ChatWindow session={session} services={services} t={t.chat} servicesT={t.services} common={t.common} />
          <ChatSidebar t={t.chat} />
        </div>
      </Section>
    </>
  );
}
