import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LogoutPage from "./LogoutPage";
import { OIDC_ID_TOKEN_KEY } from "../helpers/oidc";
import { mockModulesManager, renderWithProviders, waitFor } from "../testing";

const { calls, onLogout } = vi.hoisted(() => {
  const calls = [];
  return { calls, onLogout: vi.fn(async () => { calls.push("logout mutation"); return true; }) };
});

vi.mock("../helpers/utils", async (importOriginal) => ({ ...(await importOriginal()), onLogout }));

const KEYCLOAK = { issuer: "https://kc.example.org/realms/openimis", clientId: "openimis-fe" };
const withOidc = (conf) =>
  mockModulesManager({ getConf: (module, key, fallback) => (key === "auth.oidc" ? conf : fallback) });

describe("LogoutPage", () => {
  const assign = vi.fn((url) => calls.push(`redirect ${url}`));
  const realLocation = window.location;

  beforeEach(() => {
    calls.length = 0;
    onLogout.mockClear();
    assign.mockClear();
    Object.defineProperty(window, "location", { configurable: true, value: { ...realLocation, assign } });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", { configurable: true, value: realLocation });
    window.sessionStorage.clear();
  });

  it("does not leave the app when no identity provider is configured", async () => {
    renderWithProviders(<LogoutPage />);
    await waitFor(() => expect(onLogout).toHaveBeenCalledTimes(1));
    expect(assign).not.toHaveBeenCalled();
  });

  it("ends the identity provider's session after the logout mutation, never before", async () => {
    window.sessionStorage.setItem(OIDC_ID_TOKEN_KEY, "eyJ.id.token");
    renderWithProviders(<LogoutPage />, { modulesManager: withOidc(KEYCLOAK) });

    await waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
    expect(calls[0]).toBe("logout mutation");
    const url = new URL(assign.mock.calls[0][0]);
    expect(url.pathname).toBe("/realms/openimis/protocol/openid-connect/logout");
    expect(url.searchParams.get("id_token_hint")).toBe("eyJ.id.token");
    // The id token belonged to the session that just ended.
    expect(window.sessionStorage.getItem(OIDC_ID_TOKEN_KEY)).toBeNull();
  });
});
