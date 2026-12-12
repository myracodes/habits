import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { CheckIn } from "./habit";
import { Outbox } from "./outbox";
import { settle } from "./testing";

describe("Outbox", () => {
    const checkIn: CheckIn = {
        id: "7d1f4b2e-3a5c-4e6f-8a9b-0c1d2e3f4a5b",
        habitId: "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a",
        date: "2026-12-12",
    };
    const url = `/api/check-ins/${checkIn.id}`;

    let outbox: Outbox;
    let backend: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        outbox = TestBed.inject(Outbox);
        backend = TestBed.inject(HttpTestingController);
    });

    afterEach(() => backend.verify());

    it("sends a check-in as a PUT on its id", async () => {
        const sent = outbox.send({ type: "checkIn", checkIn });
        await settle();

        const request = backend.expectOne({ method: "PUT", url });
        expect(request.request.body).toEqual({ habitId: checkIn.habitId, date: "2026-12-12" });
        request.flush(checkIn);
        await expect(sent).resolves.toBeUndefined();
    });

    it("sends an undo as a DELETE of the check-in", async () => {
        const sent = outbox.send({ type: "undoCheckIn", checkIn });
        await settle();

        backend
            .expectOne({ method: "DELETE", url })
            .flush(null, { status: 204, statusText: "No Content" });
        await expect(sent).resolves.toBeUndefined();
    });

    it("sends the changes one at a time, in the order they were made", async () => {
        outbox.send({ type: "checkIn", checkIn });
        outbox.send({ type: "undoCheckIn", checkIn });
        await settle();

        // The undo waits until the server has the check-in.
        const put = backend.expectOne({ method: "PUT", url });
        backend.expectNone({ method: "DELETE", url });

        put.flush(checkIn);
        await settle();
        backend.expectOne({ method: "DELETE", url });
    });

    it("rejects a change the server cannot get, and goes on with the next one", async () => {
        const failed = outbox.send({ type: "checkIn", checkIn });
        outbox.send({ type: "undoCheckIn", checkIn });
        await settle();

        backend.expectOne({ method: "PUT", url }).error(new ProgressEvent("error"));
        await expect(failed).rejects.toBeDefined();
        await settle();
        backend.expectOne({ method: "DELETE", url });
    });
});
