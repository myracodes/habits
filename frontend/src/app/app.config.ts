import { provideHttpClient } from "@angular/common/http";
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from "@angular/core";
import { provideRouter, withComponentInputBinding } from "@angular/router";
import { routes } from "./app.routes";
import { IndexedDbStore, LocalStore } from "./shared/local-store";

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        // Which adapter implements the port, like a backend Configuration class. Tests use MemoryStore.
        { provide: LocalStore, useClass: IndexedDbStore },
    ],
};
