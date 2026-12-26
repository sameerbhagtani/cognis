const OPEN = "<<sources:";
const CLOSE = ">>";

/**
 * Asks the model to report which notes it used.
 *
 * Only it knows. Everything it was *given* is a poor stand-in: a small
 * workspace is sent whole, and a search always returns its nearest chunks
 * whether or not any of them are near.
 *
 * Reported at the end, so it describes the answer actually written rather than
 * predicting one, and as numbers because titles need not be unique.
 */
export const SOURCES_INSTRUCTIONS = `Each note below is numbered, like "[3] Title". After your answer, on a new line, list the numbers of the notes your answer actually took information from:

${OPEN} 3, 7${CLOSE}

List only notes whose contents you used, not ones that are merely related or that you only mentioned by name. If you used none, write ${OPEN} none${CLOSE}. Always finish with this line. It is removed before the user sees your answer, so never refer to it or to the numbers.`;

/** Repeated beside the question: past answers in the history don't show the line. */
export const SOURCES_REMINDER = `(End with the ${OPEN} ...${CLOSE} line.)`;

export type SourceMarkerFilter = {
    /** Takes a fragment, and returns what of it can be shown. */
    push: (delta: string) => string;
    /** Call once the stream ends. Returns any text still being held back. */
    finish: () => string;
    /** Every number reported, in order. */
    numbers: () => number[];
};

/** How much of the end of `text` could be the beginning of a marker. */
function partialOpenLength(text: string): number {
    for (let length = Math.min(OPEN.length - 1, text.length); length > 0; length -= 1) {
        if (text.endsWith(OPEN.slice(0, length))) return length;
    }

    return 0;
}

/**
 * Takes the source line out of an answer while it streams. A marker arrives in
 * several fragments, so anything that might be the start of one is held back
 * until it is clear whether it is.
 */
export function createSourceMarkerFilter(): SourceMarkerFilter {
    let pending = "";
    const found: number[] = [];

    function push(delta: string): string {
        pending += delta;
        let visible = "";

        for (;;) {
            const start = pending.indexOf(OPEN);

            if (start === -1) {
                const held = partialOpenLength(pending);
                visible += pending.slice(0, pending.length - held);
                pending = pending.slice(pending.length - held);

                return visible;
            }

            visible += pending.slice(0, start);
            pending = pending.slice(start);

            const end = pending.indexOf(CLOSE);
            if (end === -1) return visible;

            const listed = pending.slice(OPEN.length, end).match(/\d+/g) ?? [];
            found.push(...listed.map(Number));
            pending = pending.slice(end + CLOSE.length);
        }
    }

    function finish(): string {
        // A marker cut off by the length limit is dropped whole: its last number
        // may be missing digits, and would name the wrong note.
        const rest = pending.startsWith(OPEN) ? "" : pending;
        pending = "";

        return rest;
    }

    return { push, finish, numbers: () => found };
}

/** Turns reported numbers back into note ids, ignoring any that don't exist. */
export function resolveSourceNumbers(numbers: number[], sourceNoteIds: string[]): string[] {
    const ids = numbers
        .map((number) => sourceNoteIds[number - 1])
        .filter((id): id is string => id !== undefined);

    return [...new Set(ids)];
}
