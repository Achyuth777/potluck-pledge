import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getApi } from "./api";
import { routes } from "./App";
import { dishesClaimedHere, groupStatus } from "./guests";
import { itemKind, itemPhoto, templates } from "./menu";
import type { Category } from "./types";

const named = (name: string, category: Category = "dish") => ({ name, category });

function open(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

async function potluck(items: string[] = []) {
  const api = getApi();
  const { event, adminToken } = await api.createEvent({ name: "Lohri", date: "2027-01-13", hostName: "Achyuth" });
  for (const name of items) await api.addItem(event.id, adminToken, { name, quantity: 1, category: "dish" });
  return { id: event.id, hostPath: `/host/${event.id}/${adminToken}`, guestPath: `/e/${event.id}` };
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("item kinds and photos", () => {
  it.each([
    ["Veg Biryani", "Mains", "biryani"],
    ["momo", "Snacks", "momos"],
    ["Coffee cake", "Desserts", "cake"],
    ["Cake plates", "Supplies", "plates"],
    ["Plates for the cake", "Supplies", "plates"],
    ["Samosa chutney", "Mains", undefined],
    ["Pancakes", "Mains", undefined],
    ["Pani puri", "Snacks", undefined],
    ["Masala chai", "Drinks", "chai"],
    ["Masala noodles", "Mains", "noodles"],
    ["Chicken biryani", "Mains", "biryani"],
    ["Butter chicken", "Mains", undefined],
    ["Cake stand", "Supplies", undefined],
    ["Chairs", "Supplies", undefined],
    ["Gulab-Jamun (50 pcs)", "Desserts", "gulab-jamun"],
  ])("reads %s as %s", (name, kind, photo) => {
    expect(itemKind(named(name))).toBe(kind);
    expect(itemPhoto(named(name))).toBe(photo);
  });

  it("has the right photo for every starter menu item", () => {
    const photos = Object.fromEntries(templates.map(({ name, items }) => [name, items.map(itemPhoto)]));
    expect(photos).toEqual({
      "Diwali Dinner": ["biryani", "paneer", "samosas", "gulab-jamun", "salad", "chai", "plates"],
      "Office Farewell": ["pizza", "pasta", "samosas", "cake", "drinks", "plates", "speaker"],
      "Hostel Night": ["momos", "pizza", "noodles", "chips", "brownies", "drinks", "plates"],
      "Sunday Brunch": ["idli", "pasta", "salad", "brownies", "coffee", "drinks", "plates"],
    });
    const files = new Set(Object.keys(import.meta.glob("../public/dishes/*.webp")));
    for (const photo of new Set(Object.values(photos).flat())) {
      expect(files.has(`../public/dishes/${photo}.webp`), photo).toBe(true);
    }
  });

  it("falls back to the kind the host picked", () => {
    expect(itemKind(named("Surprise", "snack"))).toBe("Snacks");
    expect(itemKind(named("Surprise", "other"))).toBe("Other");
    expect(itemKind(named("Cake", "supply"))).toBe("Supplies");
  });
});

describe("templates", () => {
  it("fills in the event name on the home page", async () => {
    open("/");
    await userEvent.click(screen.getByRole("button", { name: "Hostel Night" }));
    expect(screen.getByLabelText("Event name")).toHaveValue("Hostel Night");
  });

  it("fills an empty board in menu order, then gets out of the way", async () => {
    const { id, hostPath } = await potluck();
    open(hostPath);
    await userEvent.click(await screen.findByRole("button", { name: "Diwali Dinner" }));
    expect(await screen.findByText("Added the Diwali Dinner menu: 7 items.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Quick-fill a starter menu" })).not.toBeInTheDocument();
    const saved = await getApi().getEvent(id);
    expect(saved.items.map(({ name, quantity, category }) => ({ name, quantity, category }))).toEqual(
      templates[0]?.items,
    );
  });

  it("adds the menu once when the button is tapped twice", async () => {
    const { id, hostPath } = await potluck();
    open(hostPath);
    const button = await screen.findByRole("button", { name: "Hostel Night" });
    act(() => {
      button.click();
      button.click();
    });
    expect(await screen.findByText("Added the Hostel Night menu: 7 items.")).toBeInTheDocument();
    expect((await getApi().getEvent(id)).items).toHaveLength(7);
  });

  it("says how far it got when the API stops it", async () => {
    const { hostPath } = await potluck();
    open(hostPath);
    const button = await screen.findByRole("button", { name: "Sunday Brunch" });
    const addItem = getApi().addItem;
    let calls = 0;
    vi.spyOn(getApi(), "addItem").mockImplementation((...args) => {
      calls += 1;
      return calls > 2 ? Promise.reject(new Error("No network.")) : addItem(...args);
    });
    await userEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("Added 2 of 7 items, then stopped. No network.");
  });
});

describe("filters", () => {
  it("narrows the list, and keeps a dish in view right after it is claimed", async () => {
    const { guestPath } = await potluck(["Cake", "Paper plates"]);
    open(guestPath);
    const filters = within(await screen.findByRole("group", { name: "Filter the list" }));
    await userEvent.click(filters.getByRole("button", { name: /^Supplies/ }));
    expect(screen.getByRole("heading", { name: "Paper plates" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Cake" })).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Your name"), "Priya");
    await userEvent.click(filters.getByRole("button", { name: /^Still needed/ }));
    const cake = screen.getByRole("heading", { name: "Cake" }).closest("article")!;
    await userEvent.click(within(cake).getByRole("button", { name: "I'll bring this" }));
    expect(await screen.findByText("It’s yours. The host can see it now.")).toBeInTheDocument();
    expect(screen.getByText("Priya: Cake")).toBeInTheDocument();

    await userEvent.click(filters.getByRole("button", { name: /^Still needed/ }));
    expect(screen.queryByRole("heading", { name: "Cake" })).not.toBeInTheDocument();
  });
});

describe("calendar button", () => {
  it("is on both pages", async () => {
    const { hostPath, guestPath } = await potluck();
    open(hostPath);
    expect(await screen.findByRole("button", { name: "Add to calendar" })).toBeInTheDocument();
    cleanup();
    open(guestPath);
    expect(await screen.findByRole("button", { name: "Add to calendar" })).toBeInTheDocument();
  });

  it("only counts dishes claimed on this phone, for the name in the box", async () => {
    const { id } = await potluck(["Cake", "Pasta", "Salad"]);
    const [cake, pasta, salad] = (await getApi().getEvent(id)).items;
    const mine = await getApi().claimItem(id, cake!.id, "Priya");
    const friend = await getApi().claimItem(id, pasta!.id, "Rahul");
    await getApi().claimItem(id, salad!.id, "Priya");
    const { items } = await getApi().getEvent(id);
    const tokens = { [mine.claim.id]: "a", [friend.claim.id]: "b" };
    expect(dishesClaimedHere(items, tokens, " priya ")).toBe("Cake");
    expect(dishesClaimedHere(items, tokens)).toBe("Cake, Pasta");
    expect(dishesClaimedHere(items, {}, "Priya")).toBe("");
  });
});

describe("share tools", () => {
  it("copies a status with who brings what, without the host link", async () => {
    const { id, hostPath, guestPath } = await potluck(["Cake", "Pasta"]);
    const before = await getApi().getEvent(id);
    await getApi().claimItem(id, before.items[0]!.id, "Priya");
    const user = userEvent.setup();
    open(hostPath);
    await user.click(await screen.findByRole("button", { name: "Copy group status" }));
    const text = await navigator.clipboard.readText();
    const link = window.location.origin + guestPath;
    expect(text.split("\n")).toEqual([
      "*Lohri*",
      "Wed, 13 Jan, 2027",
      "",
      "*Covered (1/2)*",
      "✅ Cake: Priya",
      "",
      "*Still needed*",
      "• Pasta: 1 more",
      "",
      `Claim a spot: ${link}`,
    ]);
    expect(groupStatus({ ...before, items: [] }, link)).toContain("The list is coming soon.");
  });

  it("opens and closes the QR code for the guest link", async () => {
    const { hostPath, guestPath } = await potluck();
    open(hostPath);
    await userEvent.click(await screen.findByRole("button", { name: "QR code" }));
    const dialog = screen.getByRole("dialog", { name: "Scan to join" });
    expect(within(dialog).getByText(window.location.origin + guestPath)).toBeInTheDocument();
    expect(within(dialog).getByTitle("QR code for Lohri")).toBeInTheDocument();
    const close = within(dialog).getByRole("button", { name: "Close" });
    for (const shift of [false, true]) {
      document.body.focus();
      await userEvent.tab({ shift });
      expect(close).toHaveFocus();
      await userEvent.tab({ shift });
      expect(close).toHaveFocus();
    }
    await userEvent.click(close);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
