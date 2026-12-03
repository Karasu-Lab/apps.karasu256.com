# apps.karasu256.com

This repository is included in [Karasu-Lab/Karasu-Lab](https://github.com/Karasu-Lab/Karasu-Lab) as a submodule under `apps/apps.karasu256.com`.

A self-hosted F-Droid repository and app metadata API.

| Path                | Contents                                   |
| ------------------- | ------------------------------------------ |
| `apps/backend`      | ElysiaJS Worker (D1, R2)                   |
| `apps/frontend`     | Next.js Worker (OpenNext)                  |
| `packages/contract` | Shared schemas                             |
| `action`            | Composite action that deploys a signed APK |

## Commands

```bash
pnpm test
pnpm typecheck
pnpm format
```

## Setup per environment

1. Create the D1 database and R2 bucket, and put the database id into `apps/backend/wrangler.jsonc`.
2. Register an OAuth client with redirect URI `<API_URL>/api/auth/callback/oidc` and `client_secret_basic`.
3. Create the repository signing key. Keep a backup: clients pin its certificate.

   ```bash
   openssl req -x509 -newkey rsa:4096 -sha256 -days 10000 -nodes -subj "/CN=repository" -keyout repo-key.pem -out repo-cert.pem
   ```

4. Set the secrets `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`, `REPO_SIGNING_KEY` and `REPO_SIGNING_CERT` in the GitHub environment (`production` or `preview`).
5. Allow browser uploads on the bucket with `r2-cors.json`, replacing the origin for the environment.

## Deploying an app

Register the signing certificate digests in `/settings/signing`, issue a token in `/settings`, then:

```yaml
- uses: Karasu-Lab/apps.karasu256.com/action@main
  with:
    api-url: ${{ vars.APPS_API_URL }}
    token: ${{ secrets.APPS_DEPLOY_TOKEN }}
    apk: app/build/outputs/apk/release/app-release.apk
```

The server does not read APK contents. Package metadata and certificate digests are the values declared by the uploader; the server verifies that each stored object matches its declared size and SHA-256.
