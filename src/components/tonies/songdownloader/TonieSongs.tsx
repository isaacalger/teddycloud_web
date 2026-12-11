import { ReactNode, useId, useState } from "react";
import { Button, Space, Switch, Tag, theme, Typography } from "antd";
import { CheckOutlined, LoadingOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { DownloadItem } from "../../../api/spotdlBridge";
import {
    BridgeJob,
    extraFiles,
    isActive,
    isBusyState,
    isMissingState,
    SongTonie,
    SongTrack,
    tonieTally,
    trackState,
    TrackState,
    visibleTracks,
} from "../../../utils/songdownloader/tracks";
import { AddMoreSongs } from "./AddMoreSongs";
import { ProgressRing } from "./ProgressRing";

type Props = {
    tonie: SongTonie;
    files: string[];
    jobs: BridgeJob[];
    onQueue: (items: DownloadItem[]) => Promise<void>;
};

// Plural key (showStories_one and showStories_other). Held in a constant because check:translations has no plural support.
const SHOW_STORIES_KEY = "tonies.songDownloader.showStories";

const item = (tonie: SongTonie, track: SongTrack): DownloadItem => ({
    query: track.query,
    label: track.name,
    folder: tonie.folder,
});

const jobState = (status: BridgeJob["status"]): TrackState =>
    status === "queued" ? "waiting" : status === "converting" ? "converting" : "downloading";

const Row = ({ children, control }: { children: ReactNode; control: ReactNode }) => {
    const { token } = theme.useToken();
    return (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: token.marginSM,
                padding: `${token.paddingXS}px ${token.padding}px`,
                borderBlockEnd: `${token.lineWidth}px ${token.lineType} ${token.colorBorderSecondary}`,
            }}
        >
            <div style={{ minWidth: 0, flex: 1 }}>{children}</div>
            <div style={{ flexShrink: 0 }}>{control}</div>
        </div>
    );
};

const RowList = ({ children }: { children: ReactNode }) => {
    const { token } = theme.useToken();
    return (
        <div
            style={{
                border: `${token.lineWidth}px ${token.lineType} ${token.colorBorderSecondary}`,
                borderRadius: token.borderRadiusLG,
                overflow: "hidden",
            }}
        >
            {children}
        </div>
    );
};

export const TonieSongs = ({ tonie, files, jobs, onQueue }: Props) => {
    const { t } = useTranslation();
    const [showStories, setShowStories] = useState(false);
    const [sending, setSending] = useState(false);
    const storiesId = useId();
    const send = async (items: DownloadItem[]) => {
        setSending(true);
        try {
            await onQueue(items);
        } finally {
            setSending(false);
        }
    };

    const rows = visibleTracks(tonie, showStories).map((v) => ({
        ...v,
        state: trackState(tonie, v.track, files, jobs),
    }));
    const missing = rows.filter((r) => isMissingState(r.state));
    const busyCount = rows.filter((r) => isBusyState(r.state)).length;
    const tally = tonieTally(tonie, files, jobs);
    const stories = tonie.tracks.filter((tr) => !tr.song).length;
    const hasSongs = tonie.tracks.length > stories;
    const extras = extraFiles(tonie, files);
    const extraJobs = jobs.filter(
        (j) =>
            j.folder === tonie.folder &&
            isActive(j) &&
            !tonie.tracks.some((tr) => tr.query === j.query),
    );

    const stateControl = (state: TrackState, track: SongTrack) => {
        const label = t(`tonies.songDownloader.state.${state}`);
        if (state === "ready" || state === "mp3")
            return (
                <Tag color="success" icon={<CheckOutlined />}>
                    {label}
                </Tag>
            );
        if (isBusyState(state))
            return (
                <Tag color="warning" icon={<LoadingOutlined />}>
                    {label}
                </Tag>
            );
        return (
            <Button
                size="small"
                danger={state === "notFound"}
                disabled={sending}
                aria-label={`${label}: ${track.name}`}
                onClick={() => send([item(tonie, track)])}
            >
                {label}
            </Button>
        );
    };

    const mainLabel = missing.length
        ? t("tonies.songDownloader.getMissing", { count: missing.length })
        : busyCount
          ? t("tonies.songDownloader.downloadingCount", { count: busyCount })
          : t("tonies.songDownloader.allSaved");

    return (
        <div
            style={{
                display: "flex",
                gap: 24,
                flexWrap: "wrap",
                alignItems: "flex-start",
                marginTop: 20,
            }}
        >
            <div style={{ width: 168, textAlign: "center" }}>
                <ProgressRing {...tally} picture={tonie.picture} size={148} />
                {tonie.series && (
                    <Typography.Text type="secondary" style={{ display: "block", marginTop: 8 }}>
                        {tonie.series}
                    </Typography.Text>
                )}
                <Typography.Title level={3} style={{ margin: 0 }}>
                    {tonie.episode}
                </Typography.Title>
                <Typography.Text type="secondary">
                    {t("tonies.songDownloader.savedCount", tally)}
                </Typography.Text>
            </div>
            <div style={{ flex: "1 1 320px", minWidth: 0 }}>
                <Space wrap style={{ marginBottom: 12 }}>
                    <Button
                        type="primary"
                        disabled={!missing.length}
                        loading={sending}
                        onClick={() => send(missing.map((r) => item(tonie, r.track)))}
                    >
                        {mainLabel}
                    </Button>
                    {hasSongs && stories > 0 && (
                        <Space>
                            <Switch
                                size="small"
                                checked={showStories}
                                onChange={setShowStories}
                                id={storiesId}
                            />
                            <label htmlFor={storiesId}>
                                {t(SHOW_STORIES_KEY, { count: stories })}
                            </label>
                        </Space>
                    )}
                </Space>
                <RowList>
                    {rows.map((r) => (
                        <Row key={r.index} control={stateControl(r.state, r.track)}>
                            <Typography.Text type={r.track.song ? undefined : "secondary"} ellipsis>
                                {r.track.name}
                            </Typography.Text>
                        </Row>
                    ))}
                </RowList>
                {(extras.length > 0 || extraJobs.length > 0) && (
                    <>
                        <Typography.Title level={5} type="secondary" style={{ marginTop: 20 }}>
                            {t("tonies.songDownloader.extras")}
                        </Typography.Title>
                        <RowList>
                            {extraJobs.map((j) => (
                                <Row
                                    key={j.id}
                                    control={
                                        <Tag color="warning" icon={<LoadingOutlined />}>
                                            {t(`tonies.songDownloader.state.${jobState(j.status)}`)}
                                        </Tag>
                                    }
                                >
                                    <Typography.Text ellipsis>{j.label}</Typography.Text>
                                </Row>
                            ))}
                            {extras.map((f) => (
                                <Row
                                    key={f}
                                    control={
                                        <Tag color="success" icon={<CheckOutlined />}>
                                            {t(
                                                `tonies.songDownloader.state.${/\.taf$/i.test(f) ? "ready" : "mp3"}`,
                                            )}
                                        </Tag>
                                    }
                                >
                                    <Typography.Text ellipsis>
                                        {f.replace(/\.[^.]+$/, "")}
                                    </Typography.Text>
                                </Row>
                            ))}
                        </RowList>
                    </>
                )}
                <AddMoreSongs
                    key={tonie.key}
                    name={tonie.episode}
                    folder={tonie.folder}
                    onAdd={(item) => send([item])}
                />
            </div>
        </div>
    );
};
