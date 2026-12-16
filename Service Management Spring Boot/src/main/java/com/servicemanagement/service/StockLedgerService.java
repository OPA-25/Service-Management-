package com.servicemanagement.service;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.NumberSeriesService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
public class StockLedgerService {

    private final JdbcTemplate jdbc;
    private final NumberSeriesService numberSeriesService;

    public StockLedgerService(JdbcTemplate jdbc, NumberSeriesService numberSeriesService) {
        this.jdbc = jdbc;
        this.numberSeriesService = numberSeriesService;
    }

    public BigDecimal currentNewQty(Long itemId) {
        BigDecimal q = jdbc.queryForObject(
                "SELECT COALESCE(SUM(CASE WHEN stock_action='add' THEN quantity ELSE -quantity END), 0) " +
                        "FROM stock_transactions WHERE item_id = ? AND COALESCE(stock_type, 'new') = 'new'",
                BigDecimal.class, itemId
        );
        return q != null ? q : BigDecimal.ZERO;
    }

    public BigDecimal currentUsedQty(Long itemId) {
        BigDecimal q = jdbc.queryForObject(
                "SELECT COALESCE(SUM(CASE WHEN stock_action='add' THEN quantity ELSE -quantity END), 0) " +
                        "FROM stock_transactions WHERE item_id = ? AND stock_type = 'used'",
                BigDecimal.class, itemId
        );
        return q != null ? q : BigDecimal.ZERO;
    }

    public Map<Long, BigDecimal> currentNewQtyMap() {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT item_id, COALESCE(SUM(CASE WHEN stock_action='add' THEN quantity ELSE -quantity END), 0) AS qty " +
                        "FROM stock_transactions WHERE COALESCE(stock_type, 'new') = 'new' GROUP BY item_id"
        );
        Map<Long, BigDecimal> map = new HashMap<>();
        for (Map<String, Object> r : rows) {
            map.put(((Number) r.get("item_id")).longValue(), new BigDecimal(String.valueOf(r.get("qty"))));
        }
        return map;
    }

    public Map<Long, BigDecimal> currentUsedQtyMap() {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT item_id, COALESCE(SUM(CASE WHEN stock_action='add' THEN quantity ELSE -quantity END), 0) AS qty " +
                        "FROM stock_transactions WHERE stock_type = 'used' GROUP BY item_id"
        );
        Map<Long, BigDecimal> map = new HashMap<>();
        for (Map<String, Object> r : rows) {
            map.put(((Number) r.get("item_id")).longValue(), new BigDecimal(String.valueOf(r.get("qty"))));
        }
        return map;
    }

    @Transactional
    public Long recordTransaction(String sourceType, Long sourceId, String sourceNo, String entryType,
                                  LocalDate txnDate, Long itemId, String stockAction, BigDecimal quantity,
                                  String stockType, Long scrapMasterId, String remark, Long userId,
                                  int lineNo, int totalLines) {
        if (quantity == null || quantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Quantity must be greater than zero.");
        }
        Map<String, Object> item = jdbc.queryForList("SELECT * FROM item_masters WHERE id = ?", itemId)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Item not found: #" + itemId));

        String resolvedType = (stockType == null || stockType.isBlank()) ? "new" : stockType;
        BigDecimal currentBal = "used".equalsIgnoreCase(resolvedType) ? currentUsedQty(itemId) : currentNewQty(itemId);
        if ("deduct".equalsIgnoreCase(stockAction) && currentBal.compareTo(quantity) < 0) {
            throw ApiException.badRequest("Insufficient " + resolvedType + " stock for '" + item.get("item_name")
                    + "'. Available: " + currentBal + ", Requested: " + quantity);
        }

        BigDecimal newBal = "add".equalsIgnoreCase(stockAction) ? currentBal.add(quantity) : currentBal.subtract(quantity);
        LocalDate d = txnDate != null ? txnDate : LocalDate.now();
        String txnNo = numberSeriesService.nextTransactionNo(d);

        jdbc.update(
                "INSERT INTO stock_transactions (transaction_no, source_type, source_id, source_no, entry_type, transaction_date, item_id, item_type, category, item_name, brand, uom, stock_action, quantity, balance_quantity, remark, created_by, updated_by, line_no, total_lines, stock_type, scrap_master_id, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                txnNo, sourceType, sourceId, sourceNo, entryType, d.toString(),
                itemId, Objects.toString(item.get("item_type"), "Spare Part"),
                Objects.toString(item.get("category"), "General"),
                Objects.toString(item.get("item_name"), ""),
                item.get("brand"), item.get("uom"), stockAction,
                quantity.setScale(2, RoundingMode.HALF_UP), newBal.setScale(2, RoundingMode.HALF_UP),
                remark, userId, userId, lineNo, totalLines, resolvedType, scrapMasterId
        );
        return jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
    }
}
