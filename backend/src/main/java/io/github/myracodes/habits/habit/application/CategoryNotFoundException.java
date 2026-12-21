package io.github.myracodes.habits.habit.application;

import io.github.myracodes.habits.habit.domain.CategoryId;

public class CategoryNotFoundException extends RuntimeException {

    public CategoryNotFoundException(CategoryId id) {
        super("Category " + id.value() + " not found");
    }

}
