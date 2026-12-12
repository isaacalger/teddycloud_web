import { describe, expect, it } from "vitest";

import { isWebVersionMismatch } from "./webVersion";

const SHA = "36a67aa08b42ff3e9f0ae445769682daa04153a5";

describe("isWebVersionMismatch", () => {
    it("flags a release build with a different sha", () => {
        expect(isWebVersionMismatch(SHA, { web_version: "v1.2.3", web_gitSha: "abc1234" })).toBe(true);
    });

    it("accepts a release build with the expected sha", () => {
        expect(isWebVersionMismatch(SHA, { web_version: "v1.2.3", web_gitSha: SHA })).toBe(false);
    });

    it("accepts a development build, which has no sha", () => {
        expect(isWebVersionMismatch(SHA, { web_version: "DEVELOPMENT MODE", web_gitSha: "" })).toBe(false);
    });

    it("accepts anything when the server does not know its expected sha", () => {
        expect(isWebVersionMismatch("", { web_gitSha: "abc1234" })).toBe(false);
        expect(isWebVersionMismatch("unknown", { web_gitSha: "abc1234" })).toBe(false);
    });

    it("flags a missing version file", () => {
        expect(isWebVersionMismatch(SHA, undefined)).toBe(true);
    });
});
