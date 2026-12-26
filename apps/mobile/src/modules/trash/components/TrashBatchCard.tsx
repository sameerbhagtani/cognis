import { useState } from "react";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { buildTree, type TreeNode } from "@/lib/notes";
import useTheme from "@/lib/theme/useTheme";

import type { Theme } from "@cognis/types";
import type { TrashBatch } from "../types";

type TrashBatchCardProps = {
    batch: TrashBatch;
    canRestore: boolean;
    isRestoring: boolean;
    /** Another batch is being restored, so this one has to wait. */
    disabled: boolean;
    onRestore: () => void;
};

function labelOf(node: TreeNode) {
    return node.kind === "folder" ? node.name : node.title;
}

function pluralize(count: number, noun: string) {
    return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** What came along with the deleted folder, not counting the folder itself. */
function describeContents(batch: TrashBatch) {
    const folders = batch.folders.length - 1;
    const notes = batch.notes.length;

    const parts = [
        folders > 0 ? pluralize(folders, "folder") : null,
        notes > 0 ? pluralize(notes, "note") : null,
    ].filter((part) => part !== null);

    return parts.length > 0 ? parts.join(", ") : "Empty";
}

function formatDeletedAt(deletedAt: string) {
    return new Date(deletedAt).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

export function TrashBatchCard({
    batch,
    canRestore,
    isRestoring,
    disabled,
    onRestore,
}: TrashBatchCardProps) {
    const { theme } = useTheme();
    const styles = createStyles(theme);

    const [isExpanded, setIsExpanded] = useState(false);

    // A delete always starts from one thing, so there is one root: the note, or
    // the folder everything else was under.
    const [root] = buildTree(batch.folders, batch.notes);

    if (!root) return null;

    const contents = root.kind === "folder" ? root.children : [];

    function renderContents(nodes: TreeNode[], depth: number) {
        return nodes.map((node) => (
            <View key={`${node.kind}:${node.id}`}>
                <View style={[styles.item, { paddingLeft: depth * 14 }]}>
                    <MaterialCommunityIcons
                        name={node.kind === "folder" ? "folder-outline" : "file-outline"}
                        size={14}
                        color={theme.foreground}
                    />
                    <Text style={styles.itemText} numberOfLines={1}>
                        {labelOf(node)}
                    </Text>
                </View>

                {node.kind === "folder" && renderContents(node.children, depth + 1)}
            </View>
        ));
    }

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Pressable
                    onPress={() => setIsExpanded((current) => !current)}
                    disabled={contents.length === 0}
                    style={({ pressed }) => [styles.summary, { opacity: pressed ? 0.6 : 1 }]}
                >
                    <MaterialCommunityIcons
                        name={
                            root.kind === "note"
                                ? "file-outline"
                                : isExpanded
                                  ? "folder-open-outline"
                                  : "folder-outline"
                        }
                        size={20}
                        color={theme.foreground}
                    />

                    <View style={styles.text}>
                        <Text style={styles.name} numberOfLines={1}>
                            {labelOf(root)}
                        </Text>
                        {root.kind === "folder" && (
                            <Text style={styles.caption}>{describeContents(batch)}</Text>
                        )}
                        <Text style={styles.caption}>
                            Deleted {formatDeletedAt(batch.deletedAt)}
                        </Text>
                    </View>
                </Pressable>

                {canRestore && (
                    <Pressable
                        onPress={onRestore}
                        disabled={disabled || isRestoring}
                        hitSlop={8}
                        style={({ pressed }) => [
                            styles.restore,
                            { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 },
                        ]}
                    >
                        {isRestoring ? (
                            <ActivityIndicator color={theme.primary} size="small" />
                        ) : (
                            <Text style={styles.restoreText}>Restore</Text>
                        )}
                    </Pressable>
                )}
            </View>

            {isExpanded && <View style={styles.contents}>{renderContents(contents, 0)}</View>}
        </View>
    );
}

function createStyles(theme: Theme) {
    return StyleSheet.create({
        card: {
            paddingVertical: 12,
            paddingHorizontal: 14,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: theme.subtleBorder,
        },
        header: {
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
        },
        summary: {
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
        },
        text: {
            flex: 1,
            gap: 2,
        },
        name: {
            fontSize: 15,
            fontWeight: "600",
            color: theme.foreground,
        },
        caption: {
            fontSize: 12,
            color: theme.foreground,
            opacity: 0.5,
        },
        restore: {
            minWidth: 56,
            alignItems: "center",
            paddingVertical: 6,
        },
        restoreText: {
            fontSize: 14,
            fontWeight: "600",
            color: theme.primary,
        },
        contents: {
            marginTop: 10,
            paddingLeft: 32,
        },
        item: {
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingVertical: 5,
        },
        itemText: {
            flex: 1,
            fontSize: 13,
            color: theme.foreground,
        },
    });
}
