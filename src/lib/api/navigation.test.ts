import { describe, expect, it } from "vitest";
import { getMainNav, groupNav } from "./navigation";

describe("groupNav", () => {
  it("puts Forms of violence, My rights, Support pathway and Services in one group where the first of them was", () => {
    const entries = groupNav(getMainNav("en"), "Explore");
    const labels = entries.map((entry) => ("items" in entry ? `[${entry.label}]` : entry.label));
    expect(labels).toEqual(["Home", "Harassment map", "[Explore]", "Community", "Ask Amane"]);
    const group = entries[2];
    expect("items" in group && group.items.map((item) => item.href)).toEqual([
      "/violence",
      "/rights",
      "/pathway",
      "/services",
    ]);
  });

  it("leaves the list unchanged when none of the hrefs are present", () => {
    const items = [{ href: "/", label: "Home" }];
    expect(groupNav(items, "Explore")).toEqual(items);
  });
});
