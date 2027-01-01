import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { HabitProgress } from "../habits/habit";
import { dailyHabit, inMonths, TEST_DAY, weeklyHabit, yearlyHabit } from "../habits/testing";
import { HabitRow } from "./habit-row";

describe("HabitRow", () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
    });

    /** The row of the habit on the day shown, today by default. */
    async function renderRow(habit: HabitProgress, editing = false, day = TEST_DAY) {
        const fixture = TestBed.createComponent(HabitRow);
        fixture.componentRef.setInput("habit", habit);
        fixture.componentRef.setInput("day", day);
        fixture.componentRef.setInput("today", TEST_DAY);
        fixture.componentRef.setInput("editing", editing);
        await fixture.whenStable();
        return fixture;
    }

    function element(fixture: ComponentFixture<HabitRow>): HTMLElement {
        return fixture.nativeElement;
    }

    it("shows the name and the progress, said in words to screen readers", async () => {
        const row = element(await renderRow(dailyHabit("Drink water", 2, 3)));

        expect(row.querySelector(".name")?.textContent).toBe("Drink water");
        expect(row.querySelector(".count")?.textContent).toBe("2/3");
        expect(row.querySelector(".count")?.getAttribute("aria-hidden")).toBe("true");
        expect(row.querySelector("button.main")?.textContent).toContain("2 sur 3 aujourd'hui");
        // A daily habit is about today, as the whole page.
        expect(row.querySelector(".period")).toBeNull();
    });

    it("says which period a weekly habit is about, and the days left to complete it", async () => {
        // TEST_DAY is a Saturday: Saturday and Sunday are left.
        const row = element(await renderRow(weeklyHabit("Sing", 2, TEST_DAY)));

        expect(row.querySelector(".count")?.textContent).toBe("1/2");
        expect(row.querySelector(".period")?.textContent).toBe("cette semaine · 2 j restants");
        expect(row.querySelector("button.main")?.textContent).toContain(
            "1 sur 2 cette semaine, fait aujourd'hui, 2 jours restants",
        );
    });

    it("stands out once the months of a yearly habit are over", async () => {
        // TEST_DAY is in December.
        const late = element(await renderRow(inMonths(yearlyHabit("See the dentist", 1), 2, 4)));
        const inTime = element(await renderRow(inMonths(yearlyHabit("Taxes", 1), 11, 12)));

        expect(late.querySelector(".period.late")?.textContent).toBe("en retard depuis fin avril");
        expect(inTime.querySelector(".period")?.textContent).toBe("avant fin décembre · 20 j");
        expect(inTime.querySelector(".late")).toBeNull();
    });

    it("says the months of a yearly habit while editing, late or not", async () => {
        const habit = inMonths(yearlyHabit("See the dentist", 1), 2, 4);
        const row = element(await renderRow(habit, true));

        expect(row.querySelector(".period")?.textContent).toBe("entre février et avril");
        expect(row.querySelector(".late")).toBeNull();
        expect(row.querySelector("a")?.getAttribute("aria-label")).toBe(
            "Modifier See the dentist, entre février et avril",
        );
    });

    describe("the check of the day shown", () => {
        // TEST_DAY is Saturday 12 December 2026, in the week from Monday 7.
        const MONDAY = "2026-12-07";

        function ring(row: HTMLElement): { completed: boolean; checked: boolean } {
            return {
                completed: row.querySelector("svg.ring")!.classList.contains("completed"),
                checked: row.querySelector(".ring .check") !== null,
            };
        }

        function spoken(row: HTMLElement): string {
            return row.querySelector("button.main .visually-hidden:last-child")!.textContent!;
        }

        it("is drawn for a weekly habit done that day, before its week is complete", async () => {
            const row = element(await renderRow(weeklyHabit("Sing", 3, MONDAY, TEST_DAY)));

            expect(ring(row)).toEqual({ completed: false, checked: true });
            expect(spoken(row)).toContain("2 sur 3 cette semaine, fait aujourd'hui");
        });

        it("is not drawn on a day the habit was not done, even once its week is complete", async () => {
            const row = element(await renderRow(weeklyHabit("Sing", 1, MONDAY)));

            expect(ring(row)).toEqual({ completed: true, checked: false });
            expect(spoken(row)).not.toContain("fait");
        });

        it("says another day was done, once there", async () => {
            const row = element(await renderRow(weeklyHabit("Sing", 3, MONDAY), false, MONDAY));

            expect(ring(row)).toEqual({ completed: false, checked: true });
            expect(spoken(row)).toContain("1 sur 3 cette semaine, fait ce jour-là");
        });

        it("is drawn for a daily habit once its day is complete, as before", async () => {
            expect(ring(element(await renderRow(dailyHabit("Drink water", 1, 3))))).toEqual({
                completed: false,
                checked: false,
            });
            expect(ring(element(await renderRow(dailyHabit("Drink water", 3, 3))))).toEqual({
                completed: true,
                checked: true,
            });
        });
    });

    it("shows the streak, if there is one", async () => {
        const row = element(await renderRow({ ...dailyHabit("Piano", 0, 1), streak: 5 }));

        expect(row.querySelector(".streak")?.textContent).toBe("🔥5");
        expect(row.querySelector(".streak")?.getAttribute("aria-hidden")).toBe("true");
        expect(row.querySelector("button.main")?.textContent).toContain("5 jours d'affilée");
        expect(
            element(await renderRow(dailyHabit("Piano", 0, 1))).querySelector(".streak"),
        ).toBeNull();
    });

    it("looks completed once the target is reached", async () => {
        expect(element(await renderRow(dailyHabit("Drink water", 2, 3))).classList).not.toContain(
            "completed",
        );
        expect(element(await renderRow(dailyHabit("Drink water", 3, 3))).classList).toContain(
            "completed",
        );
    });

    it("asks for a check-in when tapped", async () => {
        const fixture = await renderRow(dailyHabit("Drink water", 0, 3));
        const checkIn = vi.fn();
        fixture.componentInstance.checkIn.subscribe(checkIn);

        const button = element(fixture).querySelector<HTMLButtonElement>("button.main")!;
        button.click();

        expect(checkIn).toHaveBeenCalledOnce();
        expect(button.textContent).toContain("Marquer comme fait\u00a0:");
    });

    describe("celebration", () => {
        function celebration(fixture: ComponentFixture<HabitRow>) {
            return {
                confetti: element(fixture).querySelectorAll(".confetti .piece").length,
                spoken: element(fixture).querySelector("[role=status]")!.textContent!.trim(),
            };
        }

        async function tap(fixture: ComponentFixture<HabitRow>): Promise<void> {
            element(fixture).querySelector<HTMLButtonElement>("button.main")!.click();
            await fixture.whenStable();
        }

        afterEach(() => {
            vi.useRealTimers();
        });

        it("throws confetti, and says so, when a tap completes the period", async () => {
            const fixture = await renderRow(dailyHabit("Drink water", 2, 3));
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
            const fixture = await renderRow(dailyHabit("Drink water", 1, 3));

            await tap(fixture);

            expect(celebration(fixture)).toEqual({ confetti: 0, spoken: "" });
        });

        it("does not celebrate a check-in beyond the target: the period is celebrated once", async () => {
            const fixture = await renderRow(dailyHabit("Drink water", 3, 3));

            await tap(fixture);

            expect(celebration(fixture)).toEqual({ confetti: 0, spoken: "" });
        });

        it("does not celebrate a period completed before, e.g. loaded from the server", async () => {
            const fixture = await renderRow(dailyHabit("Drink water", 2, 3));

            fixture.componentRef.setInput("habit", dailyHabit("Drink water", 3, 3));
            await fixture.whenStable();

            expect(celebration(fixture)).toEqual({ confetti: 0, spoken: "" });
        });

        it("stops after a second", async () => {
            const fixture = await renderRow(dailyHabit("Drink water", 2, 3));
            // Faked once the row is shown: Angular waits on real timers to render it.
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

    it("offers to undo only on a day with a check-in, not for one of another day", async () => {
        const sing = weeklyHabit("Sing", 3, "2026-12-07");

        expect(element(await renderRow(sing)).querySelector(".undo")).toBeNull();
        expect(
            element(await renderRow(sing, false, "2026-12-07")).querySelector(".undo"),
        ).not.toBeNull();
    });

    it("offers to undo only when there is a check-in to undo", async () => {
        expect(
            element(await renderRow(dailyHabit("Drink water", 0, 3))).querySelector(".undo"),
        ).toBeNull();

        const fixture = await renderRow(dailyHabit("Drink water", 1, 3));
        const undo = vi.fn();
        fixture.componentInstance.undo.subscribe(undo);
        const button = element(fixture).querySelector<HTMLButtonElement>(".undo")!;
        button.click();

        expect(undo).toHaveBeenCalledOnce();
        // An arrow for the eyes, words for screen readers.
        expect(button.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
        expect(button.getAttribute("aria-label")).toBe("Annuler la dernière fois de Drink water");
    });

    it("links to the habit's form while editing, instead of checking in", async () => {
        const habit = dailyHabit("Drink water", 1, 3);
        const row = element(await renderRow(habit, true));

        const link = row.querySelector("a")!;
        expect(link.getAttribute("href")).toBe(`/habits/${habit.id}`);
        expect(link.getAttribute("aria-label")).toBe("Modifier Drink water");
        expect(row.querySelector("button")).toBeNull();
    });
});
