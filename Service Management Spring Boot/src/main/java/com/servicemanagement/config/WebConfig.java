package com.servicemanagement.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.storage.dir}")
    private String storageDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        Path root = Paths.get(storageDir).toAbsolutePath().normalize();
        String uploadsUri = root.resolve("uploads").toUri().toString();
        String rootUri = root.toUri().toString();
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(uploadsUri);
        registry.addResourceHandler("/storage/**")
                .addResourceLocations(rootUri);
    }
}
