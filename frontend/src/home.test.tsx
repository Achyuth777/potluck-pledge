import { cleanup, render, screen } from "@testing-library/react";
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

describe("home landing", () => {
  it("keeps the create form reachable and opens a FAQ answer", async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(routes, { initialEntries: ["/"] });
    render(<RouterProvider router={router} />);

    expect(screen.getByRole("heading", { name: /One list/ })).toBeInTheDocument();
    expect(screen.getByLabelText("Event name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create event" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create a potluck" })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Last-Spot Race Guard/ }));
    expect(screen.getByRole("tab", { name: /Last-Spot Race Guard/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.click(screen.getByRole("button", { name: /Do guests need an account/ }));
    expect(screen.getByText(/There is no login in this version/)).toBeVisible();
  });
});
