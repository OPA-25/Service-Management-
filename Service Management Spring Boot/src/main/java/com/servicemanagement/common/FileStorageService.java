package com.servicemanagement.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path rootStorageDir;

    public FileStorageService(@Value("${app.storage.dir}") String storageDir) {
        this.rootStorageDir = Paths.get(storageDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootStorageDir.resolve("uploads"));
        } catch (IOException e) {
            throw new IllegalStateException("Could not initialize storage directory on D:", e);
        }
    }

    public String store(MultipartFile file, String subFolder) {
        if (file == null || file.isEmpty()) {
            return null;
        }
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
        String ext = "";
        int dot = original.lastIndexOf('.');
        if (dot >= 0) {
            ext = original.substring(dot).replaceAll("[^a-zA-Z0-9.]", "");
        }
        String filename = UUID.randomUUID().toString().replace("-", "") + ext;
        Path targetDir = rootStorageDir.resolve("uploads").resolve(subFolder).normalize();
        try {
            Files.createDirectories(targetDir);
            Path target = targetDir.resolve(filename);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return "uploads/" + subFolder + "/" + filename;
        } catch (IOException e) {
            throw ApiException.badRequest("Failed to store uploaded file: " + e.getMessage());
        }
    }

    public void deleteIfExists(String relativePath) {
        if (relativePath == null || relativePath.isBlank()) return;
        try {
            Path p = rootStorageDir.resolve(relativePath).normalize();
            if (p.startsWith(rootStorageDir)) {
                Files.deleteIfExists(p);
            }
        } catch (IOException ignored) {
        }
    }

    public Path getRootStorageDir() {
        return rootStorageDir;
    }
}
