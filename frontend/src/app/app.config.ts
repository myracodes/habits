import { provideHttpClient, withInterceptors } from "@angular/common/http";
import {
    ApplicationConfig,
    inject,
    isDevMode,
    provideAppInitializer,
    provideBrowserGlobalErrorListeners,
} from "@angular/core";
import {
    PreloadAllModules,
    provideRouter,
    withComponentInputBinding,
    withPreloading,
} from "@angular/router";
import { provideServiceWorker } from "@angular/service-worker";
import { AppUpdates } from "./app-updates";
import { routes } from "./app.routes";
import { Auth } from "./auth/auth";
import { authInterceptor } from "./auth/auth-interceptor";
import { SupabaseAuth } from "./auth/supabase-auth";
import { supabaseProject } from "./auth/supabase-project";
import { IndexedDbStore, LocalStore } from "./shared/local-store";
import { provideFrenchLocale } from "./shared/locale";

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideFrenchLocale(),
        provideRouter(routes, withComponentInputBinding(), withPreloading(PreloadAllModules)),
        provideHttpClient(withInterceptors([authInterceptor])),
        // The app's files are kept on the phone (ngsw-config.json): it opens without network.
        provideServiceWorker("ngsw-worker.js", {
            // Only in the production build: with ng serve, the files change on every save.
            enabled: !isDevMode(),
            // Once the app has started, not to slow down its first display.
            registrationStrategy: "registerWhenStable:30000",
        }),
        provideAppInitializer(() => inject(AppUpdates).watch()),
        // Which adapter implements each port, like a backend Configuration class.
        // The tests use MemoryStore and FakeAuth.
        { provide: LocalStore, useClass: IndexedDbStore },
        {
            provide: Auth,
            useFactory: () =>
                new SupabaseAuth({
                    project: supabaseProject,
                    storage: localStorage,
                    autoRefreshToken: true,
                }),
        },
    ],
};
