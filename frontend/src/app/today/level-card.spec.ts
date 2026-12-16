import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { experienceOf } from "../habits/experience";
import { LevelCard } from "./level-card";

describe("LevelCard", () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
    });

    async function renderCard(points: number, badges = 0): Promise<HTMLElement> {
        const fixture = TestBed.createComponent(LevelCard);
        fixture.componentRef.setInput("experience", experienceOf(points));
        fixture.componentRef.setInput("badges", badges);
        await fixture.whenStable();
        return fixture.nativeElement;
    }

    it("shows the level and the points", async () => {
        const card = await renderCard(1230);

        expect(card.querySelector(".summary")?.textContent).toContain("Niveau 5");
        expect(card.querySelector(".summary")?.textContent).toContain("1\u202f230 XP");
    });

    it("shows how far the next level is, in words for screen readers", async () => {
        const card = await renderCard(1230);
        const bar = card.querySelector("progress")!;

        expect(card.querySelector(".next.visually-hidden")?.textContent).toBe(
            "270 XP avant le niveau 6",
        );
        // Level 5 starts at 1,000 points and level 6 at 1,500.
        expect(bar.value).toBe(230);
        expect(bar.max).toBe(500);
        expect(bar.getAttribute("aria-label")).toBe("Progression vers le niveau 6");
    });

    it("links to the badges, with their number", async () => {
        const link = (await renderCard(1230, 12)).querySelector("a")!;

        expect(link.getAttribute("href")).toBe("/badges");
        expect(link.querySelector(".badges")?.textContent).toBe("🏅 12 ›");
        // The medal and the arrow are for the eyes: screen readers hear words.
        expect(link.querySelector(".badges")?.getAttribute("aria-hidden")).toBe("true");
        expect(link.textContent).toContain("12 badges");
        expect((await renderCard(0, 1)).querySelector("a")?.textContent).toContain("1 badge");
    });
});
