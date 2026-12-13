import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { Auth } from "./auth";

// Guards run before the router opens a page: true opens it, a URL tree opens another page instead.

/** The pages of the user's habits: signed out, the sign-in page opens instead. */
export const signedIn: CanActivateFn = () =>
    inject(Auth).signedIn() || inject(Router).createUrlTree(["/sign-in"]);

/** The sign-in page: already signed in, today's habits open instead. */
export const signedOut: CanActivateFn = () =>
    !inject(Auth).signedIn() || inject(Router).createUrlTree(["/"]);
