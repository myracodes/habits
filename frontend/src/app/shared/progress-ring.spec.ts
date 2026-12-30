import { TestBed } from "@angular/core/testing";
import { ProgressRing } from "./progress-ring";

describe("ProgressRing", () => {
    async function renderRing(
        done: number,
        target: number,
        checked?: boolean,
    ): Promise<HTMLElement> {
        const fixture = TestBed.createComponent(ProgressRing);
        fixture.componentRef.setInput("done", done);
        fixture.componentRef.setInput("target", target);
        if (checked !== undefined) {
            fixture.componentRef.setInput("checked", checked);
        }
        await fixture.whenStable();
        return fixture.nativeElement;
    }

    function filledPart(ring: HTMLElement): string | null | undefined {
        return ring.querySelector(".fill")?.getAttribute("stroke-dasharray");
    }

    it("fills the ring in proportion to the progress", async () => {
        expect(filledPart(await renderRing(1, 4))).toBe("25 100");
    });

    it("stops filling at the target", async () => {
        expect(filledPart(await renderRing(4, 3))).toBe("100 100");
    });

    it("shows no fill before the first check-in", async () => {
        expect((await renderRing(0, 3)).querySelector(".fill")).toBeNull();
    });

    it("shows a check mark once the target is reached", async () => {
        expect((await renderRing(2, 3)).querySelector(".check")).toBeNull();
        expect((await renderRing(3, 3)).querySelector(".check")).not.toBeNull();
    });

    it("draws its check when the page says, whatever its colour", async () => {
        const violetWithCheck = await renderRing(1, 3, true);
        expect(violetWithCheck.querySelector(".check")).not.toBeNull();
        expect(violetWithCheck.querySelector(".ring")!.classList).not.toContain("completed");

        const greenWithoutCheck = await renderRing(3, 3, false);
        expect(greenWithoutCheck.querySelector(".check")).toBeNull();
        expect(greenWithoutCheck.querySelector(".ring")!.classList).toContain("completed");
    });

    it("is hidden from screen readers", async () => {
        expect((await renderRing(1, 3)).getAttribute("aria-hidden")).toBe("true");
    });
});
