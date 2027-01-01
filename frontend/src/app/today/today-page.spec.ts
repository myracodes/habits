import { dayOverview, moveToDay } from "../habits/day-overview";
import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Auth } from "../auth/auth";
import { FakeAuth } from "../auth/fake-auth";
import { Category, DayOverview, HabitProgress } from "../habits/habit";
import { HabitStore } from "../habits/habit-store";
import {
    dailyHabit,
    dueOn,
    inMonths,
    pauseOver,
    settle,
    TEST_DAY,
    weeklyHabit,
    yearlyHabit,
} from "../habits/testing";
import { LocalStore } from "../shared/local-store";
import { MemoryStore } from "../shared/memory-store";
import { TodayPage } from "./today-page";

describe("TodayPage", () => {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

    let backend: HttpTestingController;

    beforeEach(() => {
        // Only the clock is faked: Saturday 12 December 2026, 9:00 on the phone.
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 11, 12, 9, 0));

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideRouter([]),
                { provide: LocalStore, useClass: MemoryStore },
                { provide: Auth, useClass: FakeAuth },
            ],
        });
        backend = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        // First: if verify() fails, the fake clock must not leak into the next tests.
        vi.useRealTimers();
        backend.verify(); // no unexpected request
    });

    async function renderPage(): Promise<ComponentFixture<TodayPage>> {
        const fixture = TestBed.createComponent(TodayPage);
        await update(fixture);
        return fixture;
    }

    /** Lets the promises run (answers, the phone's storage), then shows the result. */
    async function update(fixture: ComponentFixture<TodayPage>): Promise<void> {
        await settle();
        await fixture.whenStable();
    }

    async function answer(fixture: ComponentFixture<TodayPage>, overview: DayOverview) {
        backend.expectOne(`/api/days/${overview.date}`).flush(overview);
        await update(fixture);
    }

    function cannotReachServer(): void {
        backend.expectOne(`/api/days/${TEST_DAY}`).error(new ProgressEvent("error"));
    }

    async function renderPageWith(
        ...habits: HabitProgress[]
    ): Promise<ComponentFixture<TodayPage>> {
        const fixture = await renderPage();
        await answer(fixture, dayOverview(TEST_DAY, habits));
        return fixture;
    }

    function text(fixture: ComponentFixture<TodayPage>): string {
        return fixture.nativeElement.textContent;
    }

    function status(fixture: ComponentFixture<TodayPage>): string {
        return fixture.nativeElement.querySelector("header [role=status]").textContent.trim();
    }

    function click(fixture: ComponentFixture<TodayPage>, selector: string): void {
        fixture.nativeElement.querySelector(selector).click();
        fixture.detectChanges();
    }

    describe("showing the day", () => {
        it("is titled Aujourd'hui: the header of every page says the date", async () => {
            const fixture = await renderPageWith();

            expect(fixture.nativeElement.querySelector("h1").textContent).toBe("Aujourd'hui");
        });

        it("shows each habit with its progress, in the order sent by the server", async () => {
            const fixture = await renderPageWith(
                dailyHabit("Drink water", 2, 3),
                dailyHabit("Stretch", 0, 1),
            );

            const items = fixture.nativeElement.querySelectorAll("li");
            expect(items.length).toBe(2);
            expect(items[0].textContent).toContain("Drink water");
            expect(items[0].textContent).toContain("2/3");
            expect(items[1].textContent).toContain("Stretch");
        });

        it("offers to create the first habit when there is none", async () => {
            const fixture = await renderPageWith();

            expect(text(fixture)).toContain("Aucune habitude pour l'instant.");
            const link = fixture.nativeElement.querySelector(".message a.button");
            expect(link.textContent).toContain("Créer ta première habitude");
            expect(link.getAttribute("href")).toBe("/habits/new");
        });

        it("says it is loading until the server answers", async () => {
            const fixture = await renderPage();

            expect(text(fixture)).toContain("Chargement…");
            backend.expectOne(`/api/days/${TEST_DAY}`);
        });

        it("offers to try again when the server cannot be reached", async () => {
            const fixture = await renderPage();
            cannotReachServer();
            await update(fixture);
            expect(text(fixture)).toContain("Le serveur est injoignable.");

            click(fixture, "[role=alert] button");
            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 0, 3)]));

            expect(text(fixture)).toContain("Drink water");
        });

        it("shows the habits saved on the phone at once, then the server's", async () => {
            await TestBed.inject(LocalStore).set(
                "overview",
                dayOverview(TEST_DAY, [dailyHabit("Drink water", 1, 3)]),
            );

            const fixture = await renderPage();
            expect(text(fixture)).toContain("1/3");

            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 2, 3)]));
            expect(text(fixture)).toContain("2/3");
        });

        it("says it shows the saved habits when the server cannot be reached", async () => {
            await TestBed.inject(LocalStore).set(
                "overview",
                dayOverview(TEST_DAY, [dailyHabit("Drink water", 1, 3)]),
            );
            const fixture = await renderPage();

            cannotReachServer();
            await update(fixture);

            expect(text(fixture)).toContain("1/3");
            expect(status(fixture)).toBe("Hors ligne · données enregistrées sur ce téléphone");
        });

        it("shows the new day once it is reloaded the next morning", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 3, 3));

            vi.setSystemTime(new Date(2026, 11, 13, 8, 0));
            void TestBed.inject(HabitStore).refresh();
            await answer(fixture, dayOverview("2026-12-13", [dailyHabit("Drink water", 0, 3)]));

            expect(fixture.nativeElement.querySelector("[aria-live=polite]").textContent).toBe(
                "Aujourd'hui, dimanche 13 décembre",
            );
            expect(text(fixture)).toContain("0/3");
        });

        it("reloads the day when the phone gets its network back", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            window.dispatchEvent(new Event("online"));
            await answer(fixture, dayOverview(TEST_DAY, [dailyHabit("Drink water", 2, 3)]));

            expect(text(fixture)).toContain("2/3");
        });
    });

    describe("checking in", () => {
        it("shows the check-in at once, before the server answers", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");

            expect(text(fixture)).toContain("2/3");
            await settle();
            backend.expectOne({ method: "PUT" });
        });

        it("sends the check-in with an id made on the phone and the phone's day", async () => {
            const habit = dailyHabit("Drink water", 0, 3);
            const fixture = await renderPageWith(habit);

            click(fixture, "button.main");
            await settle();

            const request = backend.expectOne(
                ({ method, url }) => method === "PUT" && url.startsWith("/api/check-ins/"),
            );
            expect(request.request.url.split("/").at(-1)).toMatch(UUID);
            expect(request.request.body).toEqual({ habitId: habit.id, date: TEST_DAY });
        });

        it("says it is saving until the server has the check-in", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");
            expect(status(fixture)).toBe("Enregistrement…");

            await settle();
            backend.expectOne({ method: "PUT" }).flush({});
            await update(fixture);
            expect(status(fixture)).toBe("");
        });

        it("keeps the check-in and says it will be sent when the server cannot be reached", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");
            await settle();
            backend.expectOne({ method: "PUT" }).error(new ProgressEvent("error"));
            await update(fixture);

            expect(text(fixture)).toContain("2/3");
            expect(status(fixture)).toBe("Hors ligne · 1 modification à envoyer");
        });

        it("takes the check-in back and says so when the server refuses it", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            click(fixture, "button.main");
            await settle();
            backend.expectOne({ method: "PUT" }).flush(null, {
                status: 404,
                statusText: "Not Found",
            });
            await update(fixture);

            expect(text(fixture)).toContain("1/3");
            expect(fixture.nativeElement.querySelector("[role=alert]").textContent).toContain(
                "Une modification n'a pas pu être enregistrée\u00a0: elle a été annulée.",
            );

            // Dismissing asks the server for the day again: the phone's data may be outdated.
            click(fixture, "[role=alert] button");
            await answer(fixture, dayOverview(TEST_DAY, []));
            expect(fixture.nativeElement.querySelector("[role=alert]")).toBeNull();
            expect(text(fixture)).toContain("Aucune habitude pour l'instant.");
        });
    });

    describe("undoing", () => {
        it("removes the last check-in at once and tells the server", async () => {
            const habit = dailyHabit("Drink water", 2, 3);
            const fixture = await renderPageWith(habit);

            click(fixture, "button.undo");

            expect(text(fixture)).toContain("1/3");
            await settle();
            const lastCheckIn = habit.progress.checkIns[1];
            backend.expectOne({ method: "DELETE", url: `/api/check-ins/${lastCheckIn.id}` });
        });
    });

    describe("habits due on some days only", () => {
        function names(fixture: ComponentFixture<TodayPage>): string[] {
            return [...fixture.nativeElement.querySelectorAll("li .name")].map(
                (name: HTMLElement) => name.textContent!,
            );
        }

        // TEST_DAY is a Saturday.
        const habits = () => [
            dueOn(dailyHabit("Vitamins", 0, 1), "SUNDAY"),
            dueOn(dailyHabit("Yoga", 0, 1), "SATURDAY", "SUNDAY"),
            dailyHabit("Piano", 0, 1),
        ];

        it("shows only the habits due today", async () => {
            const fixture = await renderPageWith(...habits());

            expect(names(fixture)).toEqual(["Yoga", "Piano"]);
        });

        it("shows every habit while editing, with the days of those due on some days only", async () => {
            const fixture = await renderPageWith(...habits());

            click(fixture, "button.edit");
            await update(fixture);

            expect(names(fixture)).toEqual(["Vitamins", "Yoga", "Piano"]);
            const rows = fixture.nativeElement.querySelectorAll("li");
            expect(rows[0].querySelector(".period").textContent).toBe("le dimanche");
            expect(rows[1].querySelector(".period").textContent).toBe("sam., dim.");
            expect(rows[2].querySelector(".period")).toBeNull();
            expect(rows[1].querySelector("a").getAttribute("aria-label")).toBe(
                "Modifier Yoga, samedi et dimanche",
            );
        });

        it("says when nothing is planned today, and still offers to edit the habits", async () => {
            const fixture = await renderPageWith(dueOn(dailyHabit("Vitamins", 0, 1), "SUNDAY"));

            expect(text(fixture)).toContain("Rien de prévu aujourd'hui.");
            expect(text(fixture)).not.toContain("Créer ta première habitude");
            expect(fixture.nativeElement.querySelector("button.edit")).not.toBeNull();
        });
    });

    describe("yearly habits with months of their own", () => {
        function names(fixture: ComponentFixture<TodayPage>): string[] {
            return [...fixture.nativeElement.querySelectorAll("li .name")].map(
                (name: HTMLElement) => name.textContent!,
            );
        }

        /** The page opened on that day of 2026, with a habit to do between February and April. */
        async function renderPageOn(day: string, ...doneOn: string[]) {
            vi.setSystemTime(new Date(`${day}T09:00:00`));
            const dentist = inMonths(yearlyHabit("See the dentist", 1, ...doneOn), 2, 4);
            const fixture = await renderPage();
            await answer(fixture, dayOverview(day, [dentist]));
            return fixture;
        }

        it("wait for their months, and can still be edited", async () => {
            const fixture = await renderPageOn("2026-01-31");

            expect(names(fixture)).toEqual([]);
            expect(text(fixture)).toContain("Rien de prévu aujourd'hui.");
            click(fixture, "button.edit");
            await update(fixture);
            expect(names(fixture)).toEqual(["See the dentist"]);
        });

        it("are shown in their months, with the days left", async () => {
            const fixture = await renderPageOn("2026-04-19");

            expect(text(fixture)).toContain("avant fin avril · 12 j");
        });

        it("stay late until they are done", async () => {
            const fixture = await renderPageOn("2026-06-01");

            expect(text(fixture)).toContain("en retard depuis fin avril");
        });

        it("stay on the day they are checked in, and are gone the next day", async () => {
            const fixture = await renderPageOn("2026-03-20");

            click(fixture, "button.main");
            await update(fixture);

            expect(names(fixture)).toEqual(["See the dentist"]);
            expect(fixture.nativeElement.querySelector(".undo")).not.toBeNull();
            backend.expectOne({ method: "PUT" }).flush(null);

            expect(names(await renderPageOn("2026-03-21", "2026-03-20"))).toEqual([]);
        });
    });

    describe("archived habits", () => {
        const archived = (habit: HabitProgress) => ({ ...habit, archivedOn: "2026-12-10" });

        it("are not shown, even while editing", async () => {
            const fixture = await renderPageWith(
                archived(dailyHabit("Piano", 0, 1)),
                dailyHabit("Read", 0, 1),
            );

            expect(text(fixture)).not.toContain("Piano");
            click(fixture, "button.edit");
            await update(fixture);
            expect(text(fixture)).not.toContain("Piano");
            expect(text(fixture)).toContain("Read");
        });

        it("leave no habit to follow when all are archived", async () => {
            const fixture = await renderPageWith(archived(dailyHabit("Piano", 0, 1)));

            expect(text(fixture)).toContain("Aucune habitude suivie pour l'instant.");
            expect(text(fixture)).toContain("Créer une habitude");
        });

        it("disappear at once when one is archived", async () => {
            const piano = dailyHabit("Piano", 0, 1);
            const fixture = await renderPageWith(piano);

            TestBed.inject(HabitStore).archiveHabit(piano.id);
            await update(fixture);

            expect(text(fixture)).not.toContain("Piano");
            backend.expectOne({ method: "PUT", url: `/api/habits/${piano.id}/archive` });
        });
    });

    describe("editing", () => {
        it("turns each habit into a link to its form", async () => {
            const habit = dailyHabit("Drink water", 1, 3);
            const fixture = await renderPageWith(habit);

            const edit = fixture.nativeElement.querySelector(".legend button.edit");
            expect(edit.textContent.trim()).toBe("Modifier les habitudes");
            click(fixture, "button.edit");

            expect(fixture.nativeElement.querySelector("li a").getAttribute("href")).toBe(
                `/habits/${habit.id}`,
            );
            expect(edit.textContent.trim()).toBe("Terminer");
        });
    });

    describe("other days", () => {
        // TEST_DAY is Saturday 12 December 2026.
        const YESTERDAY = "2026-12-11";

        /** The day, as screen readers hear it when it changes. */
        function shownDay(fixture: ComponentFixture<TodayPage>): string {
            return fixture.nativeElement.querySelector("[aria-live=polite]").textContent;
        }

        /** Taps an arrow; the server answers with the habits on that day, as the phone would move them. */
        async function go(
            fixture: ComponentFixture<TodayPage>,
            arrow: "Jour précédent" | "Jour suivant",
            day: string,
            habits: HabitProgress[],
        ): Promise<void> {
            click(fixture, `button[aria-label="${arrow}"]`);
            await answer(fixture, moveToDay(dayOverview(TEST_DAY, habits), day));
        }

        it("shows today between the arrows", async () => {
            const fixture = await renderPageWith(dailyHabit("Drink water", 1, 3));

            expect(fixture.nativeElement.querySelector(".day-switch h1").textContent).toBe(
                "Aujourd'hui",
            );
            expect(shownDay(fixture)).toBe("Aujourd'hui, samedi 12 décembre");
        });

        it("opens the day before, with its habits, and says which day it is", async () => {
            const water = dailyHabit("Drink water", 1, 3);
            const fixture = await renderPageWith(water);

            await go(fixture, "Jour précédent", YESTERDAY, [water]);

            expect(fixture.nativeElement.querySelector(".day-switch h1").textContent).toBe(
                "vendredi 11 déc.",
            );
            expect(shownDay(fixture)).toBe("Hier, vendredi 11 décembre");
            expect(fixture.nativeElement.querySelector(".count").textContent).toBe("0/3");
        });

        it("checks a habit in on the day shown", async () => {
            const water = dailyHabit("Drink water", 1, 3);
            const fixture = await renderPageWith(water);
            await go(fixture, "Jour précédent", YESTERDAY, [water]);

            click(fixture, "button.main");
            await update(fixture);

            expect(fixture.nativeElement.querySelector(".count").textContent).toBe("1/3");
            const request = backend.expectOne({ method: "PUT" });
            expect(request.request.body).toEqual({ habitId: water.id, date: YESTERDAY });
        });

        it("opens the next days, to check in in advance, with the habits due then", async () => {
            const vitamins = dueOn(dailyHabit("Vitamins", 0, 1), "SUNDAY");
            const fixture = await renderPageWith(vitamins);
            expect(text(fixture)).toContain("Rien de prévu aujourd'hui.");

            await go(fixture, "Jour suivant", "2026-12-13", [vitamins]);
            expect(shownDay(fixture)).toBe("Demain, dimanche 13 décembre");
            expect(text(fixture)).toContain("Vitamins");

            await go(fixture, "Jour suivant", "2026-12-14", [vitamins]);
            expect(shownDay(fixture)).toBe("Après-demain, lundi 14 décembre");
            expect(text(fixture)).not.toContain("Vitamins");
        });

        it("undoes a check-in of the day shown, never one of another day of its week", async () => {
            // Sung on Thursday 10 and today, Saturday 12.
            const sing = weeklyHabit("Sing", 3, "2026-12-10", TEST_DAY);
            const fixture = await renderPageWith(sing);
            await go(fixture, "Jour précédent", YESTERDAY, [sing]);
            expect(fixture.nativeElement.querySelector("button.undo")).toBeNull();
            await go(fixture, "Jour précédent", "2026-12-10", [sing]);

            click(fixture, "button.undo");
            await settle();

            const thursday = sing.progress.checkIns.find(({ date }) => date === "2026-12-10")!;
            backend.expectOne({ method: "DELETE", url: `/api/check-ins/${thursday.id}` });
        });

        it("offers to try again when the day cannot be loaded", async () => {
            const water = dailyHabit("Drink water", 1, 3);
            const fixture = await renderPageWith(water);
            click(fixture, 'button[aria-label="Jour précédent"]');
            backend.expectOne(`/api/days/${YESTERDAY}`).error(new ProgressEvent("error"));
            await update(fixture);
            expect(text(fixture)).toContain("Le serveur est injoignable.");

            click(fixture, "[role=alert] button");
            backend.expectOne(`/api/days/${TEST_DAY}`).flush(dayOverview(TEST_DAY, [water]));
            await answer(fixture, moveToDay(dayOverview(TEST_DAY, [water]), YESTERDAY));

            expect(text(fixture)).toContain("Drink water");
            expect(shownDay(fixture)).toBe("Hier, vendredi 11 décembre");
        });
    });

    describe("pauses", () => {
        /** What tells the pause of the day shown: its icon for the eyes, its reason for screen readers. */
        function pauseShown(fixture: ComponentFixture<TodayPage>): [boolean, string | undefined] {
            const title: HTMLElement = fixture.nativeElement.querySelector(".shown");
            return [
                title.querySelector("app-pause-icon[aria-hidden=true] svg") !== null,
                title.querySelector(".visually-hidden")?.textContent ?? undefined,
            ];
        }

        it("shows the pause of the day next to its name, and changes nothing else", async () => {
            const water = dailyHabit("Drink water", 1, 3);
            const fixture = await renderPage();
            await answer(
                fixture,
                dayOverview(TEST_DAY, [water], [], [pauseOver(TEST_DAY, TEST_DAY, "SICKNESS")]),
            );

            expect(pauseShown(fixture)).toEqual([true, "Maladie"]);
            expect(fixture.nativeElement.querySelector("h1").textContent).toBe("Aujourd'hui");
            expect(fixture.nativeElement.querySelector(".count").textContent).toBe("1/3");
        });

        it("follows the day shown", async () => {
            const holiday = pauseOver("2026-12-13", "2026-12-20");
            const fixture = await renderPage();
            await answer(fixture, dayOverview(TEST_DAY, [], [], [holiday]));

            expect(pauseShown(fixture)).toEqual([false, undefined]);

            click(fixture, 'button[aria-label="Jour suivant"]');
            await answer(fixture, dayOverview("2026-12-13", [], [], [holiday]));

            expect(pauseShown(fixture)).toEqual([true, "Vacances"]);
        });
    });

    describe("categories", () => {
        const health: Category = {
            id: crypto.randomUUID(),
            name: "Health",
            colour: "MINT",
            position: 0,
        };
        const leisure: Category = {
            id: crypto.randomUUID(),
            name: "Leisure",
            colour: "ROSE",
            position: 1,
        };
        const home: Category = {
            id: crypto.randomUUID(),
            name: "Home",
            colour: "SKY",
            position: 2,
        };

        const inCategory = (habit: HabitProgress, { id }: Category) => ({
            ...habit,
            categoryId: id,
        });

        async function renderPageIn(...habits: HabitProgress[]) {
            const fixture = await renderPage();
            await answer(fixture, dayOverview(TEST_DAY, habits, [health, leisure, home]));
            return fixture;
        }

        function rows(fixture: ComponentFixture<TodayPage>): HTMLElement[] {
            return [...fixture.nativeElement.querySelectorAll("app-habit-row")];
        }

        function legend(fixture: ComponentFixture<TodayPage>): string[] {
            return [...fixture.nativeElement.querySelectorAll(".legend-list li")].map(
                (item: HTMLElement) => `${item.dataset["colour"]} ${item.textContent!.trim()}`,
            );
        }

        it("groups the habits in the order of the categories, those without one last", async () => {
            const fixture = await renderPageIn(
                dailyHabit("Read", 0, 1),
                inCategory(dailyHabit("Piano", 0, 1), leisure),
                inCategory(dailyHabit("Vitamins", 0, 1), health),
            );

            expect(rows(fixture).map((row) => row.querySelector(".name")!.textContent)).toEqual([
                "Vitamins",
                "Piano",
                "Read",
            ]);
        });

        it("draws each row with the colour of its category, and says its name to screen readers", async () => {
            const fixture = await renderPageIn(
                inCategory(dailyHabit("Vitamins", 0, 1), health),
                dailyHabit("Read", 0, 1),
            );

            const [vitamins, read] = rows(fixture);
            expect(vitamins.dataset["colour"]).toBe("MINT");
            expect(vitamins.querySelector("button .visually-hidden:last-child")!.textContent).toBe(
                ", 0 sur 1 aujourd'hui, Health",
            );
            expect(read.dataset["colour"]).toBeUndefined();
            expect(read.querySelector("button .visually-hidden:last-child")!.textContent).toBe(
                ", 0 sur 1 aujourd'hui",
            );
        });

        it("names the category in the links to edit the habits", async () => {
            const fixture = await renderPageIn(inCategory(dailyHabit("Vitamins", 0, 1), health));

            click(fixture, "button.edit");

            expect(rows(fixture)[0].querySelector("a")!.getAttribute("aria-label")).toBe(
                "Modifier Vitamins, Health",
            );
        });

        it("explains the colours of the habits shown, under them", async () => {
            const fixture = await renderPageIn(
                inCategory(dailyHabit("Piano", 0, 1), leisure),
                inCategory(dailyHabit("Vitamins", 0, 1), health),
                // Not due today: its category is not shown.
                inCategory(dueOn(dailyHabit("Clean", 0, 1), "SUNDAY"), home),
            );

            expect(legend(fixture)).toEqual(["MINT Health", "ROSE Leisure"]);
            // Screen readers hear the category in each row instead.
            expect(
                fixture.nativeElement.querySelector(".legend-list").getAttribute("aria-hidden"),
            ).toBe("true");
        });
    });
});
