import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { API_URL } from "../shared/api-url";
import { HabitApi } from "./habit-api";

describe("HabitApi", () => {
    function useApiAt(apiUrl: string): { api: HabitApi; backend: HttpTestingController } {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: API_URL, useValue: apiUrl },
            ],
        });
        return { api: TestBed.inject(HabitApi), backend: TestBed.inject(HttpTestingController) };
    }

    it("calls the API on the app's own site, as in development", () => {
        const { api, backend } = useApiAt("");

        void api.dayOverview("2026-12-12");

        backend.expectOne("/api/days/2026-12-12");
        backend.verify();
    });

    it("calls the API at its address, as in production", () => {
        const { api, backend } = useApiAt("https://api.example.com");

        void api.dayOverview("2026-12-12");
        void api.undoCheckIn("7d1f4b2e-3a5c-4e6f-8a9b-0c1d2e3f4a5b");

        backend.expectOne("https://api.example.com/api/days/2026-12-12");
        backend.expectOne({
            method: "DELETE",
            url: "https://api.example.com/api/check-ins/7d1f4b2e-3a5c-4e6f-8a9b-0c1d2e3f4a5b",
        });
        backend.verify();
    });
});
