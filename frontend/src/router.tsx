import {
  createRouter,
  createRootRoute,
  createRoute,
  Outlet,
  useLocation,
} from "@tanstack/react-router";
import GapDetailPrototype from "./prototype/gap-detail/GapDetailPrototype";
import Layout from "./components/Layout";
import RecallPage from "./pages/RecallPage";
import OpeningDistributionPage from "./pages/OpeningDistributionPage";
import SettingsPage from "./pages/SettingsPage";

// PROTOTYPE (#148): the prototype draws its own chrome, so it skips the Layout
function Root() {
  return useLocation().pathname.startsWith("/prototype") ? <Outlet /> : <Layout />;
}

const rootRoute = createRootRoute({
  component: Root,
});

const gapDetailPrototypeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/prototype/gap-detail",
  component: GapDetailPrototype,
});

const recallRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: RecallPage,
});

const openingDistributionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/openings",
  component: OpeningDistributionPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
});

const routeTree = rootRoute.addChildren([
  recallRoute,
  openingDistributionRoute,
  settingsRoute,
  gapDetailPrototypeRoute,
]);

export const router = createRouter({ routeTree });

// Registers the routes with TanStack Router, so `Link`, `useNavigate`,
// `useParams` and `useSearch` anywhere in the app know them: a link to a
// route that doesn't exist, or a missing route param, is a type error
declare module "@tanstack/react-router" {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- registering merges into the library's interface, which a type alias can't do
  interface Register {
    router: typeof router;
  }
}
