import { useCallback } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { showAlert } from "@/lib/alert";
import { authClient } from "@/lib/auth";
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
    const { data: session } = authClient.useSession();
    const email = session?.user.email;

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
                    // Names the account, since being signed in to a different one
                    // than was invited is the likeliest reason to end up here.
                    showAlert(
                        "Workspace unavailable",
                        `${email ?? "This account"} doesn't have access to this workspace, or it was deleted. If the invite went to another account, sign in with that one and open the link again.`,
                    );
                }

                router.replace("/");
            }

            void open();

            return () => {
                cancelled = true;
            };
        }, [workspaceId, email, refresh, selectWorkspace, router]),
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
