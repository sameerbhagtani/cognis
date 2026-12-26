import { Alert } from "react-native";

import { ApiClientError } from "@/lib/api";

/** For actions with nowhere on screen to show an error, such as a menu item. */
export function alertFailure(title: string, err: unknown) {
    Alert.alert(title, err instanceof ApiClientError ? err.message : "Something went wrong.");
}
