import { InjectionToken, isDevMode } from "@angular/core";

/**
 * Where the API is, without the final slash: the calls go to `${API_URL}/api/...`.
 *
 * In development and in the tests, nothing: the calls stay on the app's own address, and `ng serve`
 * forwards them to the backend (proxy.conf.json). In the production build, the app is on GitHub
 * Pages and the API on Render, another site, which allows the app's calls (CORS).
 */
export const API_URL = new InjectionToken<string>("API_URL", {
    providedIn: "root",
    factory: () => (isDevMode() ? "" : "https://myracodes-habits.onrender.com"),
});
