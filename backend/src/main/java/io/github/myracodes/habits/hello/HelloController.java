package io.github.myracodes.habits.hello;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * First endpoint, to check that the server answers.
 * Temporary: it will be removed once the real habits API exists.
 */
@RestController
@RequestMapping("/api")
public class HelloController {

    // GET /api/hello?name=Alice  ->  {"message": "Bonjour Alice !"}
    @GetMapping("/hello")
    public Greeting hello(@RequestParam(defaultValue = "toi") String name) {
        return new Greeting("Bonjour " + name + " !");
    }

}
