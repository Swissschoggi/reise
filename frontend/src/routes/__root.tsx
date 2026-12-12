import { useState } from "react";
import { createRootRoute, createRoute, Link, Outlet, lazyRouteComponent, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { QuickCreate } from "@/components/ui/QuickCreate";
import { SearchBar } from "@/components/ui/SearchBar";

export const rootRoute = createRootRoute({
  component: RootLayout,
});

const PUBLIC_PATHS = ["/login", "/register"];

function RootLayout() {
  const { token, user, logout } = useAuth();
  const location = useRouterState({ select: (s) => s.location });
  const [showQuickCreate, setShowQuickCreate] = useState(false);

  const isPublic = PUBLIC_PATHS.includes(location.pathname) || location.pathname.startsWith("/share/");

  if (!token && !isPublic) {
    return (
      <div className="relative flex h-dvh items-center justify-center bg-neutral-950 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-900 via-neutral-950 to-neutral-950" />
        <div className="relative space-y-10 text-center">
          <div className="space-y-3">
            <h1 className="text-5xl font-thin tracking-[0.15em] text-white">REISE</h1>
            <p className="text-[10px] tracking-[0.3em] text-neutral-700 uppercase">travel journal</p>
          </div>
          <div className="space-y-3">
            <Link
              to="/login"
              className="block border border-neutral-800 bg-white/5 px-12 py-3 text-xs tracking-[0.2em] text-neutral-400 hover:bg-white/10 hover:text-white transition-all duration-300"
            >
              SIGN IN
            </Link>
            <Link
              to="/register"
              className="block text-[10px] tracking-[0.2em] text-neutral-700 hover:text-neutral-500 transition-colors"
            >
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
      <header className="no-print flex items-center justify-between border-b border-neutral-900 px-6 py-3">
        <Link to="/" className="text-base font-light tracking-[0.2em] text-neutral-100">
          REISE
        </Link>
        <nav className="flex items-center gap-6 text-xs tracking-widest text-neutral-500">
          <Link to="/timeline" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            TIMELINE
          </Link>
          <Link to="/map" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            MAP
          </Link>
          <Link to="/atlas" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            ATLAS
          </Link>
          <Link to="/places" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            PLACES
          </Link>
          <Link to="/trips" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            TRIPS
          </Link>
          <Link to="/journal" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            JOURNAL
          </Link>
          <Link to="/expenses" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            EXPENSES
          </Link>
          <Link to="/import" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            IMPORT
          </Link>
          <Link to="/media" className="hover:text-neutral-300 transition-colors" activeProps={{ className: "text-neutral-300" }}>
            MEDIA
          </Link>
          <SearchBar />
          <button onClick={logout} className="hover:text-neutral-300 transition-colors">
            {user?.username?.toUpperCase() ?? "EXIT"}
          </button>
        </nav>
      </header>
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>

      <button
        onClick={() => setShowQuickCreate(true)}
        className="no-print fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-neutral-700 bg-neutral-900 text-lg text-neutral-400 shadow-lg hover:border-neutral-500 hover:text-neutral-200 transition-all"
      >
        +
      </button>

      {showQuickCreate && <QuickCreate onClose={() => setShowQuickCreate(false)} />}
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

export const mapRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/map",
  component: lazyRouteComponent(() => import("./map")),
});

export const atlasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/atlas",
  component: lazyRouteComponent(() => import("./atlas")),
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

export const tripPrintRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trips/$tripId/print",
  component: lazyRouteComponent(() => import("./trips/$tripId.print")),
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

export const importRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/import",
  component: lazyRouteComponent(() => import("./import/index")),
});

export const timelineRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/timeline",
  component: lazyRouteComponent(() => import("./timeline/index")),
});

export const mediaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/media",
  component: lazyRouteComponent(() => import("./media")),
});

export const shareTokenRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/share/$token",
  component: lazyRouteComponent(() => import("./share/$token")),
});
