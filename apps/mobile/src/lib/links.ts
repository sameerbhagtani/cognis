import { Linking } from "react-native";

import { showAlert } from "./alert";

const ALLOWED_LINK = /^(https?:\/\/|mailto:|tel:)./i;
const EMAIL = /^[^\s/:@?#]+@[^\s/:@]+\.[^\s/:@]+$/;
const BARE_DOMAIN = /^[^\s/:@?#]+\.[^\s/:@?#.]{2,}([/:?#]|$)/;

/**
 * Turns a link as somebody typed it into one Android can open, or null if it
 * isn't a kind we open. Android picks the app by scheme, so `example.com` needs
 * one adding, and any other scheme is refused: a note can be written by anyone
 * in the workspace, and shouldn't be able to reach into whichever app claims it.
 */
export function resolveLink(raw: string): string | null {
    // Markdown allows a destination to be wrapped in <>, which is also the only
    // way for one to contain spaces.
    const link = raw
        .trim()
        .replace(/^<(.*)>$/, "$1")
        .replace(/\s/g, "%20");

    if (ALLOWED_LINK.test(link)) return link;
    if (EMAIL.test(link)) return `mailto:${link}`;
    if (BARE_DOMAIN.test(link)) return `https://${link}`;

    return null;
}

/** Opens a link in the browser, or in the app that handles it. */
export async function openLink(raw: string) {
    const link = resolveLink(raw);

    if (!link) {
        showAlert("Can't open this link", `"${raw}" isn't a web, email or phone link.`);
        return;
    }

    try {
        await Linking.openURL(link);
    } catch {
        showAlert("Can't open this link", `Nothing on this device can open "${raw}".`);
    }
}
