package io.github.myracodes.habits.hello;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

// Starts only the web layer with HelloController, without a real server.
@WebMvcTest(HelloController.class)
class HelloControllerTest {

    @Autowired
    private MockMvcTester mvc;

    @Test
    void greetsTheGivenName() {
        assertThat(mvc.get().uri("/api/hello").param("name", "Alice"))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.message")
                .isEqualTo("Bonjour Alice !");
    }

    @Test
    void usesADefaultNameWhenNoneIsGiven() {
        assertThat(mvc.get().uri("/api/hello"))
                .hasStatusOk()
                .bodyJson()
                .extractingPath("$.message")
                .isEqualTo("Bonjour toi !");
    }

}
