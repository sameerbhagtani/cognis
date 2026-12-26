import { useCallback } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { showAlert } from "@/lib/alert";
import useTheme from "@/lib/theme/useTheme";
import { useWorkspace } from "@/lib/workspace";

/**
 * Switches to the workspace an invite link names, then gets out of the way.
 *
 * The list is always refetched first. Nothing tells a running app that it was
 * added to a workspace, so the one being opened is usually missing from it.
 *
 * On focus rather than on mount: the drawer keeps this mounted once visited, so
 * tapping the same link twice would otherwise leave the second on the spinner.
 */
export default function OpenWorkspace({ workspaceId }: { workspaceId: string }) {
    const { theme } = useTheme();
    const router = useRouter();
    const { refresh, selectWorkspace } = useWorkspace();

    useFocusEffect(
        useCallback(() => {
            let cancelled = false;

            async function open() {
                const workspaces = await refresh();
                if (cancelled) return;

                if (!workspaces) {
                    showAlert(
                        "Couldn't open the workspace",
                        "Check your connection, then open the link again.",
                    );
                } else if (workspaces.some((workspace) => workspace.id === workspaceId)) {
                    selectWorkspace(workspaceId);
                } else {
                    showAlert(
                        "Workspace unavailable",
                        "It may have been deleted, or this account may not have access to it.",
                    );
                }

                router.replace("/");
            }

            void open();

            return () => {
                cancelled = true;
            };
        }, [workspaceId, refresh, selectWorkspace, router]),
    );

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <ActivityIndicator color={theme.primary} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
});
