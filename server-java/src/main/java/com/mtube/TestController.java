package com.mtube;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {

    @GetMapping("/api/test")
    public String test() {
        return "M-Tube Backend Connected Successfully!";
    }

    @GetMapping("/api/movies")
    public String getMovies() {
        return "M-Tube Movies API is working!";
    }
}