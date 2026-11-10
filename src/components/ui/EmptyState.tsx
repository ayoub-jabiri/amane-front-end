import { SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center gap-3 py-12 text-center">
      <SearchX aria-hidden="true" size={28} strokeWidth={1.75} className="text-navy" />
      <p className="text-lg font-bold text-navy">{title}</p>
      {description ? <p className="text-sm">{description}</p> : null}
      {action}
    </Card>
  );
}
