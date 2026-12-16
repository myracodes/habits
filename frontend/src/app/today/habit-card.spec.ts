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
        expect(card.querySelector(".details")?.textContent).toBe(
            "3 fois par jour\u00a0· 2/3 aujourd'hui",
        );
    });

    it("shows the streak, if there is one", async () => {
        const card = element(await renderCard({ ...dailyHabit("Piano", 0, 1), streak: 5 }));

        expect(card.querySelector(".streak")?.textContent).toContain("🔥 5");
        expect(card.querySelector(".streak")?.textContent).toContain("5 jours d'affilée");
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
        expect(button.textContent).toContain("Marquer comme fait\u00a0:");
    });

    describe("celebration", () => {
        function celebration(fixture: ComponentFixture<HabitCard>) {
            return {
                confetti: element(fixture).querySelectorAll(".confetti .piece").length,
                spoken: element(fixture).querySelector("[role=status]")!.textContent!.trim(),
            };
        }

        async function tap(fixture: ComponentFixture<HabitCard>): Promise<void> {
            element(fixture).querySelector<HTMLButtonElement>("button.main")!.click();
            await fixture.whenStable();
        }

        afterEach(() => {
            vi.useRealTimers();
        });

        it("throws confetti, and says so, when a tap completes the period", async () => {
            const fixture = await renderCard(dailyHabit("Drink water", 2, 3));
            const checkIn = vi.fn();
            fixture.componentInstance.checkIn.subscribe(checkIn);

            await tap(fixture);

            expect(checkIn).toHaveBeenCalledOnce();
            expect(celebration(fixture)).toEqual({
                confetti: 12,
                spoken: "Drink water\u00a0: fait aujourd'hui\u00a0!",
            });
            // Screen readers hear the sentence, not twelve empty pieces.
            expect(element(fixture).querySelector(".confetti")!.getAttribute("aria-hidden")).toBe(
                "true",
            );
        });

        it("does not celebrate a check-in short of the target", async () => {
            const fixture = await renderCard(dailyHabit("Drink water", 1, 3));

            await tap(fixture);

            expect(celebration(fixture)).toEqual({ confetti: 0, spoken: "" });
        });

        it("does not celebrate a check-in beyond the target: the period is celebrated once", async () => {
            const fixture = await renderCard(dailyHabit("Drink water", 3, 3));

            await tap(fixture);

            expect(celebration(fixture)).toEqual({ confetti: 0, spoken: "" });
        });

        it("does not celebrate a period completed before, e.g. loaded from the server", async () => {
            const fixture = await renderCard(dailyHabit("Drink water", 2, 3));

            fixture.componentRef.setInput("habit", dailyHabit("Drink water", 3, 3));
            await fixture.whenStable();

            expect(celebration(fixture)).toEqual({ confetti: 0, spoken: "" });
        });

        it("stops after a second", async () => {
            const fixture = await renderCard(dailyHabit("Drink water", 2, 3));
            // Faked once the card is shown: Angular waits on real timers to render it.
            vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
            element(fixture).querySelector<HTMLButtonElement>("button.main")!.click();

            await vi.advanceTimersByTimeAsync(999);
            fixture.detectChanges();
            expect(celebration(fixture).confetti).toBe(12);

            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
            expect(celebration(fixture)).toEqual({ confetti: 0, spoken: "" });
        });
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
        expect(button.getAttribute("aria-label")).toBe("Annuler la dernière fois de Drink water");
    });

    it("links to the habit's form while editing, instead of checking in", async () => {
        const habit = dailyHabit("Drink water", 1, 3);
        const card = element(await renderCard(habit, true));

        const link = card.querySelector("a")!;
        expect(link.getAttribute("href")).toBe(`/habits/${habit.id}`);
        expect(link.getAttribute("aria-label")).toBe("Modifier Drink water");
        expect(card.querySelector("button")).toBeNull();
    });
});
