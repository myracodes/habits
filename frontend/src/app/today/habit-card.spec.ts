import { TestBed } from "@angular/core/testing";
import { HabitProgress } from "../habits/habit";
import { HabitCard } from "./habit-card";

describe("HabitCard", () => {
    async function renderCard(done: number): Promise<HTMLElement> {
        const habit: HabitProgress = {
            id: "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a",
            name: "Drink water",
            frequency: { times: 3, cadence: "DAILY" },
            progress: {
                done,
                target: 3,
                completed: done >= 3,
                periodStart: "2026-12-12",
                periodEnd: "2026-12-12",
            },
        };
        const fixture = TestBed.createComponent(HabitCard);
        fixture.componentRef.setInput("habit", habit);
        await fixture.whenStable();
        return fixture.nativeElement;
    }

    it("shows the name, the frequency and the progress", async () => {
        const card = await renderCard(2);

        expect(card.querySelector(".name")?.textContent).toBe("Drink water");
        expect(card.querySelector(".details")?.textContent).toBe("3 times a day · 2 of 3 today");
    });

    it("looks completed once the target is reached", async () => {
        expect((await renderCard(2)).classList).not.toContain("completed");
        expect((await renderCard(3)).classList).toContain("completed");
    });
});
