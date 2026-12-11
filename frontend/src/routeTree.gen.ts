import { rootRoute, indexRoute, loginRoute, registerRoute, mapRoute, placesIndexRoute, placeIdRoute, tripsIndexRoute, tripIdRoute, journalRoute, expensesRoute, importRoute, timelineRoute, mediaRoute } from "./routes/__root";

export const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  registerRoute,
  mapRoute,
  placesIndexRoute,
  placeIdRoute,
  tripsIndexRoute,
  tripIdRoute,
  journalRoute,
  expensesRoute,
  importRoute,
  timelineRoute,
  mediaRoute,
]);
