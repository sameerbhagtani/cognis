import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useSegments } from "expo-router";
import { Drawer } from "expo-router/drawer";

import { ChatsProvider } from "@/lib/chat";
import { NotesProvider } from "@/lib/notes";
import useTheme from "@/lib/theme/useTheme";
import { useWorkspace, WorkspaceProvider } from "@/lib/workspace";
import { CustomDrawerContent } from "@/modules/drawer";
import CreateWorkspace from "@/modules/workspace/screens/CreateWorkspace";
import WorkspacesUnavailable from "@/modules/workspace/screens/WorkspacesUnavailable";

export default function AppLayout() {
    return (
        <WorkspaceProvider>
            <NotesProvider>
                <ChatsProvider>
                    <AppShell />
                </ChatsProvider>
            </NotesProvider>
        </WorkspaceProvider>
    );
}

/**
 * Split out so it can read the workspace context its own parent provides.
 *
 * A user with no workspaces gets the create screen in place of the app rather
 * than being navigated to it: there is nothing behind it to go back to, and the
 * shell swaps itself back in as soon as the list stops being empty.
 *
 * A list that failed to load is empty too, but says nothing about what the user
 * has, so it must never be mistaken for having none.
 */
function AppShell() {
    const { theme } = useTheme();
    const { isLoading, workspaces, error, refresh } = useWorkspace();
    const segments: string[] = useSegments();

    // Someone who just signed up is on the create screen when their first invite
    // arrives. The drawer isn't rendered there, so neither is the screen its link
    // leads to. Refreshing brings the drawer in, which then opens that screen.
    const isInviteWaiting =
        !isLoading && workspaces.length === 0 && segments.includes("open-workspace");

    useEffect(() => {
        if (isInviteWaiting) void refresh();
    }, [isInviteWaiting, refresh]);

    if (isLoading) {
        return (
            <View style={[styles.centered, { backgroundColor: theme.background }]}>
                <ActivityIndicator color={theme.primary} />
            </View>
        );
    }

    if (workspaces.length === 0 && error) {
        return <WorkspacesUnavailable message={error} />;
    }

    if (workspaces.length === 0) {
        return <CreateWorkspace onboarding />;
    }

    return (
        <Drawer
            drawerContent={(props) => <CustomDrawerContent {...props} />}
            screenOptions={{
                headerShown: false,
                drawerStyle: { backgroundColor: theme.background },
            }}
        >
            <Drawer.Screen name="index" options={{ title: "Notes" }} />
            <Drawer.Screen name="note/[noteId]" options={{ title: "Note" }} />
            <Drawer.Screen name="chat/index" options={{ title: "AI" }} />
            <Drawer.Screen name="chat/[chatId]" options={{ title: "Chat" }} />
            <Drawer.Screen name="trash" options={{ title: "Trash" }} />
            <Drawer.Screen name="settings" options={{ title: "Settings" }} />
            <Drawer.Screen name="workspace/[workspaceId]" options={{ title: "Workspace" }} />
            <Drawer.Screen name="create-workspace" options={{ title: "New workspace" }} />
            <Drawer.Screen name="open-workspace/[workspaceId]" options={{ title: "Workspace" }} />
        </Drawer>
    );
}

const styles = StyleSheet.create({
    centered: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
});
