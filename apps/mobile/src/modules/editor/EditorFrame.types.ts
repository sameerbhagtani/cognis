import type { EditorApi, EditorEvent, EditorTheme } from "@cognis/editor-web/protocol";

export type EditorFrameHandle = {
    /** Runs one of the editor's own functions inside its document. */
    call: <Method extends keyof EditorApi>(
        method: Method,
        ...args: Parameters<EditorApi[Method]>
    ) => void;
};

export type EditorFrameProps = {
    /** Read once, before the document's scripts run. */
    initialTheme: EditorTheme;
    onEvent: (event: EditorEvent) => void;
};
