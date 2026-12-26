import { api } from "@/lib/api";

import type { ApiSuccess } from "@/lib/api";
import type { TrashBatch } from "../types";

/** Any member can look. Newest deletion first. */
export async function fetchTrash(workspaceId: string): Promise<TrashBatch[]> {
    const { data } = await api.get<ApiSuccess<TrashBatch[]>>(`/workspaces/${workspaceId}/trash`);

    return data.data;
}

/**
 * Owners and editors only. Refused with a 409 while the folder it belongs in is
 * itself in the trash, since it would come back somewhere unreachable.
 */
export async function restoreTrashBatch(deletedBatchId: string): Promise<void> {
    await api.post(`/trash/${deletedBatchId}/restore`);
}
