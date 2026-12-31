package io.github.myracodes.habits.habit.adapter.out;

import io.github.myracodes.habits.habit.adapter.out.memory.InMemoryPauseRepository;
import io.github.myracodes.habits.habit.application.port.PauseRepository;

class InMemoryPauseRepositoryTest extends PauseRepositoryContract {

    private final InMemoryPauseRepository pauses = new InMemoryPauseRepository();

    @Override
    protected PauseRepository pauses() {
        return pauses;
    }

}
