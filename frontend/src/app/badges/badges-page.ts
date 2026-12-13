import { Component, computed, inject, OnInit } from "@angular/core";
import { RouterLink } from "@angular/router";
import { badgeCount, nextBadges } from "../habits/badges";
import { Badge, HabitProgress } from "../habits/habit";
import { badgeLabel } from "../habits/habit-labels";
import { HabitStore } from "../habits/habit-store";

/** A badge as the page shows it: earned, or the next one to earn with how far the habit is. */
interface BadgeTile {
    readonly kind: Badge["kind"];
    readonly icon: string;
    readonly label: string;
    /** "Earned", or how far the habit is: "12 of 30". */
    readonly status: string;
    readonly earned: boolean;
}

const KINDS: readonly Badge["kind"][] = ["STREAK", "CHECK_INS"];
const ICONS: Record<Badge["kind"], string> = { STREAK: "🔥", CHECK_INS: "⭐" };

/** The badges of each habit: the ones earned, then the next one of each kind. */
@Component({
    selector: "app-badges-page",
    imports: [RouterLink],
    templateUrl: "./badges-page.html",
    styleUrl: "./badges-page.scss",
})
export class BadgesPage implements OnInit {
    protected readonly store = inject(HabitStore);

    protected readonly habits = computed(() =>
        this.store.overview()?.habits.map((habit) => ({
            id: habit.id,
            name: habit.name,
            tiles: tilesOf(habit),
        })),
    );
    protected readonly earnedCount = computed(() =>
        badgeCount(this.store.overview()?.habits ?? []),
    );

    ngOnInit(): void {
        // Opened from its address (e.g. a bookmark): the habits may not be known on the phone yet.
        if (this.store.overview() === undefined) {
            void this.store.refresh();
        }
    }
}

/** For each kind of badge, the ones earned, then the next one. */
function tilesOf(habit: HabitProgress): BadgeTile[] {
    const { cadence } = habit.frequency;
    const next = nextBadges(habit);
    const tile = (badge: Badge, status: string, earned: boolean): BadgeTile => ({
        kind: badge.kind,
        icon: ICONS[badge.kind],
        label: badgeLabel(badge, cadence),
        status,
        earned,
    });
    return KINDS.flatMap((kind) => [
        ...habit.badges
            .filter((badge) => badge.kind === kind)
            .map((badge) => tile(badge, "Earned", true)),
        ...next
            .filter(({ badge }) => badge.kind === kind)
            .map(({ badge, reached }) => tile(badge, `${reached} of ${badge.goal}`, false)),
    ]);
}
