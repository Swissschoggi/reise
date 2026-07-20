import { createRootRoute, createRoute, Link, Outlet, lazyRouteComponent } from "@tanstack/react-router";

export const rootRoute = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-neutral-800 px-6 py-3">
        <Link to="/" className="text-lg font-bold tracking-tight">
          Reise
        </Link>
        <nav className="flex gap-4 text-sm text-neutral-400">
          <Link to="/places" className="hover:text-white transition-colors">
            Places
          </Link>
        </nav>
      </header>
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: lazyRouteComponent(() => import("./index")),
});

export const placesIndexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/places",
  component: lazyRouteComponent(() => import("./places/index")),
});

export const placeIdRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/places/$placeId",
  component: lazyRouteComponent(() => import("./places/$placeId")),
});
