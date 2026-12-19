import { type RouteObject } from "react-router-dom";
import { Shell } from "./components";
import { GuestPage } from "./pages/GuestPage";
import { HomePage } from "./pages/HomePage";
import { HostPage } from "./pages/HostPage";

export const routes: RouteObject[] = [
  { path: "/", element: <HomePage /> },
  { path: "/host/:eventId/:adminToken", element: <HostPage /> },
  { path: "/e/:eventId", element: <GuestPage /> },
  { path: "*", element: <NotFound /> },
];

function NotFound() {
  return (
    <Shell>
      <section className="panel">
        <h1>That page is not on the list.</h1>
        <p className="lede">Check the link, or start a new potluck from the home page.</p>
      </section>
    </Shell>
  );
}
