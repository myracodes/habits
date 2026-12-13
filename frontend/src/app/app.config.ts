import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from "@angular/core";
import {
    PreloadAllModules,
    provideRouter,
    withComponentInputBinding,
    withPreloading,
} from "@angular/router";
import { routes } from "./app.routes";
import { Auth } from "./auth/auth";
import { authInterceptor } from "./auth/auth-interceptor";
import { SupabaseAuth } from "./auth/supabase-auth";
import { supabaseProject } from "./auth/supabase-project";
import { IndexedDbStore, LocalStore } from "./shared/local-store";

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes, withComponentInputBinding(), withPreloading(PreloadAllModules)),
        provideHttpClient(withInterceptors([authInterceptor])),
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
