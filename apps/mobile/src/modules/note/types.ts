/**
 * Mirrors the `note` and `folder` rows the API returns. Timestamps are strings:
 * they arrive as JSON and nothing revives them into Dates.
 *
 * Both carry `deletedAt`/`deletedBatchId`, which are only ever set on rows from
 * the trash endpoint - every other list returns live rows alone.
 */
export type Note = {
    id: string;
    workspaceId: string;
    folderId: string | null;
    title: string;
    content: string | null;
    deletedAt: string | null;
    deletedBatchId: string | null;
    createdAt: string;
    updatedAt: string;
};

export type Folder = {
    id: string;
    workspaceId: string;
    parentFolderId: string | null;
    name: string;
    deletedAt: string | null;
    deletedBatchId: string | null;
    createdAt: string;
    updatedAt: string;
};
