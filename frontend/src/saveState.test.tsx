import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Item, PotluckEvent } from "./types";

const getEvent = vi.hoisted(() => vi.fn());
const claimItem = vi.hoisted(() => vi.fn());
const releaseClaim = vi.hoisted(() => vi.fn());
const addItem = vi.hoisted(() => vi.fn());
const deleteItem = vi.hoisted(() => vi.fn());

vi.mock("./api", () => ({
  getApi: () => ({ getEvent, claimItem, releaseClaim, addItem, deleteItem }),
  errorMessage: (err: unknown) => (err instanceof Error ? err.message : "Something went wrong."),
  apiModeLabel: () => "API: mock",
}));

import { routes } from "./App";

const event: PotluckEvent = {
  id: "evt1",
  name: "New Year potluck",
  date: "2026-12-31",
  hostName: "Achyuth",
  isHost: true,
  items: [
    { id: "cake", name: "Cake", quantity: 1, category: "dish", claimedCount: 0, claims: [] },
    { id: "plates", name: "Plates", quantity: 2, category: "supply", claimedCount: 0, claims: [] },
  ],
};

beforeEach(() => {
  localStorage.clear();
  getEvent.mockReset();
  claimItem.mockReset();
  releaseClaim.mockReset();
  addItem.mockReset();
  deleteItem.mockReset();
  getEvent.mockResolvedValue(event);
});

afterEach(() => {
  cleanup();
});

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
}

describe("guest claim state", () => {
  it("keeps one item pending while another claim finishes", async () => {
    const user = userEvent.setup();
    let releaseCake: (value: unknown) => void = () => {};
    claimItem.mockImplementation((_eventId: string, itemId: string) => {
      if (itemId === "cake") {
        return new Promise((resolve) => {
          releaseCake = resolve;
        });
      }
      return Promise.resolve({
        claim: { id: "plates-claim", guestName: "Priya", createdAt: "t", releaseToken: "tok-plates" },
      });
    });

    renderAt("/e/evt1");
    await user.type(await screen.findByLabelText("Your name"), "Priya");
    const [cake, plates] = screen.getAllByRole("button", { name: "I'll bring this" });
    fireEvent.click(cake);
    fireEvent.click(plates);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    });
    expect(screen.getByRole("button", { name: "I'll bring this" })).toBeEnabled();

    releaseCake({
      claim: { id: "cake-claim", guestName: "Priya", createdAt: "t", releaseToken: "tok-cake" },
    });
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Saving…" })).not.toBeInTheDocument();
    });
  });

  it("keeps a saved claim on screen when the refresh fails", async () => {
    const user = userEvent.setup();
    getEvent.mockResolvedValueOnce(event).mockRejectedValueOnce(new Error("network down"));
    claimItem.mockResolvedValue({
      claim: { id: "cake-claim", guestName: "Priya", createdAt: "t", releaseToken: "tok-cake" },
    });

    renderAt("/e/evt1");
    await user.type(await screen.findByLabelText("Your name"), "Priya");
    await user.click(screen.getAllByRole("button", { name: "I'll bring this" })[0]);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your claim was saved, but the list could not refresh.",
    );
    expect(screen.getByText("Priya")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Release my claim" })).toBeInTheDocument();
  });
});

describe("host add state", () => {
  it("keeps an added item when the refresh fails", async () => {
    const user = userEvent.setup();
    const plates: Item = {
      id: "plates",
      name: "Paper plates",
      quantity: 2,
      category: "supply",
      claimedCount: 0,
      claims: [],
    };
    getEvent.mockResolvedValueOnce({ ...event, items: [] }).mockRejectedValueOnce(new Error("network down"));
    addItem.mockResolvedValue(plates);

    renderAt("/host/evt1/secret");
    await user.type(await screen.findByLabelText("Item"), "Paper plates");
    await user.click(screen.getByRole("button", { name: "Add item" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The item was added, but the list could not refresh.",
    );
    expect(screen.getByRole("heading", { name: "Paper plates" })).toBeInTheDocument();
    expect(screen.getByLabelText("Item")).toHaveValue("");
  });
});
