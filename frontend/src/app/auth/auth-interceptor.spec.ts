import { HttpClient, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { firstValueFrom } from "rxjs";
import { settle } from "../habits/testing";
import { API_URL } from "../shared/api-url";
import { Auth } from "./auth";
import { authInterceptor } from "./auth-interceptor";
import { FakeAuth } from "./fake-auth";

describe("authInterceptor", () => {
    let http: HttpClient;
    let backend: HttpTestingController;

    /** The API on the app's own site, as in development, or at this address, as in production. */
    function useApiAt(apiUrl = ""): void {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptors([authInterceptor])),
                provideHttpClientTesting(),
                { provide: Auth, useClass: FakeAuth },
                { provide: API_URL, useValue: apiUrl },
            ],
        });
        http = TestBed.inject(HttpClient);
        backend = TestBed.inject(HttpTestingController);
    }

    afterEach(() => {
        backend.verify();
    });

    /** Sends a GET, and gives the request as it left the app. */
    async function sent(url: string) {
        void firstValueFrom(http.get(url)).catch(() => undefined);
        await settle();
        return backend.expectOne(url).request;
    }

    it("adds the user's token to the calls to the API", async () => {
        useApiAt();

        const request = await sent("/api/days/2026-12-12");

        expect(request.headers.get("Authorization")).toBe(`Bearer ${FakeAuth.token}`);
    });

    it("never sends the token to another site", async () => {
        useApiAt();

        const request = await sent("https://example.com/api/days/2026-12-12");

        expect(request.headers.has("Authorization")).toBe(false);
    });

    it("sends the call without a token when there is none", async () => {
        useApiAt();
        await TestBed.inject(Auth).signOut();

        const request = await sent("/api/days/2026-12-12");

        expect(request.headers.has("Authorization")).toBe(false);
    });

    describe("with the API on another site, as in production", () => {
        beforeEach(() => useApiAt("https://api.example.com"));

        it("adds the user's token to the calls to the API", async () => {
            const request = await sent("https://api.example.com/api/days/2026-12-12");

            expect(request.headers.get("Authorization")).toBe(`Bearer ${FakeAuth.token}`);
        });

        it("never sends the token to the app's own site", async () => {
            const request = await sent("/api/days/2026-12-12");

            expect(request.headers.has("Authorization")).toBe(false);
        });

        it("never sends the token to a site whose address starts like the API's", async () => {
            const request = await sent("https://api.example.com.evil.example/api/days/2026-12-12");

            expect(request.headers.has("Authorization")).toBe(false);
        });
    });
});
