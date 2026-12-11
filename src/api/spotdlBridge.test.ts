// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { bridgeUrl, fetchJobs, queueDownloads } from "./spotdlBridge";

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe("spotdlBridge", () => {
    it("defaults to port 18767 on the page's host", () => {
        expect(bridgeUrl()).toBe(`${window.location.protocol}//${window.location.hostname}:18767`);
    });

    it("uses VITE_SPOTDL_URL when set, without a trailing slash", () => {
        vi.stubEnv("VITE_SPOTDL_URL", "http://nas:9000/");
        expect(bridgeUrl()).toBe("http://nas:9000");
    });

    it("reads the job list", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValue(new Response(JSON.stringify([{ id: "a" }]), { status: 200 }));
        vi.stubGlobal("fetch", fetchMock);
        await expect(fetchJobs()).resolves.toEqual([{ id: "a" }]);
        expect(fetchMock).toHaveBeenCalledWith(`${bridgeUrl()}/jobs`);
    });

    it("posts downloads as JSON and returns the created jobs", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValue(new Response(JSON.stringify([{ id: "b" }]), { status: 202 }));
        vi.stubGlobal("fetch", fetchMock);
        const items = [
            {
                query: "Belle Beauty & the Beast",
                label: "Belle",
                folder: "Disney – Beauty & the Beast",
            },
        ];
        await expect(queueDownloads(items)).resolves.toEqual([{ id: "b" }]);
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe(`${bridgeUrl()}/download`);
        expect(init.method).toBe("POST");
        expect(JSON.parse(init.body)).toEqual({ items });
    });

    it("throws with the HTTP status when the helper refuses", async () => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 400 })));
        await expect(fetchJobs()).rejects.toThrow("HTTP 400");
    });
});
