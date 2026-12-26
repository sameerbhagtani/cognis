import {
    forwardRef,
    useEffectEvent,
    useImperativeHandle,
    useLayoutEffect,
    useRef,
    useState,
    type CSSProperties,
} from "react";

import { editorHtml } from "@cognis/editor-web";
import type { EditorTheme } from "@cognis/editor-web/protocol";

import type { EditorFrameHandle, EditorFrameProps } from "./EditorFrame.types";

/**
 * Gives the document what a WebView would have: the theme and a
 * `ReactNativeWebView` to post to, both ahead of its own scripts, and a way to
 * be called from outside.
 */
function buildDocument(theme: EditorTheme) {
    const bridge = `<script>
        window.__cognisTheme = ${JSON.stringify(theme)};
        window.ReactNativeWebView = {
            postMessage: function (message) {
                window.parent.postMessage(message, "*");
            },
        };
        window.addEventListener("message", function (event) {
            if (event.source !== window.parent) return;
            window.cognisEditor[event.data.method].apply(null, event.data.args);
        });
    </script>`;

    return editorHtml.replace("<head>", () => `<head>${bridge}`);
}

/** Hosts the editor's document in a browser, where there is no WebView. */
export const EditorFrame = forwardRef<EditorFrameHandle, EditorFrameProps>(function EditorFrame(
    { initialTheme, onEvent },
    ref,
) {
    const iframeRef = useRef<HTMLIFrameElement>(null);

    // Built once: a new srcDoc reloads the frame, losing what was typed.
    const [html] = useState(() => buildDocument(initialTheme));

    const onMessage = useEffectEvent((event: MessageEvent) => {
        if (event.source !== iframeRef.current?.contentWindow) return;

        onEvent(JSON.parse(event.data));
    });

    // A layout effect so it is listening before the frame can load and say it's
    // ready, which it only does once.
    useLayoutEffect(() => {
        const listener = (event: MessageEvent) => onMessage(event);

        window.addEventListener("message", listener);

        return () => window.removeEventListener("message", listener);
    }, []);

    useImperativeHandle(ref, () => ({
        call(method, ...args) {
            // "*" because a sandboxed frame has no origin to name. It can only
            // be the document above.
            iframeRef.current?.contentWindow?.postMessage({ method, args }, "*");
        },
    }));

    return (
        <iframe
            ref={iframeRef}
            title="Note editor"
            srcDoc={html}
            // Anyone in the workspace can write a note. Without
            // allow-same-origin, nothing in one can reach this page or call the
            // API as whoever is reading it.
            sandbox="allow-scripts"
            style={frameStyle}
        />
    );
});

const frameStyle: CSSProperties = {
    flex: 1,
    width: "100%",
    border: "none",
    backgroundColor: "transparent",
};
