import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { routes } from "./app.routes";
import { TodayPage } from "./today/today-page";

describe("routes", () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
        });
    });

    it("opens the Today page at the root", async () => {
        const harness = await RouterTestingHarness.create();

        expect(await harness.navigateByUrl("/", TodayPage)).toBeInstanceOf(TodayPage);
    });

    it("sends unknown addresses to the Today page", async () => {
        const harness = await RouterTestingHarness.create();

        expect(await harness.navigateByUrl("/unknown", TodayPage)).toBeInstanceOf(TodayPage);
    });
});
