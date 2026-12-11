import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Typography } from "antd";
import { useTranslation } from "react-i18next";

import BreadcrumbWrapper, {
    StyledContent,
    StyledLayout,
    StyledSider,
} from "../../components/common/StyledComponents";
import LoadingSpinner from "../../components/common/elements/LoadingSpinner";
import { ToniesSubNav } from "../../components/tonies/ToniesSubNav";
import { ToniesShelf } from "../../components/tonies/songdownloader/ToniesShelf";
import { TonieSongs } from "../../components/tonies/songdownloader/TonieSongs";
import { bridgeUrl } from "../../api/spotdlBridge";
import { useSongDownloader } from "../../hooks/useSongDownloader";

export const SongDownloaderPage = () => {
    const { t } = useTranslation();
    const { tonies, loading, loadError, files, jobs, bridgeError, queue } = useSongDownloader();
    const [selected, setSelected] = useState<string | null>(null);
    const songsRef = useRef<HTMLDivElement>(null);
    const tonie = tonies.find((x) => x.key === selected);

    const handleSelect = (key: string | null) => {
        setSelected(key);
        requestAnimationFrame(() => {
            const reduced =
                typeof window.matchMedia === "function" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            songsRef.current?.scrollIntoView?.({
                behavior: reduced ? "auto" : "smooth",
                block: "start",
            });
        });
    };

    return (
        <>
            <StyledSider>
                <ToniesSubNav />
            </StyledSider>
            <StyledLayout>
                <BreadcrumbWrapper
                    items={[
                        { title: <Link to="/">{t("home.navigationTitle")}</Link> },
                        { title: <Link to="/tonies">{t("tonies.navigationTitle")}</Link> },
                        { title: t("tonies.songDownloader.navigationTitle") },
                    ]}
                />
                <StyledContent>
                    <h1>{t("tonies.songDownloader.navigationTitle")}</h1>
                    <Typography.Paragraph type="secondary">
                        {t("tonies.songDownloader.intro")}
                    </Typography.Paragraph>
                    {bridgeError && (
                        <Alert
                            type="warning"
                            showIcon
                            style={{ marginBottom: 16 }}
                            title={t("tonies.songDownloader.bridgeOffline", {
                                url: bridgeUrl(),
                                error: bridgeError,
                            })}
                        />
                    )}
                    {loading ? (
                        <LoadingSpinner />
                    ) : loadError ? (
                        <Alert
                            type="error"
                            showIcon
                            title={t("tonies.songDownloader.loadError", { error: loadError })}
                        />
                    ) : (
                        <>
                            <ToniesShelf
                                tonies={tonies}
                                files={files}
                                jobs={jobs}
                                selected={selected}
                                onSelect={handleSelect}
                            />
                            <div ref={songsRef}>
                                {tonie ? (
                                    <TonieSongs
                                        tonie={tonie}
                                        files={files[tonie.folder] ?? []}
                                        jobs={jobs}
                                        onQueue={queue}
                                    />
                                ) : (
                                    <Typography.Paragraph
                                        type="secondary"
                                        style={{ marginTop: 16 }}
                                    >
                                        {t("tonies.songDownloader.pickTonie")}
                                    </Typography.Paragraph>
                                )}
                            </div>
                        </>
                    )}
                </StyledContent>
            </StyledLayout>
        </>
    );
};
