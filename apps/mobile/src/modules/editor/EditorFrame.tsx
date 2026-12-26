import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { WebView } from "react-native-webview";

import { editorHtml } from "@cognis/editor-web";

import type { EditorFrameHandle, EditorFrameProps } from "./EditorFrame.types";

/** Hosts the editor's document on a phone. EditorFrame.web.tsx does it in a browser. */
export const EditorFrame = forwardRef<EditorFrameHandle, EditorFrameProps>(function EditorFrame(
    { initialTheme, onEvent },
    ref,
) {
    const webviewRef = useRef<WebView>(null);

    // Held at its first value: it only seeds the document, and changing it later
    // would have no effect without a reload.
    const [seededTheme] = useState(initialTheme);

    useImperativeHandle(ref, () => ({
        call(method, ...args) {
            const list = args.map((arg) => JSON.stringify(arg)).join(", ");

            webviewRef.current?.injectJavaScript(`window.cognisEditor.${method}(${list}); true;`);
        },
    }));

    return (
        <WebView
            ref={webviewRef}
            source={{ html: editorHtml }}
            // Runs ahead of the document's own scripts, which is what lets the
            // editor's first paint already be the right palette rather than
            // flashing the dark default on a light screen.
            injectedJavaScriptBeforeContentLoaded={`window.__cognisTheme = ${JSON.stringify(
                seededTheme,
            )}; true;`}
            onMessage={(event) => onEvent(JSON.parse(event.nativeEvent.data))}
            style={styles.webview}
            keyboardDisplayRequiresUserAction={false}
            hideKeyboardAccessoryView
        />
    );
});

const styles = StyleSheet.create({
    webview: {
        flex: 1,
        backgroundColor: "transparent",
    },
});
