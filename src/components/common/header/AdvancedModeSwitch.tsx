import { Switch, Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { HiddenMobile } from "../StyledComponents";
import { useAdvancedMode } from "../../../utils/navigation/advancedMode";

export const AdvancedModeSwitch = () => {
    const { t } = useTranslation();
    const [advanced, setAdvanced] = useAdvancedMode();
    return (
        <Tooltip title={t("navigation.advancedModeHelp")}>
            <label
                style={{ display: "flex", alignItems: "center", gap: 8, color: "white", cursor: "pointer", whiteSpace: "nowrap" }}
            >
                <Switch size="small" checked={advanced} onChange={setAdvanced} />
                <HiddenMobile>{t("navigation.advancedMode")}</HiddenMobile>
            </label>
        </Tooltip>
    );
};
