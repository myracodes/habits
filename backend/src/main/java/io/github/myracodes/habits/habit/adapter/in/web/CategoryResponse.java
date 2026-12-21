package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import java.util.UUID;

public record CategoryResponse(UUID id, String name, CategoryColour colour, int position) {

    static CategoryResponse from(Category category) {
        return new CategoryResponse(
                category.getId().value(), category.getName(), category.getColour(), category.getPosition());
    }

}
