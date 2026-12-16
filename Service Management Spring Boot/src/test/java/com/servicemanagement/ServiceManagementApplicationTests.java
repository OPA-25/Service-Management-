package com.servicemanagement;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class ServiceManagementApplicationTests {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void contextLoadsAndDatabaseConnected() {
        Integer tables = jdbc.queryForObject(
                "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()",
                Integer.class
        );
        assertNotNull(tables);
        assertTrue(tables >= 95);
    }
}
