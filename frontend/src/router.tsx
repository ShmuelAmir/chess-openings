import {
  createRouter,
  createRootRoute,
  createRoute,
  Outlet,
  useLocation,
} from "@tanstack/react-router";
import PageStructurePrototype from "./prototype/structure/PageStructurePrototype";
import RecallLoopPrototype from "./prototype/recall-loop/RecallLoopPrototype";
import PhonePrototype from "./prototype/phone/PhonePrototype";
import VisualPrototype from "./prototype/visual/VisualPrototype";
import EmptyPrototype from "./prototype/empty/EmptyPrototype";
import DistSetPrototype from "./prototype/distset/DistSetPrototype";
import MidWidthPrototype from "./prototype/midwidth/MidWidthPrototype";
import { useUser } from "./user/UserContext";
import Layout from "./components/Layout";
import RecallPage from "./pages/RecallPage";
import OpeningDistributionPage from "./pages/OpeningDistributionPage";
import SettingsPage from "./pages/SettingsPage";

// PROTOTYPE (#138): the structure wireframes replace the whole site chrome, so they skip the Layout
// PROTOTYPE (#144): /openings and /settings with ?variant= show the new panes in the approved shell, on live data
function Root() {
  const { pathname } = useLocation();
  const { state } = useUser();
  if (pathname.startsWith("/prototype")) return <Outlet />;
  const variant = new URLSearchParams(window.location.search).has("variant");
  if (variant && state.status === "linked" && (pathname === "/openings" || pathname === "/settings")) {
    return <DistSetPrototype page={pathname === "/openings" ? "openings" : "settings"} />;
  }
  return <Layout />;
}

const rootRoute = createRootRoute({
  component: Root,
});

const structurePrototypeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/prototype/structure",
  component: PageStructurePrototype,
});

// PROTOTYPE (#139)
const recallLoopPrototypeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/prototype/recall-loop",
  component: RecallLoopPrototype,
});

// PROTOTYPE (#140)
const phonePrototypeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/prototype/phone",
  component: PhonePrototype,
});

// PROTOTYPE (#141)
const visualPrototypeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/prototype/visual",
  component: VisualPrototype,
});

// PROTOTYPE (#142)
const emptyPrototypeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/prototype/empty",
  component: EmptyPrototype,
});

// PROTOTYPE (#147)
const midWidthPrototypeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/prototype/midwidth",
  component: MidWidthPrototype,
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
  structurePrototypeRoute,
  recallLoopPrototypeRoute,
  phonePrototypeRoute,
  visualPrototypeRoute,
  emptyPrototypeRoute,
  midWidthPrototypeRoute,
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
