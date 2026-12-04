import { describe, expect, it } from "vitest";
import { centerInputFromForm, EMPTY_CENTER_FORM, formFromCenter } from "@/lib/admin/centerForm";
import type { AdminCenter } from "@/lib/admin/types";

describe("support center form", () => {
  it("builds a clean payload: trims, drops empty phones and services, nulls empty text, parses coordinates", () => {
    expect(
      centerInputFromForm({
        ...EMPTY_CENTER_FORM,
        name: "  Centre Azilal ",
        type: "association",
        province: " Azilal ",
        phones: [" 0523 45 00 11 ", "", "0661000000"],
        services: "Écoute\n\n  Orientation  \n",
        email: "  ",
        latitude: "31,9606",
        longitude: " -6.5687 ",
      }),
    ).toEqual({
      name: "Centre Azilal",
      type: "association",
      province: "Azilal",
      city: null,
      address: null,
      phones: ["0523 45 00 11", "0661000000"],
      email: null,
      website: null,
      services_offered: ["Écoute", "Orientation"],
      notes: null,
      latitude: 31.9606,
      longitude: -6.5687,
    });
  });

  it("round-trips an existing center, always keeping one phone row", () => {
    const center = {
      id: 1, directory_id: "x", name: "A", type: "police", type_label: "Police", province: null, city: "Azilal", address: null,
      phones: [], email: null, website: "www.a.ma", services_offered: ["a", "b"], notes: null, latitude: null, longitude: 0,
      source: "directory", updated_at: null,
    } satisfies AdminCenter;

    const form = formFromCenter(center);
    expect(form.phones).toEqual([""]);
    expect(form.services).toBe("a\nb");
    expect(form.longitude).toBe("0");
    expect(centerInputFromForm(form)).toMatchObject({ phones: [], services_offered: ["a", "b"], latitude: null, longitude: 0 });
  });
});
