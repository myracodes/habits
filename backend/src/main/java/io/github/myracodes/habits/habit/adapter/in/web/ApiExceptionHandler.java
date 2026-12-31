package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.CategoryNotFoundException;
import io.github.myracodes.habits.habit.application.CheckInConflictException;
import io.github.myracodes.habits.habit.application.HabitArchivedException;
import io.github.myracodes.habits.habit.application.HabitNotFoundException;
import io.github.myracodes.habits.habit.application.PauseNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Turns the errors of the use cases and of the domain into HTTP responses,
 * in the standard "problem details" JSON format (RFC 9457).
 */
@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(HabitNotFoundException.class)
    public ProblemDetail habitNotFound(HabitNotFoundException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler(CategoryNotFoundException.class)
    public ProblemDetail categoryNotFound(CategoryNotFoundException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler(PauseNotFoundException.class)
    public ProblemDetail pauseNotFound(PauseNotFoundException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler(CheckInConflictException.class)
    public ProblemDetail checkInConflict(CheckInConflictException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler(HabitArchivedException.class)
    public ProblemDetail habitArchived(HabitArchivedException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
    }

    // The domain rejects invalid values (blank name, frequency below once...) with this exception.
    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail invalidValue(IllegalArgumentException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, exception.getMessage());
    }

}
