import { useState } from "react";
import { Empty, Input, theme, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { BridgeJob, normalize, SongTonie, tonieTally } from "../../../utils/songdownloader/tracks";
import { ProgressRing } from "./ProgressRing";

type Props = {
    tonies: SongTonie[];
    files: Record<string, string[]>;
    jobs: BridgeJob[];
    selected: string | null;
    onSelect: (key: string) => void;
};

export const ToniesShelf = ({ tonies, files, jobs, selected, onSelect }: Props) => {
    const { t } = useTranslation();
    const { token } = theme.useToken();
    const [query, setQuery] = useState("");
    const q = normalize(query);
    const shown = tonies.filter((tonie) => !q || normalize(tonie.title).includes(q));

    return (
        <div>
            <Input.Search
                allowClear
                placeholder={t("tonies.songDownloader.findTonie")}
                aria-label={t("tonies.songDownloader.findTonie")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ maxWidth: 280, marginBottom: 12 }}
            />
            {shown.length === 0 ? (
                <Empty description={t("tonies.songDownloader.noMatch", { query })} />
            ) : (
                <div
                    role="group"
                    aria-label={t("tonies.navigationTitle")}
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(108px, 1fr))",
                        gap: 6,
                        padding: 12,
                        borderRadius: token.borderRadiusLG,
                        background: token.colorFillQuaternary,
                    }}
                >
                    {shown.map((tonie) => {
                        const tally = tonieTally(tonie, files[tonie.folder] ?? [], jobs);
                        const active = tonie.key === selected;
                        return (
                            <button
                                key={tonie.key}
                                type="button"
                                aria-pressed={active}
                                aria-label={`${tonie.title}, ${t("tonies.songDownloader.savedCount", tally)}`}
                                onClick={() => onSelect(tonie.key)}
                                style={{
                                    display: "grid",
                                    justifyItems: "center",
                                    gap: 6,
                                    padding: "10px 4px 8px",
                                    border: 0,
                                    borderRadius: token.borderRadiusLG,
                                    cursor: "pointer",
                                    color: token.colorText,
                                    background: active ? token.colorBgContainer : "transparent",
                                    boxShadow: active ? `0 0 0 2px ${token.colorPrimary}` : "none",
                                }}
                            >
                                <ProgressRing {...tally} picture={tonie.picture} size={72} />
                                <Typography.Text
                                    strong
                                    ellipsis={{ tooltip: tonie.title }}
                                    style={{ maxWidth: "100%", fontSize: 12 }}
                                >
                                    {tonie.episode}
                                </Typography.Text>
                                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                                    {tally.saved} / {tally.total}
                                </Typography.Text>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
