import { TestBed } from "@angular/core/testing";
import { experienceOf } from "../habits/experience";
import { LevelCard } from "./level-card";

describe("LevelCard", () => {
    async function renderCard(points: number): Promise<HTMLElement> {
        const fixture = TestBed.createComponent(LevelCard);
        fixture.componentRef.setInput("experience", experienceOf(points));
        await fixture.whenStable();
        return fixture.nativeElement;
    }

    it("shows the level and the points", async () => {
        const card = await renderCard(1230);

        expect(card.querySelector(".level")?.textContent).toBe("Niveau 5");
        // French groups the thousands with a narrow no-break space.
        expect(card.querySelector(".points")?.textContent).toBe("1 230 XP");
    });

    it("shows how far the next level is", async () => {
        const card = await renderCard(1230);
        const bar = card.querySelector("progress")!;

        expect(card.querySelector(".next")?.textContent).toBe("270 XP avant le niveau 6");
        // Level 5 starts at 1,000 points and level 6 at 1,500.
        expect(bar.value).toBe(230);
        expect(bar.max).toBe(500);
        expect(bar.getAttribute("aria-label")).toBe("Progression vers le niveau 6");
    });
});
