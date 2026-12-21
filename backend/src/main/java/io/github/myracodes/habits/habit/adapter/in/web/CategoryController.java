package io.github.myracodes.habits.habit.adapter.in.web;

import io.github.myracodes.habits.habit.application.DeleteCategoryUseCase;
import io.github.myracodes.habits.habit.application.SaveCategoryUseCase;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.user.domain.UserId;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * The categories of the signed-in user. The app reads them with the day overview
 * ({@code GET /api/days/{date}}), which the "Today" screen needs anyway: no list of its own.
 */
@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final SaveCategoryUseCase saveCategory;
    private final DeleteCategoryUseCase deleteCategory;

    public CategoryController(SaveCategoryUseCase saveCategory, DeleteCategoryUseCase deleteCategory) {
        this.saveCategory = saveCategory;
        this.deleteCategory = deleteCategory;
    }

    /** Creates or updates a category, with an id chosen by the phone, like a habit. */
    @PutMapping("/{categoryId}")
    public CategoryResponse save(
            @AuthenticationPrincipal UserId user,
            @PathVariable UUID categoryId,
            @Valid @RequestBody SaveCategoryRequest request) {
        Category category = saveCategory.save(
                user, new CategoryId(categoryId), request.name(), request.colour(), request.position());
        return CategoryResponse.from(category);
    }

    @DeleteMapping("/{categoryId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal UserId user, @PathVariable UUID categoryId) {
        deleteCategory.delete(user, new CategoryId(categoryId));
    }

}
