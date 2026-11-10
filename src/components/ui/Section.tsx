import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Container } from "@/components/ui/Container";

interface SectionProps {
  id?: string;
  className?: string;
  containerClassName?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  children: ReactNode;
}

/** Page section with the shared vertical rhythm and container. */
export function Section({ id, className, containerClassName, children, ...aria }: SectionProps) {
  return (
    <section id={id} className={cn("py-10 sm:py-14", className)} {...aria}>
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}
