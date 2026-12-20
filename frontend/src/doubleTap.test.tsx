import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getApi } from "./api";
import { routes } from "./App";

function open(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

/** Two taps before the screen can update, so a disabled button is too late to help. */
function doubleTap(button: HTMLElement) {
  act(() => {
    button.click();
    button.click();
  });
}

async function potluck(items: string[] = []) {
  const api = getApi();
  const { event, adminToken } = await api.createEvent({ name: "Lohri", date: "2027-01-13", hostName: "Achyuth" });
  for (const name of items) await api.addItem(event.id, adminToken, { name, quantity: 3, category: "dish" });
  return { id: event.id, hostPath: `/host/${event.id}/${adminToken}`, guestPath: `/e/${event.id}` };
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("creates one potluck, and can try again after an error", async () => {
  const createEvent = vi.spyOn(getApi(), "createEvent").mockRejectedValueOnce(new Error("No network."));
  open("/");
  fireEvent.change(screen.getByLabelText("Event name"), { target: { value: "Lohri" } });
  fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2027-01-13" } });
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Achyuth" } });
  doubleTap(screen.getByRole("button", { name: "Create event" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No network.");
  expect(createEvent).toHaveBeenCalledTimes(1);

  doubleTap(await screen.findByRole("button", { name: "Create event" }));
  expect(await screen.findByRole("heading", { name: "Lohri" })).toBeInTheDocument();
  expect(createEvent).toHaveBeenCalledTimes(2);
});

it("adds one item, and can add the next", async () => {
  const { hostPath } = await potluck();
  const addItem = vi.spyOn(getApi(), "addItem");
  open(hostPath);
  for (const [index, name] of ["Cake", "Pasta"].entries()) {
    fireEvent.change(await screen.findByLabelText("Item"), { target: { value: name } });
    doubleTap(await screen.findByRole("button", { name: "Add item" }));
    expect(await screen.findByRole("heading", { name })).toBeInTheDocument();
    await screen.findByRole("button", { name: "Add item" });
    expect(addItem).toHaveBeenCalledTimes(index + 1);
  }
});

it("claims and releases once", async () => {
  const { id, guestPath } = await potluck(["Cake"]);
  const claimItem = vi.spyOn(getApi(), "claimItem");
  const releaseClaim = vi.spyOn(getApi(), "releaseClaim");
  open(guestPath);
  fireEvent.change(await screen.findByLabelText("Your name"), { target: { value: "Priya" } });
  doubleTap(screen.getByRole("button", { name: "I'll bring this" }));
  doubleTap(await screen.findByRole("button", { name: "Release my claim" }));
  expect(await screen.findByText("Released. The spot is open again.")).toBeInTheDocument();
  expect(claimItem).toHaveBeenCalledTimes(1);
  expect(releaseClaim).toHaveBeenCalledTimes(1);
  expect((await getApi().getEvent(id)).items[0]?.claimedCount).toBe(0);
});

it("still lets a guest claim two different dishes quickly", async () => {
  const { guestPath } = await potluck(["Cake", "Pasta"]);
  const claimItem = vi.spyOn(getApi(), "claimItem");
  open(guestPath);
  fireEvent.change(await screen.findByLabelText("Your name"), { target: { value: "Priya" } });
  act(() => screen.getAllByRole("button", { name: "I'll bring this" }).forEach((button) => button.click()));
  await waitFor(() => expect(screen.getAllByRole("button", { name: "Release my claim" })).toHaveLength(2));
  expect(claimItem).toHaveBeenCalledTimes(2);
});
