import { betterAuth } from 'better-auth';
import { genericOAuth } from 'better-auth/plugins';
import type { Config } from '../config/env';
import type { AccountRepository } from '../repositories/accounts';

export const OIDC_PROVIDER_ID = 'oidc';

export function createAuth(config: Config, db: D1Database, accounts: AccountRepository, providerId = OIDC_PROVIDER_ID) {
  return betterAuth({
    baseURL: config.API_URL,
    secret: config.BETTER_AUTH_SECRET,
    database: db,
    trustedOrigins: [config.APP_URL],
    account: { accountLinking: { enabled: true, trustedProviders: [providerId] } },
    advanced: {
      cookiePrefix: config.COOKIE_PREFIX,
      crossSubDomainCookies: config.COOKIE_DOMAIN ? { enabled: true, domain: config.COOKIE_DOMAIN } : { enabled: false },
    },
    databaseHooks: {
      session: {
        create: {
          after: async (session) => {
            const user = await db.prepare('SELECT * FROM "user" WHERE id = ?').bind(session.userId).first<Record<string, any>>();
            if (user) await accounts.saveProfile({ id: user.id, name: user.name, email: user.email, image: user.image });
          },
        },
      },
    },
    plugins: [
      genericOAuth({
        config: [
          {
            providerId,
            discoveryUrl: `${config.OIDC_ISSUER}/.well-known/openid-configuration`,
            clientId: config.OIDC_CLIENT_ID,
            clientSecret: config.OIDC_CLIENT_SECRET,
            redirectURI: `${config.APP_URL}/api/auth/callback/${providerId}`,
            authentication: 'basic',
            scopes: ['openid', 'profile', 'email'],
            pkce: true,
          },
        ],
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
