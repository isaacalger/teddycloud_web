import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import BreadcrumbWrapper, {
    StyledContent,
    StyledLayout,
    StyledSider,
} from "../../components/common/StyledComponents";
import { SettingsSubNav } from "../../components/settings/SettingsSubNav";
import { PluginList } from "../../components/community/pluginlist/PluginList";

export const PluginListPage = () => {
    const { t } = useTranslation();

    return (
        <>
            <StyledSider>
                <SettingsSubNav />
            </StyledSider>
            <StyledLayout>
                <BreadcrumbWrapper
                    items={[
                        { title: <Link to="/">{t("home.navigationTitle")}</Link> },
                        { title: <Link to="/settings">{t("settings.navigationTitle")}</Link> },
                        { title: t("community.plugins.navigationTitle") },
                    ]}
                />
                <StyledContent>
                    <PluginList />
                </StyledContent>
            </StyledLayout>
        </>
    );
};
