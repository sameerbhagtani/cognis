import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import useTheme from "@/lib/theme/useTheme";
import { useWorkspace } from "@/lib/workspace";

import type { Theme } from "@cognis/types";

/**
 * Stands in for the whole app when the workspace list couldn't be fetched, most
 * often because it was opened offline. Clears itself once the list arrives,
 * whether from the button or from the connection coming back.
 */
export default function WorkspacesUnavailable({ message }: { message: string }) {
    const { theme } = useTheme();
    const { refresh } = useWorkspace();

    const styles = createStyles(theme);
    const [isRetrying, setIsRetrying] = useState(false);

    async function onRetry() {
        setIsRetrying(true);
        await refresh();
        setIsRetrying(false);
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Couldn&apos;t load your workspaces</Text>
            <Text style={styles.message}>{message}</Text>

            <Pressable
                onPress={() => void onRetry()}
                disabled={isRetrying}
                style={({ pressed }) => [
                    styles.button,
                    { opacity: isRetrying ? 0.5 : pressed ? 0.85 : 1 },
                ]}
            >
                {isRetrying ? (
                    <ActivityIndicator color="#ffffff" />
                ) : (
                    <Text style={styles.buttonText}>Try again</Text>
                )}
            </Pressable>
        </View>
    );
}

function createStyles(theme: Theme) {
    return StyleSheet.create({
        container: {
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
            backgroundColor: theme.background,
        },
        title: {
            fontSize: 18,
            fontWeight: "600",
            color: theme.foreground,
            textAlign: "center",
        },
        message: {
            marginTop: 8,
            fontSize: 14,
            color: theme.foreground,
            opacity: 0.6,
            textAlign: "center",
        },
        button: {
            marginTop: 24,
            minWidth: 140,
            minHeight: 50,
            borderRadius: 12,
            paddingVertical: 12,
            paddingHorizontal: 24,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme.primary,
        },
        buttonText: {
            fontSize: 16,
            fontWeight: "700",
            color: "#ffffff",
        },
    });
}
