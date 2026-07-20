import { createRootRoute, createRoute, Link, Outlet, lazyRouteComponent, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

export const rootRoute = createRootRoute({
  component: RootLayout,
});

const PUBLIC_PATHS = ["/login", "/register"];

function RootLayout() {
  const { token, user, logout } = useAuth();
  const location = useRouterState({ select: (s) => s.location });

  const isPublic = PUBLIC_PATHS.includes(location.pathname);

  if (!token && !isPublic) {
    return (
      <div className="flex h-dvh items-center justify-center bg-neutral-950 px-4">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-light tracking-widest text-neutral-100">REISE</h1>
          <p className="text-xs tracking-widest text-neutral-600">JOURNAL</p>
          <div className="pt-4 space-y-2">
            <Link to="/login" className="block border border-neutral-700 bg-neutral-800 px-6 py-3 text-sm tracking-widest text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors">
              SIGN IN
            </Link>
            <Link to="/register" className="block text-xs text-neutral-600 hover:text-neutral-400 transition-colors">
              CREATE ACCOUNT
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isPublic) {
    return (
      <div className="flex h-dvh flex-col bg-neutral-950 text-neutral-100 antialiased">
        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col bg-neutral-950 text-neutral-100 antialiased">
      <header className="flex items-center justify-between border-b border-neutral-900 px-6 py-3">
        <Link to="/" className="text-base font-light tracking-[0.2em] text-neutral-100">
          REISE
        </Link>
        <nav className="flex items-center gap-6 text-xs tracking-widest text-neutral-500">
          <Link to="/places" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            PLACES
          </Link>
          <Link to="/trips" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            TRIPS
          </Link>
          <Link to="/expenses" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            EXPENSES
          </Link>
          <Link to="/journal" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            JOURNAL
          </Link>
          <button onClick={logout} className="hover:text-neutral-300 transition-colors">
            {user?.username?.toUpperCase() ?? "EXIT"}
          </button>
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

export const expensesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/expenses",
  component: lazyRouteComponent(() => import("./expenses/index")),
});
