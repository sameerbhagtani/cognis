/** Formatting commands the host can ask the editor to run. */
export type EditorCommand =
    | "bold"
    | "italic"
    | "strikethrough"
    | "code"
    | "heading"
    | "bulletList"
    | "orderedList"
    | "checklist"
    | "blockquote"
    | "link";

/**
 * Which of the bundled palettes the editor paints with. `@atomic-editor/editor`
 * ships both and opts in to the light one through a `data-theme` attribute on
 * an ancestor of the editor; dark is its default.
 */
export type EditorTheme = "light" | "dark";

/** What the editor puts on `window.cognisEditor` for its host to call. */
export type EditorApi = {
    setContent: (content: string) => void;
    getContent: (messageId: string) => void;
    setReadOnly: (readOnly: boolean) => void;
    setTheme: (theme: EditorTheme) => void;
    exec: (command: EditorCommand) => void;
    blur: () => void;
};

/** Events the editor sends back to its host via postMessage. */
export type EditorEvent =
    | { type: "ready" }
    | { type: "change"; payload: { content: string } }
    | { type: "getContentResult"; payload: { messageId: string; content: string } }
    | { type: "linkClick"; payload: { url: string } };
