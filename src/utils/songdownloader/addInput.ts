export type AddInput =
    { kind: "empty" } | { kind: "search"; term: string } | { kind: "link"; url: string };

const SPOTIFY_SEARCH = /^https?:\/\/(?:www\.)?open\.spotify\.com\/search\/([^/?#]+)/i;

const decode = (s: string): string => {
    try {
        return decodeURIComponent(s);
    } catch {
        return s;
    }
};

/** Decides what the "Add more" input holds. spotDL can't use Spotify search links, so those become a search. */
export const classifyAddInput = (input: string): AddInput => {
    const text = input.trim();
    if (!text) return { kind: "empty" };
    const spotifySearch = SPOTIFY_SEARCH.exec(text);
    if (spotifySearch) {
        const term = decode(spotifySearch[1]).trim();
        return term ? { kind: "search", term } : { kind: "empty" };
    }
    if (/^https?:\/\//i.test(text)) return { kind: "link", url: text };
    return { kind: "search", term: text };
};

/** Spotify's own search page for a term; its album and song links can be pasted back into the box. */
export const spotifySearchUrl = (term: string): string =>
    `https://open.spotify.com/search/${encodeURIComponent(term.trim())}`;
