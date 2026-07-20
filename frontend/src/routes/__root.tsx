import { createRootRoute, createRoute, Link, Outlet, lazyRouteComponent } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

export const rootRoute = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  const { token, user, logout } = useAuth();

  return (
    <div className="flex h-dvh flex-col bg-neutral-950 text-neutral-100 antialiased">
      <header className="flex items-center justify-between border-b border-neutral-900 px-6 py-3">
        <Link to="/" className="text-base font-light tracking-[0.2em] text-neutral-100">
          REISE
        </Link>
        <nav className="flex items-center gap-6 text-xs tracking-widest text-neutral-500">
          {token ? (
            <>
              <Link to="/places" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
                PLACES
              </Link>
              <Link to="/trips" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
                TRIPS
              </Link>
              <Link to="/journal" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
                JOURNAL
              </Link>
              <button onClick={logout} className="hover:text-neutral-300 transition-colors">
                {user?.username?.toUpperCase() ?? "EXIT"}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-neutral-300 transition-colors">
                SIGN IN
              </Link>
              <Link to="/register" className="hover:text-neutral-300 transition-colors">
                REGISTER
              </Link>
            </>
          )}
        </nav>
      </header>
      <main className="flex-1 overflow-hidden">
        {token ? <Outlet /> : <Outlet />}
      </main>
    </div>
  );
}

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: lazyRouteComponent(() => import("./index")),
});

export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: lazyRouteComponent(() => import("./login")),
});

export const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  component: lazyRouteComponent(() => import("./register")),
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

export const tripsIndexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trips",
  component: lazyRouteComponent(() => import("./trips/index")),
});

export const tripIdRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trips/$tripId",
  component: lazyRouteComponent(() => import("./trips/$tripId")),
});

export const journalRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/journal",
  component: lazyRouteComponent(() => import("./journal/index")),
});
