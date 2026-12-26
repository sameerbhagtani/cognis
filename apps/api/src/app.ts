import express, { type Application } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";

import apiRoutes from "./modules/index.js";

import notFoundHandler from "./shared/middlewares/notFoundHandler.js";
import errorHandler from "./shared/middlewares/errorHandler.js";

import env from "./shared/config/env.js";
import { BROWSER_ORIGINS } from "./shared/config/origins.js";

export default function createServerApplication(): Application {
    const app = express();

    app.set("trust proxy", env.TRUST_PROXY_HOPS);

    app.use(
        cors({
            origin: BROWSER_ORIGINS,
            credentials: true,
            // Browsers hide it from a page on another origin unless told not to.
            exposedHeaders: ["Retry-After"],
        }),
    );

    // Must stay ahead of express.json(): Better Auth reads the raw request body.
    app.all("/api/auth/*splat", toNodeHandler(auth));

    // Notes are free-form text; body-parser's 100kb default is low for a long one.
    app.use(express.json({ limit: "1mb" }));
    app.use(cookieParser());

    app.get("/api/health", (_req, res) => {
        return res.status(200).json({ status: "ok" });
    });

    app.use("/api", apiRoutes);

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}
