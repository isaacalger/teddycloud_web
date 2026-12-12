import { describe, expect, it } from "vitest";

import { classifyAddInput, spotifySearchUrl } from "./addInput";

describe("classifyAddInput", () => {
    it("treats blank input as empty", () => {
        expect(classifyAddInput("")).toEqual({ kind: "empty" });
        expect(classifyAddInput("   ")).toEqual({ kind: "empty" });
    });

    it("trims plain text into a search", () => {
        expect(classifyAddInput("  Let It Go ")).toEqual({ kind: "search", term: "Let It Go" });
    });

    it("turns a Spotify search link into a search with the decoded term", () => {
        expect(
            classifyAddInput("https://open.spotify.com/search/What%20Else%20Can%20I%20Do"),
        ).toEqual({
            kind: "search",
            term: "What Else Can I Do",
        });
        expect(classifyAddInput("https://open.spotify.com/search/encanto/albums")).toEqual({
            kind: "search",
            term: "encanto",
        });
        expect(classifyAddInput("https://www.open.spotify.com/search/encanto?si=x")).toEqual({
            kind: "search",
            term: "encanto",
        });
    });

    it("keeps other links as links", () => {
        const album = "https://open.spotify.com/album/1FZKIm3JVDCxTchXDo5jOV?si=x";
        expect(classifyAddInput(album)).toEqual({ kind: "link", url: album });
        const yt = "https://music.youtube.com/watch?v=abc";
        expect(classifyAddInput(yt)).toEqual({ kind: "link", url: yt });
    });

    it("does not throw on a malformed escape", () => {
        expect(classifyAddInput("https://open.spotify.com/search/100%")).toEqual({
            kind: "search",
            term: "100%",
        });
    });
});

describe("spotifySearchUrl", () => {
    it("builds an open.spotify.com search link for the term", () => {
        expect(spotifySearchUrl("What Else Can I Do?")).toBe(
            "https://open.spotify.com/search/What%20Else%20Can%20I%20Do%3F",
        );
    });

    it("round-trips through classifyAddInput", () => {
        expect(classifyAddInput(spotifySearchUrl("Encanto"))).toEqual({ kind: "search", term: "Encanto" });
    });
});
