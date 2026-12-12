import { describe, expect, it } from "vitest";

import {
    BridgeJob,
    buildTonies,
    cleanTrackName,
    extraFiles,
    folderName,
    fileForTrack,
    isSong,
    normalize,
    SongTonie,
    TagLike,
    tonieTally,
    trackState,
    uniqueSongFiles,
    visibleTracks,
} from "./tracks";

const tag = (
    series: string,
    episode: string,
    tracks: string[],
    model = series + episode,
    type = "tag",
): TagLike => ({
    type,
    ruid: model,
    tonieInfo: { series, episode, model, picture: "/pic.png", tracks },
});

const job = (over: Partial<BridgeJob>): BridgeJob => ({
    id: "j1",
    query: "",
    label: "",
    folder: "",
    status: "queued",
    files: [],
    log: "",
    created: 0,
    ...over,
});

describe("cleanTrackName / isSong", () => {
    it("strips the song marker, numbering and SONG/STORY prefixes", () => {
        expect(cleanTrackName("Belle 🎵")).toBe("Belle");
        expect(cleanTrackName("01. SONG - Let It Go")).toBe("Let It Go");
        expect(cleanTrackName("STORY- The Gruffalo")).toBe("The Gruffalo");
    });
    it("recognises songs by marker or SONG prefix", () => {
        expect(isSong("Belle 🎵")).toBe(true);
        expect(isSong("02. SONG - Do You Want to Build a Snowman?")).toBe(true);
        expect(isSong("SONG- The Gruffalo")).toBe(true);
        expect(isSong("STORY- The Gruffalo")).toBe(false);
        expect(isSong("George and the Beat")).toBe(false);
    });
});

describe("buildTonies", () => {
    it("builds one Tonie per model, skipping system sounds and empty track lists", () => {
        const tonies = buildTonies([
            tag("Disney", "Encanto", ["Surface Pressure 🎵", "The Encanto Story"]),
            tag("Disney", "Encanto", ["Surface Pressure 🎵"]), // same model again
            tag("System sounds en-us", "", [], "sys", "system"),
            tag("", "", []),
        ]);
        expect(tonies).toHaveLength(1);
        const [encanto] = tonies;
        expect(encanto.title).toBe("Disney – Encanto");
        expect(encanto.folder).toBe("Disney – Encanto");
        expect(encanto.series).toBe("Disney");
        expect(encanto.episode).toBe("Encanto");
        expect(encanto.tracks[0]).toEqual({
            name: "Surface Pressure",
            song: true,
            query: "Surface Pressure Encanto",
        });
        expect(encanto.tracks[1].song).toBe(false);
    });
    it("uses the series alone when series and episode are the same", () => {
        const [frozen] = buildTonies([tag("Frozen", "Frozen", ["01. SONG - Let It Go"])]);
        expect(frozen.title).toBe("Frozen");
        expect(frozen.folder).toBe("Frozen");
        expect(frozen.series).toBe("");
        expect(frozen.episode).toBe("Frozen");
        expect(frozen.tracks[0].query).toBe("Let It Go Frozen");
    });
    it("joins an episode that continues the series name", () => {
        const [inc] = buildTonies([
            tag("Disney", "and Pixar The Incredibles", ["The Incredibles Part 1"]),
        ]);
        expect(inc.episode).toBe("Disney and Pixar The Incredibles");
        expect(inc.series).toBe("");
        expect(inc.folder).toBe("Disney – and Pixar The Incredibles");
    });
    it("sorts Tonies by title", () => {
        const titles = buildTonies([
            tag("Wicked", "", ["A 🎵"]),
            tag("Cinderella", "", ["B 🎵"]),
        ]).map((t) => t.title);
        expect(titles).toEqual(["Cinderella", "Wicked"]);
    });
});

describe("uniqueSongFiles", () => {
    it("keeps one file per song, preferring the .taf", () => {
        expect(uniqueSongFiles(["Belle.mp3", "Belle.taf", "Gaston.mp3"])).toEqual([
            "Belle.taf",
            "Gaston.mp3",
        ]);
    });
});

const encanto: SongTonie = buildTonies([
    tag("Disney", "Encanto", ["The Family Madrigal 🎵", "Surface Pressure 🎵", "Waiting Story"]),
])[0];
const frozen: SongTonie = buildTonies([
    tag("Frozen", "Frozen", ["01. SONG - Let It Go", "02. SONG - Fixer Upper"]),
])[0];

describe("trackState", () => {
    const [madrigal, pressure] = encanto.tracks;
    it("is ready when a .taf matches, mp3 when only the MP3 does", () => {
        expect(trackState(encanto, pressure, ["Surface Pressure.taf"], [])).toBe("ready");
        expect(trackState(encanto, pressure, ["Surface Pressure.mp3"], [])).toBe("mp3");
    });
    it("matches spotDL names that are longer than the track name", () => {
        const letItGo = frozen.tracks[0];
        expect(
            trackState(frozen, letItGo, ["Let It Go - From 'Frozen'Soundtrack Version.taf"], []),
        ).toBe("ready");
    });
    it("follows the job while nothing is saved", () => {
        const q = (status: BridgeJob["status"], files: string[] = []) => [
            job({ status, files, query: madrigal.query, folder: encanto.folder }),
        ];
        expect(trackState(encanto, madrigal, [], q("queued"))).toBe("waiting");
        expect(trackState(encanto, madrigal, [], q("running"))).toBe("downloading");
        expect(trackState(encanto, madrigal, [], q("converting"))).toBe("converting");
        expect(trackState(encanto, madrigal, [], q("failed"))).toBe("notFound");
        expect(trackState(encanto, madrigal, [], q("done"))).toBe("notFound");
        expect(trackState(encanto, madrigal, [], q("convert_failed"))).toBe("notFound");
        expect(trackState(encanto, madrigal, [], [])).toBe("get");
    });
    it("shows converting while the MP3 is being converted", () => {
        const jobs = [job({ status: "converting", query: madrigal.query, folder: encanto.folder })];
        expect(trackState(encanto, madrigal, ["The Family Madrigal.mp3"], jobs)).toBe("converting");
    });
    it("ignores jobs for another folder", () => {
        const jobs = [job({ status: "running", query: madrigal.query, folder: "Frozen" })];
        expect(trackState(encanto, madrigal, [], jobs)).toBe("get");
    });
});

describe("visibleTracks / tonieTally / extraFiles", () => {
    it("shows songs only unless stories are asked for", () => {
        expect(visibleTracks(encanto, false).map((v) => v.index)).toEqual([0, 1]);
        expect(visibleTracks(encanto, true).map((v) => v.index)).toEqual([0, 1, 2]);
    });
    it("shows every track of a Tonie without songs", () => {
        const [george] = buildTonies([
            tag("Curious George", "", ["George and the Beat", "George and the Owl"]),
        ]);
        expect(visibleTracks(george, false)).toHaveLength(2);
    });
    it("counts saved songs and reports activity in the folder", () => {
        expect(tonieTally(encanto, ["Surface Pressure.taf"], [])).toEqual({
            saved: 1,
            total: 2,
            busy: false,
        });
        const extra = [
            job({
                status: "running",
                query: "Waiting On A Miracle Encanto",
                folder: encanto.folder,
            }),
        ];
        expect(tonieTally(encanto, [], extra).busy).toBe(true);
    });
    it("lists files that no track claims as extras", () => {
        expect(extraFiles(encanto, ["Surface Pressure.taf", "Waiting On A Miracle.taf"])).toEqual([
            "Waiting On A Miracle.taf",
        ]);
    });
});

describe("normalize", () => {
    it("lowercases and strips accents and punctuation", () => {
        expect(normalize("Café Ü!")).toBe("cafe u");
    });
});

describe("fileForTrack", () => {
    const track = (name: string) => ({ name, song: true, query: name });
    it("matches nothing for an emoji-only track name", () => {
        expect(fileForTrack(track("🎵"), ["Apple Song.taf"])).toBeUndefined();
    });
    it("matches whole words only", () => {
        expect(fileForTrack(track("A"), ["Apple Song.taf"])).toBeUndefined();
    });
    it("gives each of two overlapping tracks its own file", () => {
        const files = ["Let It Go.taf", "Let It.taf"];
        expect(fileForTrack(track("Let It"), files)).toBe("Let It.taf");
        expect(fileForTrack(track("Let It Go"), files)).toBe("Let It Go.taf");
    });
    it("still matches longer spotDL names", () => {
        expect(
            fileForTrack(track("Let It Go"), ["Let It Go - From 'Frozen'Soundtrack Version.taf"]),
        ).toBe("Let It Go - From 'Frozen'Soundtrack Version.taf");
    });
});

describe("folderName", () => {
    it("removes characters the helper strips, without collapsing spaces", () => {
        expect(folderName("Disney – Frozen: Sing-Along / Part 2?")).toBe(
            "Disney – Frozen Sing-Along  Part 2",
        );
    });
    it("falls back to Unsorted", () => {
        expect(folderName("...")).toBe("Unsorted");
    });
    it("limits the name to 100 characters", () => {
        expect(folderName("a".repeat(150))).toHaveLength(100);
    });
    it("leaves ordinary titles unchanged", () => {
        expect(folderName("Disney – Encanto")).toBe("Disney – Encanto");
    });
    it("sanitises a Tonie's folder but not its title", () => {
        const [t] = buildTonies([tag("Disney", "Frozen: Sing-Along", ["Let It Go 🎵"])]);
        expect(t.title).toBe("Disney – Frozen: Sing-Along");
        expect(t.folder).toBe("Disney – Frozen Sing-Along");
    });
});
