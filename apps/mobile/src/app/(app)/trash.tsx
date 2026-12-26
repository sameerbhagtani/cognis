import { useWorkspace } from "@/lib/workspace";
import TrashScreen from "@/modules/trash/screens/TrashScreen";

export default function TrashRoute() {
    const { activeWorkspace } = useWorkspace();

    if (!activeWorkspace) return null;

    // Keyed by id so switching workspace starts over instead of showing one
    // workspace's trash under another's name while the new list loads.
    return <TrashScreen key={activeWorkspace.id} workspace={activeWorkspace} />;
}
