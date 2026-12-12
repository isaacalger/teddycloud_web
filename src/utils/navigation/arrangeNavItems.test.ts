import { describe, expect, it } from "vitest";
import { arrangeNavItems, type NavItems } from "./arrangeNavItems";

const items: NavItems = [
    { key: "a", label: "A" },
    { key: "b", label: "B", children: [{ key: "b1", label: "B1" }] },
    { key: "c", label: "C" },
    { key: "d", label: "D" },
];
const simple = new Set(["a", "c"]);

describe("arrangeNavItems", () => {
    it("shows only simple items when advanced is off", () => {
        expect(arrangeNavItems(items, simple, false, "Advanced").map((i) => i?.key)).toEqual(["a", "c"]);
    });

    it("keeps children of simple items", () => {
        const out = arrangeNavItems(items, new Set(["b"]), false, "Advanced");
        expect(out).toEqual([items[1]]);
    });

    it("groups the other items under Advanced when on", () => {
        const out = arrangeNavItems(items, simple, true, "Advanced");
        expect(out.map((i) => i?.key)).toEqual(["a", "c", "advanced-divider", "advanced-group"]);
        const group = out[3] as { type: string; label: string; children: NavItems };
        expect(group.type).toBe("group");
        expect(group.label).toBe("Advanced");
        expect(group.children.map((i) => i?.key)).toEqual(["b", "d"]);
    });

    it("adds no Advanced group when every item is simple", () => {
        const out = arrangeNavItems(items, new Set(["a", "b", "c", "d"]), true, "Advanced");
        expect(out.map((i) => i?.key)).toEqual(["a", "b", "c", "d"]);
    });

    it("handles an empty list", () => {
        expect(arrangeNavItems([], simple, true, "Advanced")).toEqual([]);
    });
});
