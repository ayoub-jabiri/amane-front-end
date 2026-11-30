/** Himaya paths, relative to the normalized `BACKEND_URL` (`…/api/v1`), except `health`. */
export const backendEndpoints = {
  login: "/login",
  register: "/register",
  chat: "/chat",
  incidents: "/incidents",
  mapZones: "/map/zones",
  nearestCenters: "/centers/nearest",
  /** Lives at the backend root, outside `/api/v1`. */
  health: "/up",
} as const;
