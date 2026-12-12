import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { arrangeNavItems, type NavItems } from "../utils/navigation/arrangeNavItems";
import { useAdvancedMode } from "../utils/navigation/advancedMode";

export const useArrangedNav = (items: NavItems, simpleKeys: ReadonlySet<string>): NavItems => {
    const { t } = useTranslation();
    const [advanced] = useAdvancedMode();
    return useMemo(
        () => arrangeNavItems(items, simpleKeys, advanced, t("navigation.advancedGroup")),
        [items, simpleKeys, advanced, t],
    );
};
