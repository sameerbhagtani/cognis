import { Alert, Platform } from "react-native";

import { ApiClientError } from "@/lib/api";

type ConfirmOptions = {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
};

/**
 * Use this rather than React Native's Alert, which does nothing at all on web:
 * no dialog, no error, and a confirmation that can never be given.
 */
export function showAlert(title: string, message: string) {
    if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
}

/** Asks before doing something that can't be undone. */
export function confirmDestructive({ title, message, confirmLabel, onConfirm }: ConfirmOptions) {
    if (Platform.OS === "web") {
        if (window.confirm(`${title}\n\n${message}`)) onConfirm();
        return;
    }

    Alert.alert(title, message, [
        { text: "Cancel", style: "cancel" },
        { text: confirmLabel, style: "destructive", onPress: onConfirm },
    ]);
}

/** For actions with nowhere on screen to show an error, such as a menu item. */
export function alertFailure(title: string, err: unknown) {
    showAlert(title, err instanceof ApiClientError ? err.message : "Something went wrong.");
}
