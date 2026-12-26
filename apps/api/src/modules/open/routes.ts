import { Router } from "express";

import env from "../../shared/config/env.js";
import parseUuidParam from "../../shared/utils/parseUuidParam.js";

import type { Request, Response } from "express";

// Development builds have their own identity, so both apps can be installed at
// once. Matches apps/mobile/app.config.ts.
const ANDROID_APP =
    env.NODE_ENV === "development"
        ? { scheme: "cognis-dev", package: "com.cognis.app.dev" }
        : { scheme: "cognis", package: "com.cognis.app" };

const router = Router();

/**
 * Android's own form of link: opens the app at this path if it's installed, and
 * the fallback in the browser if it isn't. A plain cognis:// link has no
 * fallback, so without the app it does nothing at all.
 */
function buildAndroidLink(path: string, fallbackUrl: string) {
    const { scheme, package: packageName } = ANDROID_APP;
    const fallback = encodeURIComponent(fallbackUrl);

    return `intent://${path}#Intent;scheme=${scheme};package=${packageName};S.browser_fallback_url=${fallback};end`;
}

/**
 * Where the invite email's link points. An email can't know what it will be
 * opened on, so this decides once it is: the app on Android, which is the only
 * phone it runs on, and the web app everywhere else.
 *
 * Public, because it opens in a browser that has no session. It gives nothing
 * away: the id comes from the caller, and the app checks access once it's open.
 */
router.get("/workspace/:workspaceId", (req: Request<{ workspaceId: string }>, res: Response) => {
    const workspaceId = parseUuidParam(req.params.workspaceId, "workspaceId");

    const path = `open-workspace/${workspaceId}`;
    const webUrl = `${env.WEB_APP_URL}/${path}`;
    const isAndroid = /android/i.test(req.get("user-agent") ?? "");

    res.vary("User-Agent");

    return res.redirect(isAndroid ? buildAndroidLink(path, webUrl) : webUrl);
});

export default router;
