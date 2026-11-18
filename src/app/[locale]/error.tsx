"use client";

import { RotateCcw } from "lucide-react";
import { useClientMessages } from "@/components/i18n/LocaleProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = useClientMessages();
  return (
    <Container className="py-16 sm:py-24">
      <Card tone="peach" className="mx-auto max-w-xl text-center">
        <h1 className="heading-card">{t.states.errorTitle}</h1>
        <p className="mt-3">{t.states.errorBody}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => retry()} leftIcon={<RotateCcw aria-hidden="true" size={16} />}>
            {t.states.retry}
          </Button>
          <Button href="/" variant="outline">
            {t.states.backHome}
          </Button>
        </div>
      </Card>
    </Container>
  );
}
