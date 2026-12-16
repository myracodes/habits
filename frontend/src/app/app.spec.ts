import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { App } from "./app";
import { routes } from "./app.routes";
import { Auth } from "./auth/auth";
import { FakeAuth } from "./auth/fake-auth";
import { settle } from "./habits/testing";
import { LocalStore } from "./shared/local-store";
import { MemoryStore } from "./shared/memory-store";

describe("App", () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideRouter(routes),
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
    });

    it("opens the sign-in page as soon as the user is signed out", async () => {
        const fixture = TestBed.createComponent(App);
        const router = TestBed.inject(Router);
        await router.navigateByUrl("/");
        await fixture.whenStable();

        await TestBed.inject(Auth).signOut();
        await fixture.whenStable();
        await settle();

        expect(router.url).toBe("/sign-in");
        expect(fixture.nativeElement.textContent).toContain(
            "Connecte-toi pour voir tes habitudes.",
        );
    });
});
