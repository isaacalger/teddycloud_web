import { BridgeJob } from "../utils/songdownloader/tracks";

export type DownloadItem = { query: string; label: string; folder: string };

/** The spotDL helper container (local-server/spotdl-bridge). Override with VITE_SPOTDL_URL at build time. */
export const bridgeUrl = (): string => {
    const configured = String(import.meta.env.VITE_SPOTDL_URL ?? "").trim();
    if (configured) return configured.replace(/\/$/, "");
    return `${window.location.protocol}//${window.location.hostname}:18767`;
};

const REQUEST_TIMEOUT_MS = 8000;

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
    let response: Response;
    try {
        response = await fetch(`${bridgeUrl()}${path}`, {
            ...init,
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
    } catch (e) {
        throw new Error(`Can't reach the spotDL helper at ${bridgeUrl()}`, { cause: e });
    }
    const text = await response.text();
    if (!response.ok) {
        const detail = text.trim().slice(0, 200);
        throw new Error(`HTTP ${response.status}` + (detail ? `: ${detail}` : ""));
    }
    try {
        return JSON.parse(text) as T;
    } catch {
        throw new Error("The spotDL helper sent an unreadable answer");
    }
};

export const fetchJobs = async (): Promise<BridgeJob[]> => request("/jobs");

export const queueDownloads = async (items: DownloadItem[]): Promise<BridgeJob[]> =>
    request("/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
    });

export type SongResult = {
    title: string;
    artists: string;
    album: string;
    duration: string;
    url: string;
    thumbnail: string;
};

export const searchSongs = async (q: string): Promise<SongResult[]> =>
    request(`/search?q=${encodeURIComponent(q)}`);
