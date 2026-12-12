import { rootRoute, indexRoute, loginRoute, registerRoute, mapRoute, atlasRoute, placesIndexRoute, placeIdRoute, tripsIndexRoute, tripIdRoute, journalRoute, expensesRoute, importRoute, timelineRoute, mediaRoute, shareTokenRoute } from "./routes/__root";

export const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  registerRoute,
  mapRoute,
  atlasRoute,
  placesIndexRoute,
  placeIdRoute,
  tripsIndexRoute,
  tripIdRoute,
  journalRoute,
  expensesRoute,
  importRoute,
  timelineRoute,
  mediaRoute,
  shareTokenRoute,
]);
