package com.ajnabi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class AjnabiApplication {
    public static void main(String[] args) {
        SpringApplication.run(AjnabiApplication.class, args);
    }
}
