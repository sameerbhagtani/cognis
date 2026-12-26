import { useEffect, useRef } from "react";

import { onReconnect } from "./client";

/**
 * Runs `callback` each time a dropped connection comes back. Held in a ref so a
 * re-render never resubscribes, and the call always sees current state.
 */
export function useReconnect(callback: () => void) {
    const callbackRef = useRef(callback);

    useEffect(() => {
        callbackRef.current = callback;
    });

    useEffect(() => onReconnect(() => callbackRef.current()), []);
}
