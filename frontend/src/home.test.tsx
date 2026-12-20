import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HomePage } from "./pages/HomePage";

function renderHome() {
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
}

describe("home page sections", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("switches the phone screen by click and by arrow key", () => {
    renderHome();
    const race = screen.getByRole("tab", { name: /Last-spot race guard/ });
    fireEvent.click(race);
    expect(race).toHaveAttribute("aria-selected", "true");
    expect(document.getElementById("screen-race")).toHaveClass("active");

    fireEvent.keyDown(race, { key: "ArrowDown" });
    const live = screen.getByRole("tab", { name: /Live auto-refresh/ });
    expect(live).toHaveFocus();
    expect(live).toHaveAttribute("aria-selected", "true");
    expect(race).toHaveAttribute("aria-selected", "false");
  });

  it("shows how the app works in four numbers", () => {
    renderHome();
    const stats = screen.getByRole("list", { name: "How it works, in numbers" });
    expect([...stats.children].map((stat) => stat.textContent)).toEqual([
      "0Accounts required",
      "5sLive board refresh",
      "1Link to share on WhatsApp",
      "409Atomic last-spot guard",
    ]);
  });

  it("opens one question at a time", () => {
    renderHome();
    const account = screen.getByRole("button", { name: "Do guests need an account?" });
    const release = screen.getByRole("button", { name: "Can a guest release a dish if plans change?" });
    expect(account).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(release);
    expect(release).toHaveAttribute("aria-expanded", "true");
    expect(account).toHaveAttribute("aria-expanded", "false");
  });

  it("takes the closing button back to the event name field", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const scrollIntoView = vi.fn();
    renderHome();
    document.getElementById("create")!.scrollIntoView = scrollIntoView;
    fireEvent.click(screen.getByRole("button", { name: "Create a potluck" }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
    expect(screen.getByLabelText("Event name")).toHaveFocus();
  });
});
