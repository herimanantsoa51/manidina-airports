package com.airport.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.SQLException;

public class DatabaseConfig {
    private static final Logger log = LoggerFactory.getLogger(DatabaseConfig.class);
    private static final HikariDataSource dataSource;
    
    static {
        try {
            HikariConfig config = new HikariConfig();
            String databaseUrl = System.getenv("DATABASE_URL");
            if (databaseUrl != null && !databaseUrl.isBlank()) {
                URI uri = URI.create(databaseUrl);
                String jdbcUrl = "jdbc:postgresql://" + uri.getHost() + ":" +
                    (uri.getPort() == -1 ? 5432 : uri.getPort()) + uri.getPath();
                if (uri.getQuery() != null && !uri.getQuery().isBlank()) {
                    jdbcUrl += "?" + uri.getQuery();
                }
                config.setJdbcUrl(jdbcUrl);
                if (uri.getUserInfo() != null) {
                    String[] credentials = uri.getUserInfo().split(":", 2);
                    config.setUsername(URLDecoder.decode(credentials[0], StandardCharsets.UTF_8));
                    if (credentials.length > 1) {
                        config.setPassword(URLDecoder.decode(credentials[1], StandardCharsets.UTF_8));
                    }
                }
            } else {
                config.setJdbcUrl(System.getenv().getOrDefault(
                    "DB_JDBC_URL", "jdbc:postgresql://localhost:5432/world_aviation_db"));
                config.setUsername(System.getenv().getOrDefault("DB_USER", "world_aviation_user"));
                config.setPassword(System.getenv().getOrDefault("DB_PASSWORD", ""));
            }
            config.setMaximumPoolSize(20);
            config.setMinimumIdle(5);
            config.setConnectionTimeout(30000);
            config.setIdleTimeout(300000);
            config.setMaxLifetime(1200000);
            
            // Optimisations PostgreSQL
            config.addDataSourceProperty("cachePrepStmts", "true");
            config.addDataSourceProperty("prepStmtCacheSize", "250");
            config.addDataSourceProperty("prepStmtCacheSqlLimit", "2048");
            
            dataSource = new HikariDataSource(config);
            log.info("✅ Database connection pool initialized successfully");
            
        } catch (Exception e) {
            log.error("❌ Failed to initialize database connection pool", e);
            throw new RuntimeException("Database initialization failed", e);
        }
    }
    
    public static Connection getConnection() throws SQLException {
        return dataSource.getConnection();
    }
    
    public static void closeDataSource() {
        if (dataSource != null && !dataSource.isClosed()) {
            dataSource.close();
            log.info(" Database connection pool closed");
        }
    }
}