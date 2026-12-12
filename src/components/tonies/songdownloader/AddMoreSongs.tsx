import { ReactNode, useState } from "react";
import { Alert, Button, Empty, Input, Space, theme, Typography } from "antd";
import { CheckOutlined, ExportOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { DownloadItem, searchSongs, SongResult } from "../../../api/spotdlBridge";
import { classifyAddInput, spotifySearchUrl } from "../../../utils/songdownloader/addInput";

type Props = { name: string; folder: string; onAdd: (item: DownloadItem) => void };

const THUMB_SIZE = 40;

const ResultRow = ({
    thumbnail,
    children,
    control,
}: {
    thumbnail: string;
    children: ReactNode;
    control: ReactNode;
}) => {
    const { token } = theme.useToken();
    return (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                gap: token.marginSM,
                padding: `${token.paddingXS}px ${token.padding}px`,
                borderBlockEnd: `${token.lineWidth}px ${token.lineType} ${token.colorBorderSecondary}`,
            }}
        >
            {thumbnail && (
                <img
                    src={thumbnail}
                    alt=""
                    width={THUMB_SIZE}
                    height={THUMB_SIZE}
                    style={{
                        flexShrink: 0,
                        objectFit: "cover",
                        borderRadius: token.borderRadius,
                        background: token.colorFillSecondary,
                    }}
                />
            )}
            <div style={{ minWidth: 0, flex: 1 }}>{children}</div>
            <div style={{ flexShrink: 0 }}>{control}</div>
        </div>
    );
};

const secondaryLine = (r: SongResult) =>
    [r.artists, r.album, r.duration].filter(Boolean).join(" · ");

export const AddMoreSongs = ({ name, folder, onAdd }: Props) => {
    const { t } = useTranslation();
    const { token } = theme.useToken();
    const [value, setValue] = useState("");
    const [searching, setSearching] = useState(false);
    const [results, setResults] = useState<SongResult[] | null>(null);
    const [searched, setSearched] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [added, setAdded] = useState<Set<string>>(new Set());

    const input = classifyAddInput(value);
    const isLink = input.kind === "link";
    const addLabel = t("tonies.songDownloader.addMore.submit");
    const buttonLabel = isLink ? addLabel : t("tonies.songDownloader.addMore.search");

    const runSearch = async (term: string) => {
        setValue(term);
        setSearching(true);
        setError(null);
        setResults(null);
        setSearched(term);
        try {
            setResults(await searchSongs(term));
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        } finally {
            setSearching(false);
        }
    };

    const submit = () => {
        if (searching) return;
        const next = classifyAddInput(value);
        if (next.kind === "link") {
            onAdd({ query: next.url, label: next.url, folder });
            setValue("");
        } else if (next.kind === "search") {
            void runSearch(next.term);
        }
    };

    const addResult = (r: SongResult) => {
        onAdd({ query: r.url, label: `${r.title} – ${r.artists}`, folder });
        setAdded((prev) => new Set(prev).add(r.url));
    };

    return (
        <div
            style={{
                marginTop: 20,
                padding: 14,
                borderRadius: token.borderRadiusLG,
                background: token.colorFillQuaternary,
            }}
        >
            <Typography.Text strong>
                {t("tonies.songDownloader.addMore.label", { name })}
            </Typography.Text>
            <Typography.Paragraph type="secondary" style={{ margin: "4px 0 10px" }}>
                {t("tonies.songDownloader.addMore.hint")}
            </Typography.Paragraph>
            <Space.Compact style={{ width: "100%" }}>
                <Input
                    maxLength={500}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onPressEnter={submit}
                    placeholder={t("tonies.songDownloader.addMore.placeholder")}
                    aria-label={t("tonies.songDownloader.addMore.label", { name })}
                />
                <Button
                    type="primary"
                    onClick={submit}
                    loading={searching}
                    disabled={input.kind === "empty"}
                >
                    {buttonLabel}
                </Button>
            </Space.Compact>
            {input.kind === "search" && (
                <Typography.Link
                    href={spotifySearchUrl(input.term)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "inline-block", marginTop: token.marginXS }}
                >
                    {t("tonies.songDownloader.addMore.spotify", { query: input.term })} <ExportOutlined />
                </Typography.Link>
            )}
            {error !== null && (
                <Alert
                    type="warning"
                    showIcon
                    style={{ marginTop: token.marginSM }}
                    title={t("tonies.songDownloader.addMore.searchError", { error })}
                />
            )}
            {results !== null && results.length === 0 && (
                <Empty
                    style={{ marginTop: token.marginSM }}
                    description={t("tonies.songDownloader.addMore.noResults", { query: searched })}
                />
            )}
            {results !== null && results.length > 0 && (
                <div
                    style={{
                        marginTop: token.marginSM,
                        background: token.colorBgContainer,
                        border: `${token.lineWidth}px ${token.lineType} ${token.colorBorderSecondary}`,
                        borderRadius: token.borderRadiusLG,
                        overflow: "hidden",
                    }}
                >
                    {results.map((r) => {
                        const isAdded = added.has(r.url);
                        return (
                            <ResultRow
                                key={r.url}
                                thumbnail={r.thumbnail}
                                control={
                                    isAdded ? (
                                        <Button disabled icon={<CheckOutlined />}>
                                            {t("tonies.songDownloader.addMore.added")}
                                        </Button>
                                    ) : (
                                        <Button
                                            onClick={() => addResult(r)}
                                            aria-label={`${addLabel}: ${r.title} – ${r.artists}`}
                                        >
                                            {addLabel}
                                        </Button>
                                    )
                                }
                            >
                                <Typography.Text strong ellipsis style={{ display: "block" }}>
                                    {r.title}
                                </Typography.Text>
                                <Typography.Text
                                    type="secondary"
                                    ellipsis
                                    style={{ display: "block" }}
                                >
                                    {secondaryLine(r)}
                                </Typography.Text>
                            </ResultRow>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
