import { notFound } from "next/navigation";

/** Unknown paths inside a locale render that locale's not-found page (with header and footer). */
export default function UnknownPage() {
  notFound();
}
