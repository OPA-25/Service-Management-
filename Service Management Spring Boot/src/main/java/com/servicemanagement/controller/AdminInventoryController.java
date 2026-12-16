package com.servicemanagement.controller;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.ExportService;
import com.servicemanagement.common.NumberSeriesService;
import com.servicemanagement.security.AdminUserDetails;
import com.servicemanagement.security.PermissionService;
import com.servicemanagement.service.StockLedgerService;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminInventoryController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final StockLedgerService stockLedgerService;
    private final NumberSeriesService numberSeriesService;
    private final ExportService exportService;

    public AdminInventoryController(JdbcTemplate jdbc, PermissionService permissionService, StockLedgerService stockLedgerService, NumberSeriesService numberSeriesService, ExportService exportService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.stockLedgerService = stockLedgerService;
        this.numberSeriesService = numberSeriesService;
        this.exportService = exportService;
    }

    // ===================== CURRENT STOCK & STOCK MANAGE =====================

    @GetMapping("/current-stocks")
    public Map<String, Object> listCurrentStocks(@RequestParam(required = false) String item_type,
                                                @RequestParam(required = false) String category,
                                                @RequestParam(required = false) String stock_status,
                                                @RequestParam(required = false) String search) {
        permissionService.require("CurrentStock-index");
        StringBuilder sql = new StringBuilder(
                "SELECT im.*, " +
                        "COALESCE((SELECT SUM(CASE WHEN st.stock_action='add' THEN st.quantity ELSE -st.quantity END) FROM stock_transactions st WHERE st.item_id = im.id AND COALESCE(st.stock_type,'new')='new'), 0) AS current_stock, " +
                        "COALESCE((SELECT SUM(CASE WHEN st.stock_action='add' THEN st.quantity ELSE -st.quantity END) FROM stock_transactions st WHERE st.item_id = im.id AND st.stock_type='used'), 0) AS used_stock " +
                        "FROM item_masters im WHERE im.status='active'"
        );
        List<Object> params = new ArrayList<>();
        if (item_type != null && !item_type.isBlank() && !"ALL".equalsIgnoreCase(item_type)) {
            sql.append(" AND im.item_type = ?");
            params.add(item_type);
        }
        if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
            sql.append(" AND im.category = ?");
            params.add(category);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (im.item_name LIKE ? OR im.oem_part_no LIKE ? OR im.category LIKE ? OR im.brand LIKE ? OR im.item_id LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l, l));
        }
        sql.append(" ORDER BY im.item_name ASC");
        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());
        if (stock_status != null && !stock_status.isBlank() && !"ALL".equalsIgnoreCase(stock_status)) {
            rows = rows.stream().filter(r -> {
                double cs = dec(r.get("current_stock"), BigDecimal.ZERO).doubleValue();
                double rl = dec(r.get("reorder_level"), BigDecimal.ZERO).doubleValue();
                return switch (stock_status.toLowerCase()) {
                    case "out_of_stock", "out" -> cs <= 0;
                    case "low_stock", "low" -> cs > 0 && cs <= rl;
                    case "in_stock", "healthy" -> cs > rl;
                    default -> true;
                };
            }).toList();
        }
        return Map.of("data", rows);
    }

    @GetMapping("/current-stocks/{itemId}")
    public Map<String, Object> getItemStockLedger(@PathVariable Long itemId,
                                                  @RequestParam(required = false) String entry_type,
                                                  @RequestParam(required = false) String stock_action,
                                                  @RequestParam(required = false) String from_date,
                                                  @RequestParam(required = false) String to_date) {
        permissionService.require("CurrentStock-index");
        Map<String, Object> item = jdbc.queryForList("SELECT * FROM item_masters WHERE id = ?", itemId)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Item not found."));
        BigDecimal currNew = stockLedgerService.currentNewQty(itemId);
        BigDecimal currUsed = stockLedgerService.currentUsedQty(itemId);
        item.put("current_stock", currNew);
        item.put("used_stock", currUsed);

        Map<String, Object> summaryRow = jdbc.queryForMap(
                "SELECT " +
                        "COALESCE(SUM(CASE WHEN stock_action='add' AND COALESCE(stock_type,'new')='new' THEN quantity ELSE 0 END), 0) AS added_quantity, " +
                        "COALESCE(SUM(CASE WHEN stock_action='deduct' AND COALESCE(stock_type,'new')='new' THEN quantity ELSE 0 END), 0) AS deducted_quantity, " +
                        "SUM(CASE WHEN stock_type='used' THEN 1 ELSE 0 END) AS used_txn_count, " +
                        "COUNT(*) AS transaction_count, MAX(transaction_date) AS last_transaction_date " +
                        "FROM stock_transactions WHERE item_id = ?", itemId);
        item.putAll(summaryRow);

        StringBuilder sql = new StringBuilder(
                "SELECT st.*, u.name AS created_by_name FROM stock_transactions st LEFT JOIN users u ON u.id = st.created_by WHERE st.item_id = ?");
        List<Object> params = new ArrayList<>();
        params.add(itemId);
        if (entry_type != null && !entry_type.isBlank() && !"ALL".equalsIgnoreCase(entry_type)) {
            sql.append(" AND st.entry_type = ?");
            params.add(entry_type);
        }
        if (stock_action != null && !stock_action.isBlank() && !"ALL".equalsIgnoreCase(stock_action)) {
            sql.append(" AND st.stock_action = ?");
            params.add(stock_action);
        }
        if (from_date != null && !from_date.isBlank()) {
            sql.append(" AND st.transaction_date >= ?");
            params.add(from_date);
        }
        if (to_date != null && !to_date.isBlank()) {
            sql.append(" AND st.transaction_date <= ?");
            params.add(to_date);
        }
        sql.append(" ORDER BY st.id DESC LIMIT 300");
        item.put("transactions", jdbc.queryForList(sql.toString(), params.toArray()));
        return item;
    }

    @PostMapping("/current-stocks/manage")
    @Transactional
    public Map<String, Object> storeStockEntry(@RequestBody Map<String, Object> body) {
        String entryType = str(body.getOrDefault("source_type", "opening"));
        if ("opening".equalsIgnoreCase(entryType)) permissionService.require("OpeningStock-create");
        else permissionService.require("StockAdjustment-create");

        LocalDate date = LocalDate.parse(str(body.getOrDefault("stock_entry_date", LocalDate.now().toString())));
        String remark = str(body.get("overall_remark"));
        AdminUserDetails user = permissionService.currentUser();
        Long uid = user != null ? user.getId() : null;

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> lines = body.get("items") instanceof List<?> l ? (List<Map<String, Object>>) l : List.of();
        if (lines.isEmpty()) throw ApiException.unprocessable("items", "At least one stock line is required.");

        if ("opening".equalsIgnoreCase(entryType)) {
            String opNo = numberSeriesService.nextNumber("opening_stocks", "opening_stock_no", "OP", date, 4);
            BigDecimal totalQty = lines.stream().map(x -> dec(x.get("quantity"), BigDecimal.ZERO)).reduce(BigDecimal.ZERO, BigDecimal::add);
            KeyHolder kh = new GeneratedKeyHolder();
            jdbc.update(con -> {
                PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO opening_stocks (opening_stock_no, entry_type, stock_entry_date, overall_remark, total_items, total_quantity, created_by, updated_by, created_at, updated_at) VALUES (?, 'Opening Stock', ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                        Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, opNo);
                ps.setString(2, date.toString());
                ps.setString(3, remark);
                ps.setInt(4, lines.size());
                ps.setBigDecimal(5, totalQty);
                ps.setObject(6, uid);
                ps.setObject(7, uid);
                return ps;
            }, kh);
            Long opId = kh.getKey().longValue();
            int idx = 1;
            for (Map<String, Object> line : lines) {
                stockLedgerService.recordTransaction(
                        "opening", opId, opNo, "Opening Stock", date,
                        Long.parseLong(String.valueOf(line.get("item_id"))), "add",
                        dec(line.get("quantity"), BigDecimal.ONE), "new", null,
                        str(line.get("remark")), uid, idx++, lines.size()
                );
            }
            return Map.of("message", "Opening Stock " + opNo + " saved.", "doc_no", opNo);
        } else {
            String adjNo = numberSeriesService.nextNumber("stock_adjustments", "adjustment_no", "ADJ", date, 4);
            BigDecimal added = BigDecimal.ZERO;
            BigDecimal deducted = BigDecimal.ZERO;
            for (Map<String, Object> line : lines) {
                String action = str(line.getOrDefault("stock_action", "add"));
                BigDecimal q = dec(line.get("quantity"), BigDecimal.ZERO);
                if ("deduct".equalsIgnoreCase(action)) deducted = deducted.add(q);
                else added = added.add(q);
            }
            BigDecimal fAdd = added, fDed = deducted;
            KeyHolder kh = new GeneratedKeyHolder();
            jdbc.update(con -> {
                PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO stock_adjustments (adjustment_no, entry_type, stock_entry_date, overall_remark, total_items, total_added_quantity, total_deducted_quantity, created_by, updated_by, created_at, updated_at) VALUES (?, 'Stock Adjustment', ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                        Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, adjNo);
                ps.setString(2, date.toString());
                ps.setString(3, remark);
                ps.setInt(4, lines.size());
                ps.setBigDecimal(5, fAdd);
                ps.setBigDecimal(6, fDed);
                ps.setObject(7, uid);
                ps.setObject(8, uid);
                return ps;
            }, kh);
            Long adjId = kh.getKey().longValue();
            int idx = 1;
            for (Map<String, Object> line : lines) {
                stockLedgerService.recordTransaction(
                        "adjustment", adjId, adjNo, "Stock Adjustment", date,
                        Long.parseLong(String.valueOf(line.get("item_id"))),
                        str(line.getOrDefault("stock_action", "add")),
                        dec(line.get("quantity"), BigDecimal.ONE), "new", null,
                        str(line.get("remark")), uid, idx++, lines.size()
                );
            }
            return Map.of("message", "Stock Adjustment " + adjNo + " saved.", "doc_no", adjNo);
        }
    }

    @GetMapping("/stock-transactions")
    public Map<String, Object> listStockTransactions(@RequestParam(required = false) String source_type,
                                                     @RequestParam(required = false) String stock_action,
                                                     @RequestParam(required = false) String from_date,
                                                     @RequestParam(required = false) String to_date,
                                                     @RequestParam(required = false) String search) {
        permissionService.require("StockTransaction-index");
        StringBuilder sql = new StringBuilder(
                "SELECT st.*, u.name AS created_by_name FROM stock_transactions st LEFT JOIN users u ON u.id = st.created_by WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (source_type != null && !source_type.isBlank() && !"ALL".equalsIgnoreCase(source_type)) {
            sql.append(" AND st.source_type = ?");
            params.add(source_type);
        }
        if (stock_action != null && !stock_action.isBlank() && !"ALL".equalsIgnoreCase(stock_action)) {
            sql.append(" AND st.stock_action = ?");
            params.add(stock_action);
        }
        if (from_date != null && !from_date.isBlank()) {
            sql.append(" AND st.transaction_date >= ?");
            params.add(from_date);
        }
        if (to_date != null && !to_date.isBlank()) {
            sql.append(" AND st.transaction_date <= ?");
            params.add(to_date);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (st.transaction_no LIKE ? OR st.source_no LIKE ? OR st.item_name LIKE ? OR st.category LIKE ? OR st.brand LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l, l));
        }
        sql.append(" ORDER BY st.id DESC LIMIT 500");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/opening-stocks")
    public Map<String, Object> listOpeningStocks(@RequestParam(required = false) String from_date,
                                                 @RequestParam(required = false) String to_date,
                                                 @RequestParam(required = false) String search) {
        permissionService.require("OpeningStock-index");
        StringBuilder sql = new StringBuilder(
                "SELECT os.*, u.name AS created_by_name, u2.name AS updated_by_name " +
                        "FROM opening_stocks os LEFT JOIN users u ON u.id = os.created_by LEFT JOIN users u2 ON u2.id = os.updated_by WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (from_date != null && !from_date.isBlank()) {
            sql.append(" AND os.stock_entry_date >= ?");
            params.add(from_date);
        }
        if (to_date != null && !to_date.isBlank()) {
            sql.append(" AND os.stock_entry_date <= ?");
            params.add(to_date);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (os.opening_stock_no LIKE ? OR os.overall_remark LIKE ? OR u.name LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        sql.append(" ORDER BY os.id DESC");
        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());
        Map<String, Object> summary = jdbc.queryForMap(
                "SELECT COUNT(*) AS total_entries, COALESCE(SUM(total_items), 0) AS total_items_recorded, MAX(stock_entry_date) AS latest_entry_date FROM opening_stocks");
        return Map.of("data", rows, "summary", summary);
    }

    @GetMapping("/opening-stocks/{id}/items")
    public Map<String, Object> openingStockItems(@PathVariable Long id) {
        permissionService.require("OpeningStock-index");
        return Map.of("data", jdbc.queryForList("SELECT * FROM stock_transactions WHERE source_type='opening' AND source_id=? ORDER BY id ASC", id));
    }

    @GetMapping("/stock-adjustments")
    public Map<String, Object> listStockAdjustments(@RequestParam(required = false) String from_date,
                                                    @RequestParam(required = false) String to_date,
                                                    @RequestParam(required = false) String search) {
        permissionService.require("StockAdjustment-index");
        StringBuilder sql = new StringBuilder(
                "SELECT sa.*, u.name AS created_by_name, u2.name AS updated_by_name " +
                        "FROM stock_adjustments sa LEFT JOIN users u ON u.id = sa.created_by LEFT JOIN users u2 ON u2.id = sa.updated_by WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (from_date != null && !from_date.isBlank()) {
            sql.append(" AND sa.stock_entry_date >= ?");
            params.add(from_date);
        }
        if (to_date != null && !to_date.isBlank()) {
            sql.append(" AND sa.stock_entry_date <= ?");
            params.add(to_date);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (sa.adjustment_no LIKE ? OR sa.overall_remark LIKE ? OR u.name LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        sql.append(" ORDER BY sa.id DESC");
        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());
        Map<String, Object> summary = jdbc.queryForMap(
                "SELECT COUNT(*) AS total_entries, COALESCE(SUM(total_added_quantity), 0) AS total_added, COALESCE(SUM(total_deducted_quantity), 0) AS total_deducted FROM stock_adjustments");
        return Map.of("data", rows, "summary", summary);
    }

    @GetMapping("/stock-adjustments/{id}/items")
    public Map<String, Object> stockAdjustmentItems(@PathVariable Long id) {
        permissionService.require("StockAdjustment-index");
        return Map.of("data", jdbc.queryForList("SELECT * FROM stock_transactions WHERE source_type='adjustment' AND source_id=? ORDER BY id ASC", id));
    }

    // ===================== PART REQUESTS, PART RETURNS, SCRAP =====================

    @GetMapping("/part-requests")
    public Map<String, Object> listPartRequests(@RequestParam(required = false) String status) {
        permissionService.require("PartRequest-index");
        StringBuilder sql = new StringBuilder(
                "SELECT jcp.*, jc.job_card_no, jc.truck_no, jc.level FROM job_card_parts jcp " +
                        "JOIN job_cards jc ON jc.id = jcp.job_card_id WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank()) {
            sql.append(" AND jcp.status = ?");
            params.add(status);
        }
        sql.append(" ORDER BY jcp.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/part-requests/export")
    public ResponseEntity<byte[]> exportPartRequests() {
        permissionService.require("PartRequest-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) listPartRequests(null).get("data");
        return exportService.toExcelFromMaps("part-requests.xlsx", "Part Requests",
                List.of("Job Card", "Truck", "Item Name", "OEM Part No", "Qty", "UOM", "Status", "Requested By", "Issued By"),
                List.of("job_card_no", "truck_no", "item_name", "oem_part_no", "qty", "uom", "status", "requested_by_name", "issued_by_name"), data);
    }

    @GetMapping("/part-returns")
    public Map<String, Object> listPartReturns(@RequestParam(required = false) String status,
                                               @RequestParam(required = false) String return_type,
                                               @RequestParam(required = false) String source_type,
                                               @RequestParam(required = false) String from_date,
                                               @RequestParam(required = false) String to_date,
                                               @RequestParam(required = false) String search) {
        permissionService.require("PartReturn-index");
        StringBuilder sql = new StringBuilder(
                "SELECT pr.*, TIMESTAMPDIFF(DAY, pr.created_at, NOW()) AS age_days " +
                        "FROM part_returns pr WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            sql.append(" AND pr.status = ?");
            params.add(status);
        }
        if (return_type != null && !return_type.isBlank() && !"ALL".equalsIgnoreCase(return_type)) {
            sql.append(" AND UPPER(pr.return_type) = UPPER(?)");
            params.add(return_type);
        }
        if (source_type != null && !source_type.isBlank() && !"ALL".equalsIgnoreCase(source_type)) {
            sql.append(" AND pr.source_type = ?");
            params.add(source_type);
        }
        if (from_date != null && !from_date.isBlank()) {
            sql.append(" AND DATE(pr.returned_at) >= ?");
            params.add(from_date);
        }
        if (to_date != null && !to_date.isBlank()) {
            sql.append(" AND DATE(pr.returned_at) <= ?");
            params.add(to_date);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (pr.return_no LIKE ? OR pr.source_no LIKE ? OR pr.returned_by_name LIKE ? OR EXISTS (" +
                    "SELECT 1 FROM part_return_items pri WHERE pri.part_return_id = pr.id AND (pri.item_name LIKE ? OR pri.oem_part_no LIKE ?)))");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l, l));
        }
        sql.append(" ORDER BY pr.id DESC");
        List<Map<String, Object>> returns = jdbc.queryForList(sql.toString(), params.toArray());
        for (Map<String, Object> pr : returns) {
            List<Map<String, Object>> items = jdbc.queryForList(
                    "SELECT pri.*, im.std_purchase_rate FROM part_return_items pri LEFT JOIN item_masters im ON im.id = pri.item_id WHERE pri.part_return_id = ?",
                    pr.get("id"));
            pr.put("items", items);
            if (!items.isEmpty()) {
                Map<String, Object> first = items.get(0);
                pr.put("line_item_name", first.get("item_name"));
                pr.put("line_oem_part_no", first.get("oem_part_no"));
                pr.put("line_qty_returned", first.get("qty_returned"));
                pr.put("line_qty_accepted", first.get("qty_accepted"));
                pr.put("line_uom", first.get("uom"));
                pr.put("line_condition", first.get("condition"));
                pr.put("line_stock_type", first.get("stock_type"));
                pr.put("line_disposition", first.get("disposition"));
            }
            Object age = pr.get("age_days");
            boolean overdue = "Submitted".equalsIgnoreCase(str(pr.get("status"))) && age instanceof Number n && n.intValue() > 2;
            pr.put("is_overdue", overdue);
        }
        Map<String, Object> summary = jdbc.queryForMap(
                "SELECT COUNT(*) AS total, " +
                        "SUM(CASE WHEN status='Submitted' THEN 1 ELSE 0 END) AS submitted, " +
                        "SUM(CASE WHEN status='Received' THEN 1 ELSE 0 END) AS received, " +
                        "SUM(CASE WHEN status='Rejected' THEN 1 ELSE 0 END) AS rejected " +
                        "FROM part_returns");
        return Map.of("data", returns, "summary", summary);
    }

    @PostMapping("/part-returns")
    @Transactional
    public Map<String, Object> createPartReturn(@RequestBody Map<String, Object> body) {
        permissionService.requireAny("PartReturn-action", "PartReturn-index", "JobCard-edit", "MachineWorkOrder-edit");
        String sourceType = str(body.getOrDefault("source_type", "job_card"));
        Long sourceId = Long.parseLong(String.valueOf(body.get("source_id")));
        Long partId = Long.parseLong(String.valueOf(body.get("part_id")));
        String remark = str(body.get("remark"));

        Map<String, Object> partRow;
        String sourceNo;
        if ("machine_work_order".equalsIgnoreCase(sourceType)) {
            partRow = jdbc.queryForMap("SELECT * FROM machine_work_order_parts WHERE id = ?", partId);
            sourceNo = Objects.toString(jdbc.queryForMap("SELECT mwo_no FROM machine_work_orders WHERE id = ?", sourceId).get("mwo_no"), "");
        } else {
            partRow = jdbc.queryForMap("SELECT * FROM job_card_parts WHERE id = ?", partId);
            sourceNo = Objects.toString(jdbc.queryForMap("SELECT job_card_no FROM job_cards WHERE id = ?", sourceId).get("job_card_no"), "");
        }

        List<Map<String, Object>> returnLines = new ArrayList<>();
        BigDecimal newQty = dec(body.get("new_qty"), BigDecimal.ZERO);
        BigDecimal usedQty = dec(body.get("used_qty"), BigDecimal.ZERO);
        if (newQty.compareTo(BigDecimal.ZERO) > 0 || usedQty.compareTo(BigDecimal.ZERO) > 0) {
            if (newQty.compareTo(BigDecimal.ZERO) > 0) {
                returnLines.add(Map.of("qty", newQty, "condition", str(body.getOrDefault("new_condition", "Sealed")), "stock_type", "new"));
            }
            if (usedQty.compareTo(BigDecimal.ZERO) > 0) {
                returnLines.add(Map.of("qty", usedQty, "condition", str(body.getOrDefault("used_condition", "Opened-Usable")), "stock_type", "used"));
            }
        } else {
            BigDecimal qtyRet = dec(body.get("qty_returned"), BigDecimal.ZERO);
            if (qtyRet.compareTo(BigDecimal.ZERO) <= 0) {
                throw ApiException.unprocessable("qty_returned", "Quantity returned must be greater than zero.");
            }
            String stType = "used".equalsIgnoreCase(Objects.toString(partRow.get("part_condition"), "")) ? "used" : "new";
            returnLines.add(Map.of("qty", qtyRet, "condition", str(body.getOrDefault("condition", "Sealed")), "stock_type", stType));
        }

        AdminUserDetails user = permissionService.currentUser();
        Long uid = user != null ? user.getId() : null;
        String uname = user != null ? user.getName() : "Admin";
        String returnNo = numberSeriesService.nextNumber("part_returns", "return_no", "RET", LocalDate.now(), 4);

        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO part_returns (return_no, return_type, source_type, source_id, source_no, returned_by_type, returned_by_id, returned_by_name, returned_at, status, remark, created_at, updated_at) " +
                            "VALUES (?, 'unused_new', ?, ?, ?, 'admin', ?, ?, NOW(), 'Submitted', ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, returnNo);
            ps.setString(2, sourceType);
            ps.setLong(3, sourceId);
            ps.setString(4, sourceNo);
            ps.setObject(5, uid);
            ps.setString(6, uname);
            ps.setString(7, remark);
            return ps;
        }, kh);
        Long retId = kh.getKey().longValue();

        for (Map<String, Object> rl : returnLines) {
            jdbc.update(
                    "INSERT INTO part_return_items (part_return_id, job_card_part_id, machine_work_order_part_id, item_id, item_name, oem_part_no, uom, qty_returned, qty_accepted, `condition`, stock_type, remark, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, NOW(), NOW())",
                    retId,
                    "job_card".equalsIgnoreCase(sourceType) ? partId : null,
                    "machine_work_order".equalsIgnoreCase(sourceType) ? partId : null,
                    partRow.get("item_id"), partRow.get("item_name"), partRow.get("oem_part_no"), partRow.get("uom"),
                    rl.get("qty"), rl.get("condition"), rl.get("stock_type"), remark
            );
        }

        return Map.of("success", true, "id", retId, "return_no", returnNo, "message", "Part return submitted for store verification.");
    }

    @PostMapping("/part-returns/{id}/receive")
    @Transactional
    public Map<String, Object> receivePartReturn(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        permissionService.requireAny("PartReturn-receive", "PartReturn-action");
        Map<String, Object> pr = jdbc.queryForMap("SELECT * FROM part_returns WHERE id = ?", id);
        if (!"Submitted".equalsIgnoreCase(Objects.toString(pr.get("status"), ""))) {
            throw ApiException.badRequest("Only submitted part returns can be verified.");
        }
        AdminUserDetails user = permissionService.currentUser();
        Long uid = user != null ? user.getId() : null;
        String uname = user != null ? user.getName() : "Admin";

        List<Map<String, Object>> items = jdbc.queryForList("SELECT * FROM part_return_items WHERE part_return_id = ?", id);
        String returnType = Objects.toString(pr.get("return_type"), "UNUSED_NEW").toUpperCase();
        boolean isOldReplaced = "OLD_REPLACED".equals(returnType);

        Map<String, Object> payload = body != null ? body : Map.of();
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> payloadItems = payload.get("items") instanceof List<?> l ? (List<Map<String, Object>>) l : null;

        String vehicleRef = null;
        if ("job_card".equalsIgnoreCase(str(pr.get("source_type"))) && pr.get("source_id") != null) {
            List<String> vList = jdbc.queryForList("SELECT truck_no FROM job_cards WHERE id = ?", String.class, pr.get("source_id"));
            if (!vList.isEmpty()) vehicleRef = vList.get(0);
        }

        int idx = 1;
        for (int i = 0; i < items.size(); i++) {
            Map<String, Object> pri = items.get(i);
            Map<String, Object> lineInput = (payloadItems != null && i < payloadItems.size()) ? payloadItems.get(i) : payload;
            BigDecimal qtyReturned = dec(pri.get("qty_returned"), BigDecimal.ONE);
            BigDecimal qtyAccepted = lineInput.containsKey("qty_accepted") ? dec(lineInput.get("qty_accepted"), qtyReturned) : qtyReturned;
            if (qtyAccepted.compareTo(BigDecimal.ZERO) <= 0 || qtyAccepted.compareTo(qtyReturned) > 0) {
                throw ApiException.unprocessable("qty_accepted", "Accepted quantity must be between 0.01 and " + qtyReturned);
            }
            String verifiedCondition = str(lineInput.get("condition"));
            if (verifiedCondition.isEmpty()) verifiedCondition = Objects.toString(pri.get("condition"), isOldReplaced ? "Worn" : "Sealed");
            String disposition = str(lineInput.get("disposition"));
            if (disposition.isEmpty()) disposition = isOldReplaced ? "Scrap" : "Restock";
            String reason = str(lineInput.get("reason"));
            if (reason.isEmpty() && payload.containsKey("disposition") && str(payload.get("reason")).isEmpty()) {
                throw ApiException.unprocessable("reason", "A reason is required to resolve the returned part.");
            }
            if (reason.isEmpty()) reason = "Store verified";
            String remark = str(lineInput.get("remark"));
            if ("Restock".equalsIgnoreCase(disposition) && !isOldReplaced && "Damaged".equalsIgnoreCase(verifiedCondition)) {
                throw ApiException.unprocessable("disposition", "Damaged parts cannot be added back to inventory.");
            }

            Long itemId = pri.get("item_id") instanceof Number n ? n.longValue() : null;
            Long stockTxnId = null;
            String origStockType = Objects.toString(pri.get("stock_type"), "new");
            String restockType = (isOldReplaced || "used".equalsIgnoreCase(origStockType)) ? "used" : "new";

            if ("Restock".equalsIgnoreCase(disposition) && itemId != null) {
                stockTxnId = stockLedgerService.recordTransaction(
                        "part_return", id, Objects.toString(pr.get("return_no"), ""),
                        "Unused Part Return", LocalDate.now(), itemId, "add", qtyAccepted,
                        restockType, null,
                        (isOldReplaced ? "Old part restocked as used from " : "Returned from ") + pr.get("source_no") + " | Reason: " + reason + (remark.isEmpty() ? "" : " | " + remark),
                        uid, idx++, items.size()
                );
            }

            String scrapNo = numberSeriesService.nextNumber("scrap_masters", "scrap_no", "SCR", LocalDate.now(), 4);
            String scrapStatus = "Restock".equalsIgnoreCase(disposition) ? "Added to Inventory" : "Scrapped";
            String dispAction = "Restock".equalsIgnoreCase(disposition) ? "restock" : "scrap";

            KeyHolder skh = new GeneratedKeyHolder();
            final String fCond = verifiedCondition;
            final String fVeh = vehicleRef;
            final String fRem = remark.isEmpty() ? Objects.toString(pri.get("remark"), "") : remark;
            jdbc.update(con -> {
                PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO scrap_masters (scrap_no, part_return_item_id, item_id, item_name, oem_part_no, uom, qty, disposed_qty, allocated_qty, `condition`, status, source_type, source_id, source_no, vehicle_ref, remark, created_at, updated_at) " +
                                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                        Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, scrapNo);
                ps.setObject(2, pri.get("id"));
                ps.setObject(3, itemId);
                ps.setObject(4, pri.get("item_name"));
                ps.setObject(5, pri.get("oem_part_no"));
                ps.setObject(6, pri.get("uom"));
                ps.setBigDecimal(7, qtyAccepted);
                ps.setBigDecimal(8, qtyAccepted);
                ps.setString(9, fCond);
                ps.setString(10, scrapStatus);
                ps.setObject(11, pr.get("source_type"));
                ps.setObject(12, pr.get("source_id"));
                ps.setObject(13, pr.get("source_no"));
                ps.setString(14, fVeh);
                ps.setString(15, fRem);
                return ps;
            }, skh);
            Long scrapId = skh.getKey() != null ? skh.getKey().longValue() : null;

            if (scrapId != null) {
                jdbc.update(
                        "INSERT INTO scrap_disposals (scrap_master_id, action, qty, disposal_date, reason, remark, done_by_id, done_by_name, created_at, updated_at) " +
                                "VALUES (?, ?, ?, CURDATE(), ?, ?, ?, ?, NOW(), NOW())",
                        scrapId, dispAction, qtyAccepted, reason, remark, uid, uname
                );
            }

            jdbc.update(
                    "UPDATE part_return_items SET qty_accepted=?, `condition`=?, disposition=?, stock_transaction_id=?, scrap_master_id=?, remark=COALESCE(NULLIF(?, ''), remark), updated_at=NOW() WHERE id=?",
                    qtyAccepted, verifiedCondition, disposition, stockTxnId, scrapId, remark, pri.get("id"));
        }

        String headerRem = str(payload.get("remark"));
        jdbc.update(
                "UPDATE part_returns SET status='Received', received_by_id=?, received_by_name=?, received_at=NOW(), remark=COALESCE(NULLIF(?, ''), remark), updated_at=NOW() WHERE id=?",
                uid, uname, headerRem, id);
        return Map.of("message", "Part return verified and processed successfully.");
    }

    @PostMapping("/part-returns/{id}/reject")
    public Map<String, Object> rejectPartReturn(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        permissionService.requireAny("PartReturn-reject", "PartReturn-action");
        jdbc.update("UPDATE part_returns SET status='Rejected', remark=COALESCE(?, remark), updated_at=NOW() WHERE id=?",
                body != null ? str(body.get("remark")) : null, id);
        return Map.of("message", "Part return rejected.");
    }

    @GetMapping("/part-returns/export")
    public ResponseEntity<byte[]> exportPartReturns() {
        permissionService.require("PartReturn-index");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT return_no, return_type, source_no, mechanic_name, returned_at, status, received_by_name FROM part_returns ORDER BY id DESC");
        return exportService.toExcelFromMaps("part-returns.xlsx", "Part Returns",
                List.of("Return No", "Type", "Source No", "Mechanic", "Returned At", "Status", "Received By"),
                List.of("return_no", "return_type", "source_no", "mechanic_name", "returned_at", "status", "received_by_name"), rows);
    }

    @GetMapping("/scrap-masters")
    public Map<String, Object> listScrapMasters(@RequestParam(required = false) String status,
                                                @RequestParam(required = false) String source_type,
                                                @RequestParam(required = false) String from_date,
                                                @RequestParam(required = false) String to_date,
                                                @RequestParam(required = false) String search) {
        permissionService.require("ScrapMaster-index");
        StringBuilder sql = new StringBuilder(
                "SELECT sm.*, GREATEST(0, sm.qty - COALESCE(sm.disposed_qty, 0)) AS balance_qty " +
                        "FROM scrap_masters sm WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            sql.append(" AND sm.status = ?");
            params.add(status);
        }
        if (source_type != null && !source_type.isBlank() && !"ALL".equalsIgnoreCase(source_type)) {
            sql.append(" AND sm.source_type = ?");
            params.add(source_type);
        }
        if (from_date != null && !from_date.isBlank()) {
            sql.append(" AND DATE(sm.created_at) >= ?");
            params.add(from_date);
        }
        if (to_date != null && !to_date.isBlank()) {
            sql.append(" AND DATE(sm.created_at) <= ?");
            params.add(to_date);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (sm.scrap_no LIKE ? OR sm.item_name LIKE ? OR sm.oem_part_no LIKE ? OR sm.source_no LIKE ? OR sm.vehicle_ref LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l, l));
        }
        sql.append(" ORDER BY sm.id DESC");
        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());
        Map<String, Object> summary = jdbc.queryForMap(
                "SELECT COUNT(*) AS total, " +
                        "SUM(CASE WHEN status='Pending Disposal' THEN 1 ELSE 0 END) AS pending, " +
                        "SUM(CASE WHEN status='Added to Inventory' THEN 1 ELSE 0 END) AS inventory, " +
                        "SUM(CASE WHEN status IN ('Sold','Scrapped','Closed') THEN 1 ELSE 0 END) AS disposed " +
                        "FROM scrap_masters");
        return Map.of("data", rows, "summary", summary);
    }

    @GetMapping("/scrap-masters/{id}")
    public Map<String, Object> getScrapMaster(@PathVariable Long id) {
        permissionService.require("ScrapMaster-index");
        Map<String, Object> s = jdbc.queryForList(
                        "SELECT sm.*, GREATEST(0, sm.qty - COALESCE(sm.disposed_qty, 0)) AS balance_qty FROM scrap_masters sm WHERE sm.id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Scrap record not found."));
        s.put("disposals", jdbc.queryForList("SELECT * FROM scrap_disposals WHERE scrap_master_id = ? ORDER BY disposal_date DESC, id DESC", id));
        return s;
    }

    @PostMapping("/scrap-masters/{id}/sell")
    @Transactional
    public Map<String, Object> sellScrap(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.requireAny("ScrapMaster-sell", "ScrapMaster-action");
        return disposeScrap(id, "sell", body);
    }

    @PostMapping("/scrap-masters/{id}/scrap")
    @Transactional
    public Map<String, Object> disposeAsScrap(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.requireAny("ScrapMaster-scrap", "ScrapMaster-action");
        return disposeScrap(id, "scrap", body);
    }

    private Map<String, Object> disposeScrap(Long id, String action, Map<String, Object> body) {
        Map<String, Object> sm = getScrapMaster(id);
        BigDecimal qty = dec(body.get("qty"), BigDecimal.ZERO);
        if (qty.compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.unprocessable("qty", "Disposal quantity must be greater than zero.");
        }
        boolean isSell = "sell".equalsIgnoreCase(action);
        BigDecimal rate = isSell ? dec(body.get("rate"), BigDecimal.ZERO) : null;
        if (isSell && (rate == null || rate.compareTo(BigDecimal.ZERO) <= 0)) {
            throw ApiException.unprocessable("rate", "Sale rate must be greater than zero.");
        }
        String buyerName = str(body.get("buyer_name"));
        if (isSell && buyerName.isEmpty()) {
            throw ApiException.unprocessable("buyer_name", "Buyer name is required for scrap sale.");
        }
        String reason = str(body.get("reason"));
        if (!isSell && reason.isEmpty()) {
            throw ApiException.unprocessable("reason", "Reason is required for scrap disposal.");
        }

        BigDecimal amt = rate != null ? qty.multiply(rate) : null;
        BigDecimal totalQty = dec(sm.get("qty"), BigDecimal.ZERO);
        BigDecimal prevDisposed = dec(sm.get("disposed_qty"), BigDecimal.ZERO);
        BigDecimal newDisposed = prevDisposed.add(qty);
        if (newDisposed.compareTo(totalQty) > 0) {
            throw ApiException.badRequest("Disposal quantity exceeds available scrap balance.");
        }
        AdminUserDetails user = permissionService.currentUser();
        jdbc.update(
                "INSERT INTO scrap_disposals (scrap_master_id, action, qty, rate, amount, buyer_name, ref_no, disposal_date, reason, remark, done_by_id, done_by_name, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                id, action.toLowerCase(), qty, rate, amt, isSell ? buyerName : null, str(body.get("ref_no")),
                str(body.getOrDefault("disposal_date", LocalDate.now().toString())), !isSell ? reason : null,
                str(body.get("remark")), user != null ? user.getId() : null, user != null ? user.getName() : "Admin"
        );
        BigDecimal remaining = totalQty.subtract(newDisposed);
        int saleCount = jdbc.queryForObject("SELECT COUNT(*) FROM scrap_disposals WHERE scrap_master_id=? AND action='sell'", Integer.class, id);
        int scrapCount = jdbc.queryForObject("SELECT COUNT(*) FROM scrap_disposals WHERE scrap_master_id=? AND action='scrap'", Integer.class, id);
        String newStatus;
        if (remaining.compareTo(BigDecimal.ZERO) > 0) newStatus = "Partially Disposed";
        else if (saleCount > 0 && scrapCount > 0) newStatus = "Closed";
        else if (saleCount > 0) newStatus = "Sold";
        else newStatus = "Scrapped";

        jdbc.update("UPDATE scrap_masters SET disposed_qty=?, status=?, updated_at=NOW() WHERE id=?", newDisposed, newStatus, id);
        return getScrapMaster(id);
    }

    @GetMapping("/scrap-masters/export")
    public ResponseEntity<byte[]> exportScrapMasters() {
        permissionService.require("ScrapMaster-index");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT scrap_no, item_name, oem_part_no, qty, disposed_qty, `condition`, status, source_no FROM scrap_masters ORDER BY id DESC");
        return exportService.toExcelFromMaps("scrap-masters.xlsx", "Scrap Masters",
                List.of("Scrap No", "Item Name", "OEM Part No", "Qty", "Disposed Qty", "Condition", "Status", "Source No"),
                List.of("scrap_no", "item_name", "oem_part_no", "qty", "disposed_qty", "condition", "status", "source_no"), rows);
    }

    private String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }
    private BigDecimal dec(Object o, BigDecimal def) {
        String s = str(o);
        if (s.isEmpty()) return def;
        try { return new BigDecimal(s); } catch (Exception e) { return def; }
    }
}
