# Deploying

The whole production stack runs from `deploy/compose.yaml` on one server with Docker installed. Nothing else needs installing on the host.

To run it from a machine at home instead, see [On a home server](#on-a-home-server).

| Service    | What it is                                                         |
| ---------- | ------------------------------------------------------------------ |
| `web`      | Caddy. Serves `cognis.in`, proxies `api.cognis.in`, handles HTTPS  |
| `api`      | The Express + Socket.IO server                                     |
| `worker`   | The note indexing loop                                             |
| `purge`    | Empties expired trash daily at 03:00 UTC                           |
| `migrate`  | Applies database migrations on every start, then exits             |
| `postgres` | PostgreSQL 17 with pgvector. Not reachable from outside the server |

## First deploy

1. Point DNS at the server: `A` records for `cognis.in`, `www.cognis.in` and `api.cognis.in`.

    On Cloudflare, set them to **DNS only** (grey cloud). With proxying on, every visitor appears to come from Cloudflare's addresses, and the API's rate limits start counting them as one person. See "Running behind a proxy" in [`docs/phase1/doc.md`](../docs/phase1/doc.md).

2. Open ports 80 and 443 (TCP), and 443 UDP for HTTP/3.
3. Create the env file:

    ```bash
    cd deploy
    cp .env.example .env
    ```

    Fill it in. Generate the two secrets with `openssl rand -hex 24` (database password) and `openssl rand -base64 32` (auth secret).

4. Start everything:

    ```bash
    docker compose up -d --build
    ```

Caddy requests certificates on first start, which only works once DNS resolves to this server.

## Updating

```bash
git pull
cd deploy
docker compose up -d --build
```

Migrations run automatically before the API restarts.

## On a home server

The setup above expects a server with a public address and ports 80 and 443 free. `compose.home.yaml` adapts it for a machine at home that has neither:

- A **Cloudflare Tunnel** carries `api.cognis.in` to the API, so the router needs no open ports. Cloudflare handles HTTPS, and Caddy doesn't run.
- **Vercel** hosts the landing page, so `cognis.in` stays up when the home server is off.
- The images are **built on another machine** and copied over, which spares a slow server the work.

### Landing page

Import the repository in Vercel with `apps/landing` as the root directory, then add `cognis.in` and `www.cognis.in` as domains. Every push to `main` redeploys it.

`apps/landing/vercel.json` holds the `/download` redirect that the `Caddyfile` handles on a normal server. Change one and the other has to follow.

### API

1. On the server, make a folder holding `compose.yaml`, `compose.home.yaml` and a filled-in `.env`. Add this line to the `.env`, so plain `docker compose` commands use both files:

    ```bash
    COMPOSE_FILE=compose.yaml:compose.home.yaml
    ```

2. On the machine that builds, from the repository root:

    ```bash
    docker build --target api -t cognis-api .
    docker build --target migrate -t cognis-migrate .
    docker save cognis-api cognis-migrate | gzip | ssh user@server 'gunzip | docker load'
    ```

3. On the server, in that folder:

    ```bash
    docker compose up -d
    ```

4. In the Cloudflare dashboard, give the tunnel a public hostname: `api.cognis.in`, pointing at `http://localhost:5000`.

To update, repeat steps 2 and 3, copying the compose files again if they changed.

The API listens on `127.0.0.1` only, so the tunnel is the one way in. Keep it that way: `TRUST_PROXY_HOPS=1` relies on Cloudflare having written the last address in `X-Forwarded-For`. A request that arrives with a forged header still gets the right address from Express, while Better Auth sees two addresses, trusts neither, and puts it in one bucket shared by all such requests.

## The web app

`app.cognis.in` is the mobile app's code built for a browser. Vercel hosts it, whichever way the API is deployed. The API has to be running a version that knows about `WEB_APP_URL` first, with the `compose.yaml` that sets it, or the browser refuses every request.

1. Import the repository in Vercel as a second project, with `apps/mobile` as the root directory. `apps/mobile/vercel.json` holds the build settings, including the API's address, so there is nothing to fill in.
2. Add `app.cognis.in` as its domain, and the DNS record Vercel asks for.

Every push to `main` redeploys it. Preview deployments load but can't sign in: the API only accepts requests from `app.cognis.in`.

It has to stay on a subdomain of `cognis.in`. The session cookie belongs to `api.cognis.in`, and browsers don't send it along from an unrelated site such as `*.vercel.app`.

## Releasing the Android app

The landing page's download button points at the newest GitHub release, so publishing one is all it takes. Nothing here needs redeploying.

1. Raise `version` in `apps/mobile/app.json`. EAS raises Android's own build number by itself.
2. Build the APK. The production profile already points it at `https://api.cognis.in`:

    ```bash
    cd apps/mobile
    eas build --profile production --platform android
    ```

3. Download it, name it exactly `cognis.apk`, and attach it to a new release:

    ```bash
    gh release create v1.1.0 cognis.apk --title "Cognis 1.1.0"
    ```

Always build with the same EAS keystore. Android refuses to install an update signed with a different one over the existing app.

## Day to day

```bash
docker compose ps                    # what's running
docker compose logs -f api           # follow a service's logs
docker compose exec api node bundle/jobs/purgeTrash.mjs   # purge now
```

## Backups

The database lives in the `cognis-prod_postgres_data` volume, which only exists on this server. Dump it somewhere else regularly:

```bash
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > cognis-$(date +%F).dump
```

Don't delete the `cognis-prod_caddy_data` volume either: it holds the HTTPS certificates, and Let's Encrypt rate-limits re-issuing them.
