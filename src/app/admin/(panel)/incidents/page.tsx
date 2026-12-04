import { Suspense } from "react";
import { IncidentsPage } from "@/components/admin/IncidentsPage";

export default function AdminIncidentsRoute() {
  // IncidentsPage reads ?status= (useSearchParams), which needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <IncidentsPage />
    </Suspense>
  );
}
