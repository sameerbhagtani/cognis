import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

import type { EditorCommand, EditorEvent } from "@cognis/editor-web/protocol";

import useTheme from "@/lib/theme/useTheme";
import { EditorFrame } from "./EditorFrame";

import type { EditorFrameHandle } from "./EditorFrame.types";

export type CognisEditorHandle = {
    exec: (command: EditorCommand) => void;
    getContent: () => Promise<string>;
    /** Drops focus inside the editor - also what clears Android's selection handle. */
    blur: () => void;
};

type CognisEditorProps = {
    /** Read once, when the bridge signals ready. A different note is a different
     *  component instance (key it by note id), not a prop update. */
    initialContent: string;
    readOnly?: boolean;
    onChange?: (content: string) => void;
    onLinkPress?: (url: string) => void;
};

function randomMessageId() {
    return Math.random().toString(36).slice(2);
}

export const CognisEditor = forwardRef<CognisEditorHandle, CognisEditorProps>(function CognisEditor(
    { initialContent, readOnly = false, onChange, onLinkPress },
    ref,
) {
    const { themeMode } = useTheme();

    const frameRef = useRef<EditorFrameHandle>(null);
    const pendingGets = useRef(new Map<string, (content: string) => void>());
    const initialContentRef = useRef(initialContent);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        if (ready) frameRef.current?.call("setContent", initialContentRef.current);
    }, [ready]);

    useEffect(() => {
        if (ready) frameRef.current?.call("setReadOnly", readOnly);
    }, [ready, readOnly]);

    useEffect(() => {
        if (ready) frameRef.current?.call("setTheme", themeMode);
    }, [ready, themeMode]);

    useImperativeHandle(ref, () => ({
        exec(command) {
            frameRef.current?.call("exec", command);
        },
        getContent() {
            return new Promise((resolve) => {
                const messageId = randomMessageId();
                pendingGets.current.set(messageId, resolve);
                frameRef.current?.call("getContent", messageId);
            });
        },
        blur() {
            frameRef.current?.call("blur");
        },
    }));

    function handleEvent(message: EditorEvent) {
        switch (message.type) {
            case "ready":
                setReady(true);
                return;
            case "change":
                onChange?.(message.payload.content);
                return;
            case "getContentResult": {
                const resolve = pendingGets.current.get(message.payload.messageId);
                resolve?.(message.payload.content);
                pendingGets.current.delete(message.payload.messageId);
                return;
            }
            case "linkClick":
                onLinkPress?.(message.payload.url);
                return;
        }
    }

    return <EditorFrame ref={frameRef} initialTheme={themeMode} onEvent={handleEvent} />;
});
