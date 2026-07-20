import { rootRoute, indexRoute, loginRoute, registerRoute, placesIndexRoute, placeIdRoute, tripsIndexRoute, tripIdRoute, journalRoute, expensesRoute } from "./routes/__root";

export const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  registerRoute,
  placesIndexRoute,
  placeIdRoute,
  tripsIndexRoute,
  tripIdRoute,
  journalRoute,
  expensesRoute,
]);
