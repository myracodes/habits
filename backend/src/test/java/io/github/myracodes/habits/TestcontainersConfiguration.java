package io.github.myracodes.habits;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * Starts a throwaway PostgreSQL in Docker for the tests, and connects the application to it.
 * {@code @ServiceConnection} replaces the database settings of application.properties.
 */
@TestConfiguration(proxyBeanMethods = false)
class TestcontainersConfiguration {

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        // Same version as compose.yaml and production.
        return new PostgreSQLContainer(DockerImageName.parse("postgres:17-alpine"));
    }

}
