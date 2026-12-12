import { useCallback, useEffect, useRef, useState } from "react";

import { TeddyCloudApi } from "../api";
import { DownloadItem, fetchJobs, queueDownloads } from "../api/spotdlBridge";
import { defaultAPIConfig } from "../config/defaultApiConfig";
import {
    BridgeJob,
    buildTonies,
    isActive,
    SongTonie,
    TagLike,
    uniqueSongFiles,
} from "../utils/songdownloader/tracks";

const api = new TeddyCloudApi(defaultAPIConfig());
const POLL_MS = 2500;

type FileEntry = { name: string; isDir: boolean };

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

// A missing folder makes teddyCloud drop the connection, so any failure just means "no files".
const listLibrary = async (path: string): Promise<FileEntry[]> => {
    try {
        const response = await api.apiGetTeddyCloudApiRaw(
            `/api/fileIndexV2?path=${encodeURIComponent(path)}&special=library`,
        );
        const data = (await response.json()) as { files?: FileEntry[] };
        return (data.files ?? []).filter((f) => f.name !== "..");
    } catch {
        return [];
    }
};

export const useSongDownloader = () => {
    const [tonies, setTonies] = useState<SongTonie[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [files, setFiles] = useState<Record<string, string[]>>({});
    const [jobs, setJobs] = useState<BridgeJob[]>([]);
    const [bridgeError, setBridgeError] = useState<string | null>(null);
    const jobsRef = useRef<BridgeJob[]>([]);
    const seededRef = useRef(false);

    const loadFolder = useCallback(async (folder: string) => {
        const entries = await listLibrary(`/spotdl/${folder}`);
        const names = entries.filter((f) => !f.isDir).map((f) => f.name);
        setFiles((prev) => ({ ...prev, [folder]: uniqueSongFiles(names) }));
    }, []);

    // Tonies, then only the folders that exist under spotdl/ (others would just log errors on the server).
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const response = await api.apiGetTeddyCloudApiRaw("/api/getTagIndex");
                const data = (await response.json()) as { tags?: TagLike[] };
                const built = buildTonies(data.tags ?? []);
                const existing = new Set(
                    (await listLibrary("/spotdl")).filter((f) => f.isDir).map((f) => f.name),
                );
                if (cancelled) return;
                setTonies(built);
                await Promise.all(
                    built.filter((t) => existing.has(t.folder)).map((t) => loadFolder(t.folder)),
                );
            } catch (e) {
                if (!cancelled) setLoadError(errorText(e));
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [loadFolder]);

    // Reload a folder's files when one of its jobs finishes or starts converting (the MP3 has landed).
    const applyJobs = useCallback(
        (next: BridgeJob[]) => {
            const previous = new Map(jobsRef.current.map((j) => [j.id, j.status]));
            const changedFolders = new Set(
                next
                    .filter((j) => {
                        const before = previous.get(j.id);
                        const landed = !isActive(j) || j.status === "converting";
                        // A job we have not seen yet may already be done (it finished between polls, or a poll
                        // raced with queue()). The first poll only seeds history, so it must not reload every folder.
                        if (before === undefined) return seededRef.current && landed;
                        return before !== j.status && landed;
                    })
                    .map((j) => j.folder),
            );
            jobsRef.current = next;
            seededRef.current = true;
            setJobs(next);
            changedFolders.forEach((folder) => void loadFolder(folder));
        },
        [loadFolder],
    );

    useEffect(() => {
        let stopped = false;
        let inFlight = false;
        const poll = async () => {
            if (inFlight) return; // the previous request is still waiting
            inFlight = true;
            try {
                const next = await fetchJobs();
                if (stopped) return;
                setBridgeError(null);
                applyJobs(next);
            } catch (e) {
                if (!stopped) setBridgeError(errorText(e));
            } finally {
                inFlight = false;
            }
        };
        void poll();
        const id = window.setInterval(poll, POLL_MS);
        return () => {
            stopped = true;
            window.clearInterval(id);
        };
    }, [applyJobs]);

    const queue = useCallback(async (items: DownloadItem[]) => {
        if (!items.length) return;
        try {
            const created = await queueDownloads(items);
            setBridgeError(null);
            jobsRef.current = [...created, ...jobsRef.current];
            setJobs(jobsRef.current);
        } catch (e) {
            setBridgeError(errorText(e));
        }
    }, []);

    return { tonies, loading, loadError, files, jobs, bridgeError, queue };
};
