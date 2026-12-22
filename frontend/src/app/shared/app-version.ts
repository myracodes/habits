import { InjectionToken } from "@angular/core";

// Replaced by their values when the published app is built (--define, in deploy-app.yml). Not
// replaced in development and in the tests: they stay undeclared, and typeof says so.
declare const APP_COMMIT: string;
declare const APP_BUILT_ON: string;

/** Which version of the app runs: its commit, and the day it was built (ISO). */
export interface AppVersion {
    readonly commit: string;
    readonly builtOn: string;
}

/** The version of the app, or undefined when it was not built for publishing. A token, for the tests. */
export const APP_VERSION = new InjectionToken<AppVersion | undefined>("APP_VERSION", {
    factory: () =>
        typeof APP_COMMIT === "undefined"
            ? undefined
            : { commit: APP_COMMIT, builtOn: APP_BUILT_ON },
});
