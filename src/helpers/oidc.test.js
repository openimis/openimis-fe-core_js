import { afterEach, describe, expect, it } from "vitest";

import { OIDC_ID_TOKEN_KEY, forgetIdToken, oidcConfig, oidcEndSessionUrl, storedIdToken } from "./oidc";
import { mockModulesManager } from "../testing";

const KEYCLOAK = { issuer: "https://kc.example.org/realms/openimis", clientId: "openimis-fe" };
const ORIGIN = "https://imis.example.org";

describe("oidcConfig", () => {
  const withConf = (conf) =>
    mockModulesManager({ getConf: (module, key, fallback) => (key === "auth.oidc" ? conf : fallback) });

  it("is null when nothing is configured", () => {
    expect(oidcConfig(mockModulesManager())).toBeNull();
  });

  it("is null without an issuer or without a client id", () => {
    expect(oidcConfig(withConf({ clientId: "x" }))).toBeNull();
    expect(oidcConfig(withConf({ issuer: "https://kc" }))).toBeNull();
  });

  it("returns the block once both are set", () => {
    expect(oidcConfig(withConf(KEYCLOAK))).toEqual(KEYCLOAK);
  });
});

describe("oidcEndSessionUrl", () => {
  it("is null when no provider is configured", () => {
    expect(oidcEndSessionUrl(null, { origin: ORIGIN })).toBeNull();
    expect(oidcEndSessionUrl({}, { origin: ORIGIN })).toBeNull();
  });

  it("defaults to Keycloak's end-session path and the app's login page", () => {
    const url = new URL(oidcEndSessionUrl(KEYCLOAK, { origin: ORIGIN, basePath: "/front" }));
    expect(`${url.origin}${url.pathname}`).toBe(
      "https://kc.example.org/realms/openimis/protocol/openid-connect/logout",
    );
    expect(url.searchParams.get("client_id")).toBe("openimis-fe");
    expect(url.searchParams.get("post_logout_redirect_uri")).toBe("https://imis.example.org/front/login");
    expect(url.searchParams.has("id_token_hint")).toBe(false);
  });

  it("tolerates a trailing slash on the issuer and the base path", () => {
    const url = new URL(
      oidcEndSessionUrl({ ...KEYCLOAK, issuer: `${KEYCLOAK.issuer}/` }, { origin: ORIGIN, basePath: "/front/" }),
    );
    expect(url.pathname).toBe("/realms/openimis/protocol/openid-connect/logout");
    expect(url.searchParams.get("post_logout_redirect_uri")).toBe("https://imis.example.org/front/login");
  });

  it("uses a configured end-session endpoint and post-logout redirect", () => {
    const url = new URL(
      oidcEndSessionUrl(
        { ...KEYCLOAK, endSessionEndpoint: "https://idp.example.org/logout", postLogoutRedirectUri: "https://x/bye" },
        { origin: ORIGIN },
      ),
    );
    expect(`${url.origin}${url.pathname}`).toBe("https://idp.example.org/logout");
    expect(url.searchParams.get("post_logout_redirect_uri")).toBe("https://x/bye");
  });

  it("passes the id token as id_token_hint when there is one", () => {
    const url = new URL(oidcEndSessionUrl(KEYCLOAK, { origin: ORIGIN, idToken: "eyJ.id.token" }));
    expect(url.searchParams.get("id_token_hint")).toBe("eyJ.id.token");
  });
});

describe("stored id token", () => {
  afterEach(() => window.sessionStorage.clear());

  it("reads and forgets the token kept under its key", () => {
    expect(storedIdToken()).toBeNull();
    window.sessionStorage.setItem(OIDC_ID_TOKEN_KEY, "eyJ.id.token");
    expect(storedIdToken()).toBe("eyJ.id.token");
    forgetIdToken();
    expect(storedIdToken()).toBeNull();
  });
});
