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
2. Register an OAuth client as described in [OIDC callback URI](#oidc-callback-uri).
3. Create a GPG key for the repository, one per environment. It must be an RSA key. Its passphrase is `GPG_KEY_PASS`, and `GPG_PRIVATE_KEY` is the exported key encoded in base64.

   ```bash
   gpg --quick-generate-key "repository" rsa4096 sign never
   gpg --armor --export-secret-keys "repository" | base64 -w 0
   ```

4. Set the secrets `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `APPS_SECRET`, `GPG_PRIVATE_KEY`, `GPG_KEY_PASS`, `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY_ID` and `STORAGE_SECRET_ACCESS_KEY` in the GitHub environment (`production` or `preview`). `APPS_SECRET` needs at least 32 characters, for example the output of `openssl rand -base64 48`.
5. Allow browser uploads on the bucket with `r2-cors.json`, replacing the origin for the environment.

The repository signs its index with the RSA key of `GPG_PRIVATE_KEY`. On first use, the private key is stored in the `repo_signing` table of D1, encrypted with AES-256-GCM using a key derived from `APPS_SECRET`, together with its certificate. Back up these secrets: clients pin the certificate, and signing fails if `GPG_PRIVATE_KEY` or `APPS_SECRET` no longer matches the stored data.

## OIDC callback URI

The identity provider redirects back to the frontend. The callback URI is always `APP_URL` followed by `/api/auth/callback/oidc`.

The frontend forwards that request to the backend, which completes the sign-in and redirects to `APP_URL/?next=<path>`. The frontend then opens the path given in `next`.

The examples below assume that the frontend is served from `apps.example.com`, the backend from `api-apps.example.com` and the identity provider from `api-auth.example.com`.

| Environment | `APP_URL`                      | `API_URL`                          | Callback URI to register                              |
| ----------- | ------------------------------ | ---------------------------------- | ----------------------------------------------------- |
| production  | `https://apps.example.com`     | `https://api-apps.example.com`     | `https://apps.example.com/api/auth/callback/oidc`     |
| preview     | `https://dev-apps.example.com` | `https://dev-api-apps.example.com` | `https://dev-apps.example.com/api/auth/callback/oidc` |
| local       | `http://localhost:3000`        | `http://localhost:8787`            | `http://localhost:3000/api/auth/callback/oidc`        |

Register one client per environment at the identity provider:

| Setting                       | Value                               |
| ----------------------------- | ----------------------------------- |
| Client type                   | Web (confidential)                  |
| Redirect URI                  | The callback URI of the table above |
| Token endpoint authentication | `client_secret_basic`               |
| Grant type                    | Authorization code with PKCE S256   |
| Scopes                        | `openid profile email`              |

The URI must match exactly, including the scheme and port, with no trailing slash.

Then configure the backend:

- `OIDC_ISSUER`: the issuer URL, for example `https://api-auth.example.com/api/auth`. The backend reads `<OIDC_ISSUER>/.well-known/openid-configuration`. Set it in `apps/backend/wrangler.jsonc`, together with `API_URL` and `APP_URL`.
- `OIDC_CLIENT_ID` and `OIDC_CLIENT_SECRET`: the values issued for the client. Set them as secrets of the GitHub environment, or in `apps/backend/.dev.vars.local` for local development. Never commit them.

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
