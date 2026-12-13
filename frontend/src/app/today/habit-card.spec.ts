import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { HabitProgress } from "../habits/habit";
import { dailyHabit } from "../habits/testing";
import { HabitCard } from "./habit-card";

describe("HabitCard", () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
    });

    async function renderCard(habit: HabitProgress, editing = false) {
        const fixture = TestBed.createComponent(HabitCard);
        fixture.componentRef.setInput("habit", habit);
        fixture.componentRef.setInput("editing", editing);
        await fixture.whenStable();
        return fixture;
    }

    function element(fixture: ComponentFixture<HabitCard>): HTMLElement {
        return fixture.nativeElement;
    }

    it("shows the name, the frequency and the progress", async () => {
        const card = element(await renderCard(dailyHabit("Drink water", 2, 3)));

        expect(card.querySelector(".name")?.textContent).toBe("Drink water");
        expect(card.querySelector(".details")?.textContent).toBe("3 times a day · 2 of 3 today");
    });

    it("shows the streak, if there is one", async () => {
        const card = element(await renderCard({ ...dailyHabit("Piano", 0, 1), streak: 5 }));

        expect(card.querySelector(".streak")?.textContent).toContain("🔥 5");
        expect(card.querySelector(".streak")?.textContent).toContain("5 days in a row");
        expect(
            element(await renderCard(dailyHabit("Piano", 0, 1))).querySelector(".streak"),
        ).toBeNull();
    });

    it("looks completed once the target is reached", async () => {
        expect(element(await renderCard(dailyHabit("Drink water", 2, 3))).classList).not.toContain(
            "completed",
        );
        expect(element(await renderCard(dailyHabit("Drink water", 3, 3))).classList).toContain(
            "completed",
        );
    });

    it("asks for a check-in when tapped", async () => {
        const fixture = await renderCard(dailyHabit("Drink water", 0, 3));
        const checkIn = vi.fn();
        fixture.componentInstance.checkIn.subscribe(checkIn);

        const button = element(fixture).querySelector<HTMLButtonElement>("button.main")!;
        button.click();

        expect(checkIn).toHaveBeenCalledOnce();
        expect(button.textContent).toContain("Check in:");
    });

    it("offers to undo only when there is a check-in to undo", async () => {
        expect(
            element(await renderCard(dailyHabit("Drink water", 0, 3))).querySelector(".undo"),
        ).toBeNull();

        const fixture = await renderCard(dailyHabit("Drink water", 1, 3));
        const undo = vi.fn();
        fixture.componentInstance.undo.subscribe(undo);
        const button = element(fixture).querySelector<HTMLButtonElement>(".undo")!;
        button.click();

        expect(undo).toHaveBeenCalledOnce();
        expect(button.getAttribute("aria-label")).toBe("Undo the last check-in of Drink water");
    });

    it("links to the habit's form while editing, instead of checking in", async () => {
        const habit = dailyHabit("Drink water", 1, 3);
        const card = element(await renderCard(habit, true));

        const link = card.querySelector("a")!;
        expect(link.getAttribute("href")).toBe(`/habits/${habit.id}`);
        expect(link.getAttribute("aria-label")).toBe("Edit Drink water");
        expect(card.querySelector("button")).toBeNull();
    });
});
