import { HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { from, switchMap } from "rxjs";
import { API_URL } from "../shared/api-url";
import { Auth } from "./auth";

/**
 * Adds the user's token to every call to the API: `Authorization: Bearer <token>`.
 * An interceptor sees every request made with HttpClient, like a middleware.
 *
 * Without a token (e.g. offline with an expired one), the request goes without it: the API answers
 * 401, and the outbox tries again later, once the token is renewed.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
    // The token is only for the API: never sent to another site, the app's own site included.
    if (!request.url.startsWith(`${inject(API_URL)}/api/`)) {
        return next(request);
    }
    return from(inject(Auth).accessToken()).pipe(
        switchMap((token) =>
            next(
                token === undefined
                    ? request
                    : request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }),
            ),
        ),
    );
};
