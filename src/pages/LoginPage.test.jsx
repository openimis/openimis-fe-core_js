import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LoginPage from "./LoginPage";
import { makeStore, mockModulesManager, renderWithProviders, screen, userEvent, waitFor } from "../testing";
import messages from "../translations/en.json";

const { login } = vi.hoisted(() => ({ login: vi.fn() }));

vi.mock("../helpers/hooks", async (importOriginal) => ({
  ...(await importOriginal()),
  useAuthentication: () => ({ isAuthenticated: false, isInitialized: true, login }),
}));

const withConf = (conf) =>
  mockModulesManager({ getConf: (module, key, fallback) => (key in conf ? conf[key] : fallback) });

const submit = async (options = {}) => {
  const store = makeStore();
  renderWithProviders(<LoginPage />, { messages, store, ...options });
  await userEvent.type(screen.getByLabelText(new RegExp(messages["core.LoginPage.username.label"])), "root");
  await userEvent.type(screen.getByLabelText(new RegExp(messages["core.LoginPage.password.label"])), "password");
  await userEvent.click(screen.getByRole("button", { name: messages["core.LoginPage.loginBtn"] }));
  return store;
};

describe("LoginPage, break-glass (OP-3381)", () => {
  beforeEach(() => login.mockReset());

  it("does not ask for warnings unless auth.breakGlassWarnings is set", async () => {
    login.mockResolvedValue({ loginStatus: "CORE_USER_RESP", message: "", warnings: [] });
    await submit();
    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
    expect(login.mock.calls[0][1]).toEqual({ withWarnings: false });
  });

  it("asks for warnings when auth.breakGlassWarnings is set", async () => {
    login.mockResolvedValue({ loginStatus: "CORE_USER_RESP", message: "", warnings: [] });
    await submit({ modulesManager: withConf({ "auth.breakGlassWarnings": true }) });
    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
    expect(login.mock.calls[0][1]).toEqual({ withWarnings: true });
  });

  it("explains a refusal because local login is disabled", async () => {
    login.mockResolvedValue({ loginStatus: "CORE_AUTH_ERR", message: "LOCAL_LOGIN_DISABLED" });
    await submit();
    expect(await screen.findByText(messages["core.LoginPage.authErrorLocalLoginDisabled"])).toBeInTheDocument();
  });

  it("raises a warning when a break-glass account has no second factor", async () => {
    login.mockResolvedValue({
      loginStatus: "CORE_USER_RESP",
      message: "",
      warnings: ["BREAK_GLASS_NO_SECOND_FACTOR"],
    });
    const store = await submit({ modulesManager: withConf({ "auth.breakGlassWarnings": true }) });
    await waitFor(() => expect(store.getState().core.alert).toBeDefined());
    expect(store.getState().core.alert).toMatchObject({
      type: "warning",
      title: messages["core.LoginPage.breakGlassNoSecondFactor.title"],
      message: messages["core.LoginPage.breakGlassNoSecondFactor.message"],
    });
  });

  it("raises nothing for an ordinary successful login", async () => {
    login.mockResolvedValue({ loginStatus: "CORE_USER_RESP", message: "", warnings: [] });
    const store = await submit({ modulesManager: withConf({ "auth.breakGlassWarnings": true }) });
    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
    expect(store.getState().core.alert).toBeUndefined();
  });
});
