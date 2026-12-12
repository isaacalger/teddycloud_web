import { useSyncExternalStore } from "react";
import { USER_STORAGE_SCOPE_EVENT, userStorage } from "../storage/userStorage";

const STORAGE_KEY = "advancedMode";
const CHANGE_EVENT = "teddycloud-advanced-mode-changed";

export const getAdvancedMode = (): boolean => {
    try {
        return userStorage.getItem(STORAGE_KEY) === "true";
    } catch {
        return false;
    }
};

export const setAdvancedMode = (value: boolean): void => {
    try {
        userStorage.setItem(STORAGE_KEY, value ? "true" : "false");
    } catch (e) {
        console.error("Could not save advanced mode", e);
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
};

export const subscribeAdvancedMode = (listener: () => void): (() => void) => {
    window.addEventListener(CHANGE_EVENT, listener);
    window.addEventListener(USER_STORAGE_SCOPE_EVENT, listener);
    return () => {
        window.removeEventListener(CHANGE_EVENT, listener);
        window.removeEventListener(USER_STORAGE_SCOPE_EVENT, listener);
    };
};

export const useAdvancedMode = (): [boolean, (value: boolean) => void] => {
    const advanced = useSyncExternalStore(subscribeAdvancedMode, getAdvancedMode, () => false);
    return [advanced, setAdvancedMode];
};
