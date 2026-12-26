import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";

import { alertFailure } from "@/lib/alertFailure";
import { ApiClientError } from "@/lib/api";
import { CONTENT_MAX_WIDTH } from "@/lib/hooks/useLayout";
import { useNotes } from "@/lib/notes";
import { getSocket, useReconnect } from "@/lib/socket";
import useTheme from "@/lib/theme/useTheme";
import { ScreenHeader } from "@/modules/drawer";
import { fetchTrash, restoreTrashBatch } from "../api";
import { TrashBatchCard } from "../components/TrashBatchCard";

import type { Theme } from "@cognis/types";
import type { Workspace } from "@/modules/workspace/types";
import type { TrashBatch } from "../types";

/** Everything that moves something into or out of the trash. */
const TRASH_EVENTS = ["note:deleted", "note:restored", "folder:deleted", "folder:restored"];

export default function TrashScreen({ workspace }: { workspace: Workspace }) {
    const { theme } = useTheme();
    const { refresh: refreshNotes } = useNotes();

    const styles = createStyles(theme);
    const workspaceId = workspace.id;
    const canRestore = workspace.role === "owner" || workspace.role === "editor";

    const [batches, setBatches] = useState<TrashBatch[] | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [restoringId, setRestoringId] = useState<string | null>(null);

    const load = useCallback(async () => {
        try {
            setBatches(await fetchTrash(workspaceId));
            setLoadError(null);
        } catch (err) {
            setLoadError(err instanceof ApiClientError ? err.message : "Could not load the trash");
        }
    }, [workspaceId]);

    // On focus rather than on mount: the drawer keeps this screen alive after
    // the first visit, so mounting happens once and coming back would not.
    useFocusEffect(
        useCallback(() => {
            void load();
        }, [load]),
    );

    useReconnect(() => void load());

    useEffect(() => {
        let cancelled = false;

        const onTrashChanged = () => void load();

        void getSocket().then((socket) => {
            if (cancelled) return;

            for (const event of TRASH_EVENTS) socket.on(event, onTrashChanged);
        });

        return () => {
            cancelled = true;

            void getSocket().then((socket) => {
                for (const event of TRASH_EVENTS) socket.off(event, onTrashChanged);
            });
        };
    }, [load]);

    async function restore(batch: TrashBatch) {
        setRestoringId(batch.deletedBatchId);

        try {
            await restoreTrashBatch(batch.deletedBatchId);
        } catch (err) {
            alertFailure("Couldn't restore", err);
        }

        // After a refusal too: it usually means the list here is out of date.
        await Promise.all([load(), refreshNotes()]);
        setRestoringId(null);
    }

    function renderContent() {
        // A failed refetch keeps the list that's already here.
        if (!batches) {
            return (
                <View style={styles.centered}>
                    {loadError ? (
                        <>
                            <Text style={styles.error}>{loadError}</Text>
                            <Text style={styles.retry} onPress={() => void load()}>
                                Try again
                            </Text>
                        </>
                    ) : (
                        <ActivityIndicator color={theme.primary} />
                    )}
                </View>
            );
        }

        if (batches.length === 0) {
            return (
                <View style={styles.centered}>
                    <Text style={styles.empty}>The trash is empty.</Text>
                </View>
            );
        }

        return (
            <ScrollView contentContainerStyle={styles.content}>
                {batches.map((batch) => (
                    <TrashBatchCard
                        key={batch.deletedBatchId}
                        batch={batch}
                        canRestore={canRestore}
                        isRestoring={restoringId === batch.deletedBatchId}
                        disabled={restoringId !== null && restoringId !== batch.deletedBatchId}
                        onRestore={() => void restore(batch)}
                    />
                ))}
            </ScrollView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
            <ScreenHeader title="Trash" />
            {renderContent()}
        </SafeAreaView>
    );
}

function createStyles(theme: Theme) {
    return StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.background,
        },
        content: {
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 32,
            gap: 10,
            width: "100%",
            maxWidth: CONTENT_MAX_WIDTH,
            alignSelf: "center",
        },
        centered: {
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: 32,
        },
        empty: {
            fontSize: 14,
            color: theme.foreground,
            opacity: 0.5,
            textAlign: "center",
        },
        error: {
            fontSize: 14,
            color: theme.danger,
            textAlign: "center",
        },
        retry: {
            fontSize: 14,
            fontWeight: "600",
            color: theme.primary,
        },
    });
}
