import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PotluckEvent } from "./types";

const getEvent = vi.hoisted(() => vi.fn());

vi.mock("./api", () => ({
  getApi: () => ({
    getEvent,
    claimItem: vi.fn(),
    releaseClaim: vi.fn(),
    addItem: vi.fn(),
    deleteItem: vi.fn(),
    createEvent: vi.fn(),
  }),
  errorMessage: (err: unknown) => (err instanceof Error ? err.message : "Something went wrong."),
  apiModeLabel: () => "API: mock",
}));

import { routes } from "./App";

function eventNamed(name: string): PotluckEvent {
  return {
    id: "evt1",
    name,
    date: "2026-12-31",
    hostName: "Achyuth",
    isHost: true,
    items: [],
  };
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  getEvent.mockReset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => "visible",
  });
});

describe("live refresh", () => {
  it("updates the host board on a timer without clearing the form", async () => {
    getEvent.mockResolvedValue(eventNamed("First"));
    renderAt("/host/evt1/secret");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByRole("heading", { name: "First" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Item"), { target: { value: "Samosas" } });
    const calls = getEvent.mock.calls.length;
    getEvent.mockResolvedValue(eventNamed("Second"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(getEvent.mock.calls.length).toBeGreaterThan(calls);
    expect(screen.getByRole("heading", { name: "Second" })).toBeInTheDocument();
    expect(screen.getByLabelText("Item")).toHaveValue("Samosas");
    expect(screen.getByLabelText("How many")).toHaveValue(1);
  });

  it("pauses while the tab is hidden and refreshes the guest page on focus", async () => {
    getEvent.mockResolvedValue(eventNamed("First"));
    renderAt("/e/evt1");
    await vi.waitUntil(() => screen.queryByRole("heading", { name: "First" }) !== null);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Priya" } });
    const calls = getEvent.mock.calls.length;

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(5000);
    expect(getEvent.mock.calls.length).toBe(calls);

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    getEvent.mockResolvedValue(eventNamed("Visible"));
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.waitUntil(() => screen.queryByRole("heading", { name: "Visible" }) !== null);

    getEvent.mockResolvedValue(eventNamed("Focused"));
    window.dispatchEvent(new Event("focus"));
    await vi.waitUntil(() => screen.queryByRole("heading", { name: "Focused" }) !== null);
    expect(screen.getByLabelText("Your name")).toHaveValue("Priya");
  });
});
