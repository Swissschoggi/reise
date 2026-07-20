import { rootRoute, indexRoute, placeIdRoute, placesIndexRoute } from "./routes/__root";

export const routeTree = rootRoute.addChildren([
  indexRoute,
  placesIndexRoute,
  placeIdRoute,
]);
