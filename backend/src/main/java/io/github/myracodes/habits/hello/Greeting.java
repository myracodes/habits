package io.github.myracodes.habits.hello;

/**
 * The response sent by {@link HelloController}.
 * Spring turns it into JSON: {"message": "..."}.
 */
public record Greeting(String message) {
}
