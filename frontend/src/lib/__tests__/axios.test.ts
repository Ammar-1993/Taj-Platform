import { AxiosError, AxiosHeaders, InternalAxiosRequestConfig } from "axios";
import api, { authRedirect } from "../axios";
import { tokenStorage } from "../tokenStorage";
import { disconnectEcho } from "../echo";

jest.mock("../tokenStorage", () => ({
  tokenStorage: {
    getToken: jest.fn(() => "mock-token"),
    setToken: jest.fn(),
    clearToken: jest.fn(),
  },
}));

jest.mock("../echo", () => ({
  disconnectEcho: jest.fn(),
}));

function make401Adapter(url: string) {
  return async (config: InternalAxiosRequestConfig) => {
    const error = new AxiosError(
      "Unauthorized",
      "ERR_BAD_REQUEST",
      { ...config, url },
      null,
      {
        data: { message: "Unauthenticated." },
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: { ...config, url, headers: new AxiosHeaders() },
      }
    );
    return Promise.reject(error);
  };
}

describe("axios 401 response interceptor", () => {
  let redirectSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    redirectSpy = jest.spyOn(authRedirect, "to").mockImplementation(() => {});
    window.history.pushState({}, "", "/");
  });

  afterEach(() => {
    redirectSpy.mockRestore();
  });

  it("configures a 20s default request timeout", () => {
    expect(api.defaults.timeout).toBe(20000);
  });

  it("does NOT clear token or redirect when /auth/login returns 401", async () => {
    window.history.pushState({}, "", "/login");

    await expect(
      api.post("/auth/login", {}, { adapter: make401Adapter("/auth/login") })
    ).rejects.toThrow();

    expect(tokenStorage.clearToken).not.toHaveBeenCalled();
    expect(disconnectEcho).not.toHaveBeenCalled();
    expect(redirectSpy).not.toHaveBeenCalled();
  });

  it("does NOT interfere when /auth/logout returns 401", async () => {
    window.history.pushState({}, "", "/dashboard");

    await expect(
      api.post("/auth/logout", {}, { adapter: make401Adapter("/auth/logout") })
    ).rejects.toThrow();

    expect(tokenStorage.clearToken).not.toHaveBeenCalled();
    expect(disconnectEcho).not.toHaveBeenCalled();
    expect(redirectSpy).not.toHaveBeenCalled();
  });

  it("clears token and disconnects Echo WITHOUT redirecting when /auth/me fails on a public route", async () => {
    window.history.pushState({}, "", "/teachers/7");

    await expect(
      api.get("/auth/me", { adapter: make401Adapter("/auth/me") })
    ).rejects.toThrow();

    expect(tokenStorage.clearToken).toHaveBeenCalledTimes(1);
    expect(disconnectEcho).toHaveBeenCalledTimes(1);
    expect(redirectSpy).not.toHaveBeenCalled();
  });

  it("clears token, disconnects Echo, and redirects with safe return path on protected routes", async () => {
    window.history.pushState({}, "", "/dashboard/payout?tab=pending");

    await expect(
      api.get("/payouts", { adapter: make401Adapter("/payouts") })
    ).rejects.toThrow();

    expect(tokenStorage.clearToken).toHaveBeenCalledTimes(1);
    expect(disconnectEcho).toHaveBeenCalledTimes(1);
    expect(redirectSpy).toHaveBeenCalledWith(
      `/login?redirect=${encodeURIComponent("/dashboard/payout?tab=pending")}`
    );
  });

  it("never triggers a redirect loop when already on /login", async () => {
    window.history.pushState({}, "", "/login");

    await expect(
      api.get("/wallet", { adapter: make401Adapter("/wallet") })
    ).rejects.toThrow();

    expect(tokenStorage.clearToken).toHaveBeenCalledTimes(1);
    expect(disconnectEcho).toHaveBeenCalledTimes(1);
    expect(redirectSpy).not.toHaveBeenCalled();
  });
});
