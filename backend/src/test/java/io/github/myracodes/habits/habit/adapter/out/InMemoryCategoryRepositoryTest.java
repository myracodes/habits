package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryCategoryRepository;
import io.github.myracodes.habits.habit.application.port.CategoryRepository;

class InMemoryCategoryRepositoryTest extends CategoryRepositoryContract {

    private final InMemoryCategoryRepository categories = new InMemoryCategoryRepository();

    @Override
    protected CategoryRepository categories() {
        return categories;
    }

}
