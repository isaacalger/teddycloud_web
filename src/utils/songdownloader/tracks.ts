import { TonieInfo } from "../../types/tonieTypes";

/** The fields of a /api/getTagIndex entry this feature reads. */
export type TagLike = {
    type: string;
    ruid: string;
    tonieInfo: Pick<TonieInfo, "series" | "episode" | "model" | "picture" | "tracks">;
};

export type SongTrack = { name: string; song: boolean; query: string };

export type SongTonie = {
    key: string;
    title: string;
    series: string;
    episode: string;
    folder: string;
    picture: string;
    tracks: SongTrack[];
};

export type JobStatus = "queued" | "running" | "converting" | "done" | "failed" | "convert_failed";

export type BridgeJob = {
    id: string;
    query: string;
    label: string;
    folder: string;
    status: JobStatus;
    files: string[];
    log: string;
    created: number;
};

export type TrackState =
    "ready" | "mp3" | "waiting" | "downloading" | "converting" | "notFound" | "get";

export const isBusyState = (s: TrackState) =>
    s === "waiting" || s === "downloading" || s === "converting";
export const isMissingState = (s: TrackState) => s === "get" || s === "notFound";

export const normalize = (s: string): string =>
    s
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

const stripExtension = (name: string): string => name.replace(/\.[^.]+$/, "");

export const cleanTrackName = (raw: string): string =>
    raw
        .replace(/🎵/gu, "")
        .replace(/^\s*\d+\.\s*/, "")
        .replace(/^\s*(SONG|STORY)\s*-\s*/i, "")
        .trim();

export const isSong = (raw: string): boolean => /🎵|^\s*(\d+\.\s*)?SONG\s*-/iu.test(raw);

/** Mirrors the helper's safe_name(): the folder a Tonie's songs are stored under. */
export const folderName = (title: string): string =>
    title
        .replace(/[\\/:*?"<>|\x00-\x1f]/g, "")
        .trim()
        .replace(/^\.+|\.+$/g, "")
        .slice(0, 100) || "Unsorted";

export const buildTonies = (tags: TagLike[]): SongTonie[] => {
    const seen = new Set<string>();
    const tonies: SongTonie[] = [];
    for (const tag of tags) {
        const info = tag.tonieInfo;
        if (tag.type === "system" || !info?.tracks?.length) continue;
        const key = info.model || tag.ruid;
        if (seen.has(key)) continue;
        seen.add(key);

        const parts = [info.series, info.episode]
            .filter(Boolean)
            .filter((v, i, a) => a.indexOf(v) === i);
        const title = parts.join(" – ") || key;
        // Episodes like "and Pixar The Incredibles" continue the series name.
        const continues = parts.length > 1 && /^[a-z]/.test(parts[1]);
        const context = info.episode && info.episode !== info.series ? info.episode : info.series;
        tonies.push({
            key,
            title,
            folder: folderName(title),
            picture: info.picture,
            series: parts.length > 1 && !continues ? parts[0] : "",
            episode: continues ? parts.join(" ") : parts[parts.length - 1] || title,
            tracks: info.tracks.map((raw) => {
                const name = cleanTrackName(raw);
                return { name, song: isSong(raw), query: `${name} ${context || ""}`.trim() };
            }),
        });
    }
    return tonies.sort((a, b) => a.title.localeCompare(b.title));
};

/** One file per song basename; the converted .taf wins over the MP3. */
export const uniqueSongFiles = (names: string[]): string[] => {
    const byBase = new Map<string, string>();
    for (const name of names) {
        const base = stripExtension(name);
        if (!byBase.has(base) || /\.taf$/i.test(name)) byBase.set(base, name);
    }
    return names.filter((n) => byBase.get(stripExtension(n)) === n);
};

export const fileForTrack = (track: SongTrack, files: string[]): string | undefined => {
    const n = normalize(track.name);
    if (!n) return undefined;
    const norm = (f: string) => normalize(stripExtension(f));
    return (
        files.find((f) => norm(f) === n) ??
        files.find((f) => {
            const g = norm(f);
            return g.startsWith(n + " ") || n.startsWith(g + " ");
        })
    );
};

export const isActive = (job: BridgeJob): boolean =>
    job.status === "queued" || job.status === "running" || job.status === "converting";

// Jobs are newest first (as the helper returns them and as the hook prepends new ones), so the first match is the latest attempt.
const jobForTrack = (tonie: SongTonie, track: SongTrack, jobs: BridgeJob[]) =>
    jobs.find((j) => j.folder === tonie.folder && j.query === track.query);

export const trackState = (
    tonie: SongTonie,
    track: SongTrack,
    files: string[],
    jobs: BridgeJob[],
): TrackState => {
    const file = fileForTrack(track, files);
    const job = jobForTrack(tonie, track, jobs);
    if (file && job?.status === "converting") return "converting";
    if (file) return /\.taf$/i.test(file) ? "ready" : "mp3";
    if (!job) return "get";
    switch (job.status) {
        case "queued":
            return "waiting";
        case "running":
            return "downloading";
        case "converting":
            return "converting";
        default:
            return "notFound";
    }
};

const hasSongs = (tonie: SongTonie) => tonie.tracks.some((t) => t.song);

export const visibleTracks = (tonie: SongTonie, showStories: boolean) =>
    tonie.tracks
        .map((track, index) => ({ track, index }))
        .filter(({ track }) => showStories || track.song || !hasSongs(tonie));

export const tonieTally = (tonie: SongTonie, files: string[], jobs: BridgeJob[]) => {
    const counted = visibleTracks(tonie, false).map((v) => v.track);
    const states = counted.map((t) => trackState(tonie, t, files, jobs));
    const saved = states.filter((s) => s === "ready" || s === "mp3").length;
    const busy =
        states.some(isBusyState) || jobs.some((j) => j.folder === tonie.folder && isActive(j));
    return { saved, total: counted.length, busy };
};

export const extraFiles = (tonie: SongTonie, files: string[]): string[] => {
    const claimed = new Set(tonie.tracks.map((t) => fileForTrack(t, files)).filter(Boolean));
    return files.filter((f) => !claimed.has(f));
};
