import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { settle } from "../habits/testing";
import { Auth } from "./auth";
import { FakeAuth } from "./fake-auth";
import { SignInPage } from "./sign-in-page";

describe("SignInPage", () => {
    let auth: FakeAuth;
    let router: Router;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [provideRouter([]), { provide: Auth, useClass: FakeAuth }],
        });
        auth = TestBed.inject(Auth) as FakeAuth;
        router = TestBed.inject(Router);
        vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
        await auth.signOut();
    });

    async function renderPage(): Promise<ComponentFixture<SignInPage>> {
        const fixture = TestBed.createComponent(SignInPage);
        await fixture.whenStable();
        return fixture;
    }

    function type(fixture: ComponentFixture<SignInPage>, selector: string, value: string): void {
        const input: HTMLInputElement = fixture.nativeElement.querySelector(selector);
        input.value = value;
        input.dispatchEvent(new Event("input"));
    }

    async function signIn(
        fixture: ComponentFixture<SignInPage>,
        email: string,
        password: string,
    ): Promise<void> {
        type(fixture, "#email", email);
        type(fixture, "#password", password);
        fixture.nativeElement.querySelector("button[type=submit]").click();
        await settle();
        await fixture.whenStable();
    }

    function text(fixture: ComponentFixture<SignInPage>): string {
        return fixture.nativeElement.textContent;
    }

    it("signs in with the right email and password, then opens today's habits", async () => {
        const fixture = await renderPage();

        await signIn(fixture, FakeAuth.email, FakeAuth.password);

        expect(auth.signedIn()).toBe(true);
        expect(router.navigateByUrl).toHaveBeenCalledWith("/");
    });

    it("ignores spaces around the email, often added by the phone's keyboard", async () => {
        // An email field (type="email") removes them itself.
        const fixture = await renderPage();

        await signIn(fixture, ` ${FakeAuth.email} `, FakeAuth.password);

        expect(auth.signedIn()).toBe(true);
    });

    it("says when the email or the password is wrong", async () => {
        const fixture = await renderPage();

        await signIn(fixture, FakeAuth.email, "wrong password");

        expect(fixture.nativeElement.querySelector("[role=alert]").textContent).toContain(
            "E-mail ou mot de passe incorrect.",
        );
        expect(auth.signedIn()).toBe(false);
        expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it("says when the sign-in service cannot be reached", async () => {
        auth.nextSignIn = "unreachable";
        const fixture = await renderPage();

        await signIn(fixture, FakeAuth.email, FakeAuth.password);

        expect(text(fixture)).toContain("Le service de connexion est injoignable.");
    });

    it("says when the sign-in is refused for another reason", async () => {
        auth.nextSignIn = "failed";
        const fixture = await renderPage();

        await signIn(fixture, FakeAuth.email, FakeAuth.password);

        expect(text(fixture)).toContain("La connexion n'a pas fonctionné.");
    });

    it("asks for the email and the password before trying", async () => {
        const signInSpy = vi.spyOn(auth, "signIn");
        const fixture = await renderPage();

        await signIn(fixture, "", "");

        expect(text(fixture)).toContain("Saisis ton e-mail.");
        expect(text(fixture)).toContain("Saisis ton mot de passe.");
        expect(signInSpy).not.toHaveBeenCalled();
    });

    it("asks for a valid email", async () => {
        const fixture = await renderPage();

        await signIn(fixture, "me", FakeAuth.password);

        expect(text(fixture)).toContain("Saisis un e-mail valide");
    });

    it("names the fields with a placeholder on screen, and in words for screen readers", async () => {
        const fixture = await renderPage();
        const element: HTMLElement = fixture.nativeElement;

        expect(element.querySelector("form h1")?.textContent).toBe("Habits");
        expect(element.querySelector("#email")?.getAttribute("placeholder")).toBe("E-mail");
        expect(element.querySelector("label[for=email]")?.textContent).toBe("E-mail");
        expect(element.querySelector("#password")?.getAttribute("placeholder")).toBe(
            "Mot de passe",
        );
        expect(element.querySelector("label[for=password]")?.textContent).toBe("Mot de passe");
    });

    it("lets the phone's password manager fill in the account", async () => {
        const fixture = await renderPage();

        const email = fixture.nativeElement.querySelector("#email");
        const password = fixture.nativeElement.querySelector("#password");
        expect(email.getAttribute("autocomplete")).toBe("username");
        expect(password.getAttribute("autocomplete")).toBe("current-password");
        expect(password.getAttribute("type")).toBe("password");
    });
});
