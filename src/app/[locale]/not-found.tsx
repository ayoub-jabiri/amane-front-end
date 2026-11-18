import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { getMessages } from "@/lib/i18n-server";

export default async function NotFound() {
  const t = await getMessages();
  return (
    <Container className="py-16 sm:py-24">
      <Card className="mx-auto max-w-xl text-center">
        <p className="text-5xl font-bold text-primary">404</p>
        <h1 className="heading-card mt-4">{t.states.notFoundTitle}</h1>
        <p className="mt-3">{t.states.notFoundBody}</p>
        <Button href="/" className="mt-6">
          {t.states.backHome}
        </Button>
      </Card>
    </Container>
  );
}
