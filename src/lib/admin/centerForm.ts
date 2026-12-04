import type { AdminCenter, CenterInput } from "@/lib/admin/types";

/** Text-input state of the add/edit form (numbers and lists are kept as the admin types them). */
export interface CenterForm {
  name: string;
  type: string;
  province: string;
  city: string;
  address: string;
  phones: string[];
  email: string;
  website: string;
  services: string;
  notes: string;
  latitude: string;
  longitude: string;
}

export const EMPTY_CENTER_FORM: CenterForm = {
  name: "",
  type: "",
  province: "",
  city: "",
  address: "",
  phones: [""],
  email: "",
  website: "",
  services: "",
  notes: "",
  latitude: "",
  longitude: "",
};

export function formFromCenter(center: AdminCenter): CenterForm {
  return {
    name: center.name,
    type: center.type,
    province: center.province ?? "",
    city: center.city ?? "",
    address: center.address ?? "",
    phones: center.phones.length ? center.phones : [""],
    email: center.email ?? "",
    website: center.website ?? "",
    services: center.services_offered.join("\n"),
    notes: center.notes ?? "",
    latitude: center.latitude === null ? "" : String(center.latitude),
    longitude: center.longitude === null ? "" : String(center.longitude),
  };
}

const orNull = (value: string) => value.trim() || null;

function coordinate(value: string): number | null {
  const text = value.trim().replace(",", ".");
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

/** The API payload: trimmed, empty phones/services dropped, empty text as null, coordinates as numbers. */
export function centerInputFromForm(form: CenterForm): CenterInput {
  return {
    name: form.name.trim(),
    type: form.type,
    province: orNull(form.province),
    city: orNull(form.city),
    address: orNull(form.address),
    phones: form.phones.map((phone) => phone.trim()).filter(Boolean),
    email: orNull(form.email),
    website: orNull(form.website),
    services_offered: form.services.split("\n").map((line) => line.trim()).filter(Boolean),
    notes: orNull(form.notes),
    latitude: coordinate(form.latitude),
    longitude: coordinate(form.longitude),
  };
}
