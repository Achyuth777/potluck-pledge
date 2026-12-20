import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { routes } from "./App";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("potluck pledge", () => {
  it("creates an event, claims an item, refuses a second claim, and shows it covered", async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(routes, { initialEntries: ["/"] });
    render(<RouterProvider router={router} />);

    await user.type(screen.getByLabelText("Event name"), "New Year potluck");
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-12-31" } });
    await user.type(screen.getByLabelText("Your name"), "Achyuth");
    await user.click(screen.getByRole("button", { name: "Create event" }));

    expect(await screen.findByRole("heading", { name: "New Year potluck" })).toBeInTheDocument();
    expect(screen.getByText("0 of 0 spots covered")).toBeInTheDocument();
    const share = screen.getByRole("link", { name: "Share on WhatsApp" });
    const href = share.getAttribute("href") ?? "";
    expect(href.startsWith("https://wa.me/?text=")).toBe(true);
    const shared = decodeURIComponent(href.slice("https://wa.me/?text=".length));
    expect(shared).toContain("New Year potluck");
    expect(shared).toContain("/e/");
    expect(screen.getByRole("button", { name: "Copy guest link" })).toBeInTheDocument();
    const hostPath = router.state.location.pathname;

    await user.type(screen.getByLabelText("Item"), "Cake");
    await user.click(screen.getByRole("button", { name: "Add item" }));
    expect(await screen.findByRole("heading", { name: "Cake" })).toBeInTheDocument();
    expect(screen.getByText("0 of 1 spots covered")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Open guest page" }));
    expect(await screen.findByText(/Hosted by Achyuth/)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Your name"), "Priya");
    await user.click(screen.getByRole("button", { name: "I'll bring this" }));
    expect(await screen.findByText("Priya")).toBeInTheDocument();
    expect(screen.getByText("It’s yours. The host can see it now.")).toBeInTheDocument();

    const name = screen.getByLabelText("Your name");
    await user.clear(name);
    await user.type(name, "Rahul");
    await user.click(screen.getByRole("button", { name: "Try to claim" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This item is already fully claimed.");
    expect(screen.getByText("This one is full. Pick something still needed.")).toBeInTheDocument();
    expect(screen.queryByText("Rahul")).not.toBeInTheDocument();

    await router.navigate(hostPath);
    expect(await screen.findByText("Host board")).toBeInTheDocument();
    expect(screen.getByText("1 of 1 spots covered")).toBeInTheDocument();
    const covered = screen.getByRole("region", { name: /^Covered/ });
    expect(within(covered).getByRole("heading", { name: "Cake" })).toBeInTheDocument();
    expect(within(covered).getByText("Priya")).toBeInTheDocument();
  });
});
