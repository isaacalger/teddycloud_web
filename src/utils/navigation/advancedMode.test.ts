// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { getAdvancedMode, setAdvancedMode, subscribeAdvancedMode } from "./advancedMode";

afterEach(() => localStorage.clear());

describe("advancedMode", () => {
    it("is off by default", () => {
        expect(getAdvancedMode()).toBe(false);
    });

    it("remembers the value", () => {
        setAdvancedMode(true);
        expect(getAdvancedMode()).toBe(true);
        setAdvancedMode(false);
        expect(getAdvancedMode()).toBe(false);
    });

    it("notifies subscribers and stops after unsubscribe", () => {
        const listener = vi.fn();
        const unsubscribe = subscribeAdvancedMode(listener);
        setAdvancedMode(true);
        expect(listener).toHaveBeenCalledTimes(1);
        unsubscribe();
        setAdvancedMode(false);
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it("treats unreadable storage as off", () => {
        const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("blocked");
        });
        expect(getAdvancedMode()).toBe(false);
        spy.mockRestore();
    });
});
