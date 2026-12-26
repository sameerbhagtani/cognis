import env from "./env.js";

/** The sites whose pages may call this API from a browser. */
export const BROWSER_ORIGINS = [env.CLIENT_URL, env.WEB_APP_URL];
