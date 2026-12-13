import { Component, effect, inject } from "@angular/core";
import { Router, RouterOutlet } from "@angular/router";
import { Auth } from "./auth/auth";

@Component({
    selector: "app-root",
    imports: [RouterOutlet],
    templateUrl: "./app.html",
    styleUrl: "./app.scss",
})
export class App {
    constructor() {
        const auth = inject(Auth);
        const router = inject(Router);
        // Signed out here, in another tab, or for good by the sign-in service: back to the sign-in page.
        effect(() => {
            if (!auth.signedIn()) {
                void router.navigateByUrl("/sign-in");
            }
        });
    }
}
