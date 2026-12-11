/**
 * OpenID Connect helpers for a deployment whose users sign in through an
 * external identity provider such as Keycloak (OP-3381).
 *
 * Configured under `auth.oidc` in the fe-core module configuration:
 *
 *   {
 *     "issuer": "https://kc.example.org/realms/openimis",
 *     "clientId": "openimis-fe",
 *     "endSessionEndpoint": "...",      // optional, Keycloak's path by default
 *     "postLogoutRedirectUri": "..."     // optional, the app's /login by default
 *   }
 *
 * Nothing here is used unless `issuer` and `clientId` are both set.
 */

/** sessionStorage key the OIDC login keeps the id token under. */
export const OIDC_ID_TOKEN_KEY = "openimis.oidc.id_token";

const trimSlashes = (value) => value.replace(/\/+$/, "");

/** The `auth.oidc` block when it is usable, otherwise null. */
export function oidcConfig(modulesManager) {
  const config = modulesManager?.getConf("fe-core", "auth.oidc", null);
  if (!config?.issuer || !config?.clientId) {
    return null;
  }
  return config;
}

/**
 * Where to send the browser to end the identity provider's session, or null
 * when no provider is configured.
 *
 * Ending only the openIMIS session is not enough: the provider keeps its own
 * single-sign-on session, and its next silent login would return a token
 * carrying the same session id (`sid`) the openIMIS logout has just revoked.
 */
export function oidcEndSessionUrl(config, { origin, basePath = "", idToken = null } = {}) {
  if (!config?.issuer || !config?.clientId) {
    return null;
  }
  const endpoint = config.endSessionEndpoint || `${trimSlashes(config.issuer)}/protocol/openid-connect/logout`;
  const postLogout = config.postLogoutRedirectUri || `${origin}${trimSlashes(basePath)}/login`;
  const url = new URL(endpoint);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("post_logout_redirect_uri", postLogout);
  if (idToken) {
    url.searchParams.set("id_token_hint", idToken);
  }
  return url.toString();
}

/** The stored id token, which the OIDC login will write; null until then. */
export function storedIdToken() {
  try {
    return window.sessionStorage.getItem(OIDC_ID_TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Forget the id token: it must not outlive the session it belonged to. */
export function forgetIdToken() {
  try {
    window.sessionStorage.removeItem(OIDC_ID_TOKEN_KEY);
  } catch {
    // Storage blocked: there is nothing to forget.
  }
}
