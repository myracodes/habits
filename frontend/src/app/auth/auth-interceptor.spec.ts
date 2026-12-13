import { HttpClient, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { firstValueFrom } from "rxjs";
import { settle } from "../habits/testing";
import { Auth } from "./auth";
import { authInterceptor } from "./auth-interceptor";
import { FakeAuth } from "./fake-auth";

describe("authInterceptor", () => {
    let http: HttpClient;
    let backend: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptors([authInterceptor])),
                provideHttpClientTesting(),
                { provide: Auth, useClass: FakeAuth },
            ],
        });
        http = TestBed.inject(HttpClient);
        backend = TestBed.inject(HttpTestingController);
    });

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
        const request = await sent("/api/days/2026-12-12");

        expect(request.headers.get("Authorization")).toBe(`Bearer ${FakeAuth.token}`);
    });

    it("never sends the token to another site", async () => {
        const request = await sent("https://example.com/api/days/2026-12-12");

        expect(request.headers.has("Authorization")).toBe(false);
    });

    it("sends the call without a token when there is none", async () => {
        await TestBed.inject(Auth).signOut();

        const request = await sent("/api/days/2026-12-12");

        expect(request.headers.has("Authorization")).toBe(false);
    });
});
