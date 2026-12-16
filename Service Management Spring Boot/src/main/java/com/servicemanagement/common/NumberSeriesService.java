package com.servicemanagement.common;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
public class NumberSeriesService {

    private final JdbcTemplate jdbc;

    public NumberSeriesService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public static String financialYearCode(LocalDate date) {
        LocalDate d = date != null ? date : LocalDate.now();
        int startYear = d.getMonthValue() >= 4 ? d.getYear() : d.getYear() - 1;
        return String.format("%02d%02d", startYear % 100, (startYear + 1) % 100);
    }

    public String nextNumber(String table, String column, String prefixCode, LocalDate date, int pad) {
        String prefix = prefixCode + "-" + financialYearCode(date) + "-";
        int offset = prefix.length() + 1;
        String sql = "SELECT COALESCE(MAX(CAST(SUBSTRING(`" + column + "`, " + offset + ") AS UNSIGNED)), 0) " +
                "FROM `" + table + "` WHERE `" + column + "` LIKE ?";
        Long maxSeq = jdbc.queryForObject(sql, Long.class, prefix + "%");
        long next = (maxSeq != null ? maxSeq : 0L) + 1L;
        return prefix + String.format("%0" + pad + "d", next);
    }

    public String nextTransactionNo(LocalDate date) {
        return nextNumber("stock_transactions", "transaction_no", "TXN", date, 6);
    }

    public String nextSimpleCode(String table, String column, String prefix, int pad) {
        int offset = prefix.length() + 1;
        String sql = "SELECT COALESCE(MAX(CAST(SUBSTRING(`" + column + "`, " + offset + ") AS UNSIGNED)), 0) " +
                "FROM `" + table + "` WHERE `" + column + "` LIKE ?";
        Long maxSeq = jdbc.queryForObject(sql, Long.class, prefix + "%");
        long next = (maxSeq != null ? maxSeq : 0L) + 1L;
        return prefix + String.format("%0" + pad + "d", next);
    }
}
