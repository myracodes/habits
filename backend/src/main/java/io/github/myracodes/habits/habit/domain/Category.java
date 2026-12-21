package io.github.myracodes.habits.habit.domain;

import io.github.myracodes.habits.user.domain.UserId;
import java.util.Comparator;
import java.util.Objects;

/**
 * A group of habits made by the user, e.g. "Health", with a colour, and a place among the user's
 * categories.
 *
 * <p>Like a habit, a category is an entity: it keeps its identity when it is renamed, recoloured or
 * moved, so two categories are equal when they have the same id. It always belongs to the same user.
 */
public class Category {

    public static final int MAX_NAME_LENGTH = 50;

    /** The order chosen by the user: by position, then by name when two have the same position. */
    public static final Comparator<Category> BY_POSITION = Comparator.comparingInt(Category::getPosition)
            .thenComparing(Category::getName, String.CASE_INSENSITIVE_ORDER);

    private final CategoryId id;
    private final UserId ownerId;
    private String name;
    private CategoryColour colour;
    private int position;

    public Category(CategoryId id, UserId ownerId, String name, CategoryColour colour, int position) {
        this.id = Objects.requireNonNull(id, "id must not be null");
        this.ownerId = Objects.requireNonNull(ownerId, "ownerId must not be null");
        this.name = validName(name);
        this.colour = Objects.requireNonNull(colour, "colour must not be null");
        this.position = validPosition(position);
    }

    /** Creates a new category with a freshly generated id. */
    public static Category create(UserId ownerId, String name, CategoryColour colour, int position) {
        return new Category(CategoryId.newId(), ownerId, name, colour, position);
    }

    public CategoryId getId() {
        return id;
    }

    public UserId getOwnerId() {
        return ownerId;
    }

    public boolean isOwnedBy(UserId user) {
        return ownerId.equals(user);
    }

    public String getName() {
        return name;
    }

    public CategoryColour getColour() {
        return colour;
    }

    public int getPosition() {
        return position;
    }

    public void rename(String newName) {
        this.name = validName(newName);
    }

    public void recolour(CategoryColour newColour) {
        this.colour = Objects.requireNonNull(newColour, "newColour must not be null");
    }

    public void moveTo(int newPosition) {
        this.position = validPosition(newPosition);
    }

    private static String validName(String name) {
        Objects.requireNonNull(name, "name must not be null");
        String trimmed = name.strip();
        if (trimmed.isEmpty()) {
            throw new IllegalArgumentException("name must not be blank");
        }
        if (trimmed.length() > MAX_NAME_LENGTH) {
            throw new IllegalArgumentException("name must be at most " + MAX_NAME_LENGTH + " characters");
        }
        return trimmed;
    }

    private static int validPosition(int position) {
        if (position < 0) {
            throw new IllegalArgumentException("position must not be negative");
        }
        return position;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof Category category && id.equals(category.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }

    @Override
    public String toString() {
        return "Category[id=" + id.value() + ", ownerId=" + ownerId.value() + ", name=" + name
                + ", colour=" + colour + ", position=" + position + "]";
    }

}
