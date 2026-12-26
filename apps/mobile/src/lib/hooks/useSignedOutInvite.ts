import { useEffect, useRef } from "react";
import { useLinkingURL } from "expo-linking";

import { asyncStorage, STORAGE_KEYS } from "@/lib/storage";

const INVITE_LINK = /\/open-workspace\/([^/?#]+)/;

/**
 * Keeps an invite link from being forgotten when it's opened while signed out.
 * The router sends that visitor to sign in and drops where they were headed, so
 * the workspace is saved as the active one, which is where the app opens next.
 * One the account can't see is ignored when its list of workspaces loads.
 *
 * Takes null while it isn't known yet whether anyone is signed in. Has to be
 * called above the navigator, which changes the address once it renders.
 */
export function useSignedOutInvite(isLoggedIn: boolean | null) {
    const url = useLinkingURL();
    const handledUrlRef = useRef<string | null>(null);

    useEffect(() => {
        if (isLoggedIn === null || !url || url === handledUrlRef.current) return;

        // Marked even when signed in, where the link's own screen deals with it.
        // Otherwise signing out later would bring the same invite back.
        handledUrlRef.current = url;

        const workspaceId = INVITE_LINK.exec(url)?.[1];

        if (workspaceId && !isLoggedIn) {
            void asyncStorage.setItem(STORAGE_KEYS.activeWorkspaceId, workspaceId);
        }
    }, [url, isLoggedIn]);
}
