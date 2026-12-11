import { BridgeJob } from "../utils/songdownloader/tracks";

export type DownloadItem = { query: string; label: string; folder: string };

/** The spotDL helper container (local-server/spotdl-bridge). Override with VITE_SPOTDL_URL at build time. */
export const bridgeUrl = (): string => {
    const configured = String(import.meta.env.VITE_SPOTDL_URL ?? "").trim();
    if (configured) return configured.replace(/\/$/, "");
    return `${window.location.protocol}//${window.location.hostname}:18767`;
};

const json = async <T>(response: Response): Promise<T> => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
};

export const fetchJobs = async (): Promise<BridgeJob[]> => json(await fetch(`${bridgeUrl()}/jobs`));

export const queueDownloads = async (items: DownloadItem[]): Promise<BridgeJob[]> =>
    json(
        await fetch(`${bridgeUrl()}/download`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items }),
        }),
    );
