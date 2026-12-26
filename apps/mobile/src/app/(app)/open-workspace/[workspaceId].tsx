import { useLocalSearchParams } from "expo-router";

import OpenWorkspace from "@/modules/workspace/screens/OpenWorkspace";

/** Opened by the link in an invite email, via the API's /api/open/workspace. */
export default function OpenWorkspaceRoute() {
    const { workspaceId } = useLocalSearchParams<{ workspaceId: string }>();

    return <OpenWorkspace workspaceId={workspaceId} />;
}
