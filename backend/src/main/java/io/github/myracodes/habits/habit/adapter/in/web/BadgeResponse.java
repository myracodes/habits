package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Badge;

/** A badge of a habit: {"kind": "STREAK", "goal": 7} for 7 periods in a row, or "CHECK_INS" for check-ins. */
public record BadgeResponse(Badge.Kind kind, int goal) {

    static BadgeResponse from(Badge badge) {
        return new BadgeResponse(badge.kind(), badge.goal());
    }

}
