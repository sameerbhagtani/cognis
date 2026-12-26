import { Router } from "express";

import env from "../../shared/config/env.js";
import parseUuidParam from "../../shared/utils/parseUuidParam.js";

import type { Request, Response } from "express";

// Development builds register their own scheme, so both apps can be installed
// at once. Matches `scheme` in apps/mobile/app.config.ts.
const APP_SCHEME = env.NODE_ENV === "development" ? "cognis-dev" : "cognis";

const router = Router();

/**
 * Where the invite email's link points. Mail clients strip links that don't
 * start with http, so an email can't link to cognis:// itself; this forwards to
 * it instead, as Better Auth does for its verification and reset links.
 *
 * Public, because it opens in a browser that has no session. It gives nothing
 * away: the id comes from the caller, and the app checks access once it's open.
 */
router.get("/workspace/:workspaceId", (req: Request<{ workspaceId: string }>, res: Response) => {
    const workspaceId = parseUuidParam(req.params.workspaceId, "workspaceId");

    return res.redirect(`${APP_SCHEME}://open-workspace/${workspaceId}`);
});

export default router;
