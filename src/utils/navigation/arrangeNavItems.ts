import type { MenuProps } from "antd";
import type { ReactNode } from "react";

export type NavItems = NonNullable<MenuProps["items"]>;

const keyOf = (item: NavItems[number]): string | undefined =>
    item && "key" in item && item.key != null ? String(item.key) : undefined;

export const arrangeNavItems = (
    items: NavItems,
    simpleKeys: ReadonlySet<string>,
    advanced: boolean,
    advancedLabel: ReactNode,
): NavItems => {
    const isSimple = (item: NavItems[number]) => {
        const key = keyOf(item);
        return key !== undefined && simpleKeys.has(key);
    };
    const simpleItems = items.filter(isSimple);
    if (!advanced) return simpleItems;

    const rest = items.filter((item) => !isSimple(item));
    if (rest.length === 0) return simpleItems;

    return [
        ...simpleItems,
        { type: "divider", key: "advanced-divider" },
        { type: "group", key: "advanced-group", label: advancedLabel, children: rest },
    ] as NavItems;
};
