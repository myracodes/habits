package io.github.myracodes.habits.habit.adapter.out.persistence;

import io.github.myracodes.habits.habit.application.port.CategoryRepository;
import io.github.myracodes.habits.habit.domain.Category;
import io.github.myracodes.habits.habit.domain.CategoryColour;
import io.github.myracodes.habits.habit.domain.CategoryId;
import io.github.myracodes.habits.user.domain.UserId;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Adapter for the {@link CategoryRepository} port that stores categories in PostgreSQL, with plain SQL. */
public class PostgresCategoryRepository implements CategoryRepository {

    private static final String COLUMNS = "id, owner_id, name, colour, position";

    private final JdbcClient jdbc;

    public PostgresCategoryRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<Category> findById(CategoryId id) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM category WHERE id = :id")
                .param("id", id.value())
                .query(PostgresCategoryRepository::toCategory)
                .optional();
    }

    @Override
    public List<Category> findAllOwnedBy(UserId owner) {
        return jdbc.sql("SELECT " + COLUMNS + " FROM category WHERE owner_id = :ownerId")
                .param("ownerId", owner.value())
                .query(PostgresCategoryRepository::toCategory)
                .list();
    }

    /** An upsert, as for habits: never two categories for two identical requests, never another owner's. */
    @Override
    public void save(Category category) {
        jdbc.sql("""
                INSERT INTO category (id, owner_id, name, colour, position)
                VALUES (:id, :ownerId, :name, :colour, :position)
                ON CONFLICT (id) DO UPDATE
                SET name = EXCLUDED.name,
                    colour = EXCLUDED.colour,
                    position = EXCLUDED.position
                WHERE category.owner_id = EXCLUDED.owner_id
                """)
                .param("id", category.getId().value())
                .param("ownerId", category.getOwnerId().value())
                .param("name", category.getName())
                .param("colour", category.getColour().name())
                .param("position", category.getPosition())
                .update();
    }

    @Override
    public void deleteById(CategoryId id) {
        jdbc.sql("DELETE FROM category WHERE id = :id")
                .param("id", id.value())
                .update();
    }

    private static Category toCategory(ResultSet row, int rowNumber) throws SQLException {
        return new Category(
                new CategoryId(row.getObject("id", UUID.class)),
                new UserId(row.getObject("owner_id", UUID.class)),
                row.getString("name"),
                CategoryColour.valueOf(row.getString("colour")),
                row.getInt("position"));
    }

}
