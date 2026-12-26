import type { Folder, Note } from "@/modules/note/types";

/**
 * Everything one delete action sent to the trash: a single note, or a folder
 * with all that was in it. Restored as a unit, never item by item.
 */
export type TrashBatch = {
    deletedBatchId: string;
    deletedAt: string;
    folders: Folder[];
    notes: Note[];
};
