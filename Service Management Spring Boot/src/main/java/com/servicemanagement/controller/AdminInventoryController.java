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
    public Map<String, Object> listCurrentStocks(@RequestParam(required = false) String search) {
        permissionService.require("CurrentStock-index");
        StringBuilder sql = new StringBuilder(
                "SELECT im.*, " +
                        "COALESCE((SELECT SUM(CASE WHEN st.stock_action='add' THEN st.quantity ELSE -st.quantity END) FROM stock_transactions st WHERE st.item_id = im.id AND COALESCE(st.stock_type,'new')='new'), 0) AS current_stock, " +
                        "COALESCE((SELECT SUM(CASE WHEN st.stock_action='add' THEN st.quantity ELSE -st.quantity END) FROM stock_transactions st WHERE st.item_id = im.id AND st.stock_type='used'), 0) AS used_stock " +
                        "FROM item_masters im WHERE im.status='active'"
        );
        List<Object> params = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (im.item_name LIKE ? OR im.oem_part_no LIKE ? OR im.category LIKE ? OR im.brand LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l));
        }
        sql.append(" ORDER BY im.item_name ASC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/current-stocks/{itemId}")
    public Map<String, Object> getItemStockLedger(@PathVariable Long itemId) {
        permissionService.require("CurrentStock-index");
        Map<String, Object> item = jdbc.queryForList("SELECT * FROM item_masters WHERE id = ?", itemId)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Item not found."));
        item.put("current_stock", stockLedgerService.currentNewQty(itemId));
        item.put("used_stock", stockLedgerService.currentUsedQty(itemId));
        item.put("transactions", jdbc.queryForList("SELECT * FROM stock_transactions WHERE item_id = ? ORDER BY id DESC LIMIT 200", itemId));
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
                                                     @RequestParam(required = false) String search) {
        permissionService.require("StockTransaction-index");
        StringBuilder sql = new StringBuilder("SELECT * FROM stock_transactions WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (source_type != null && !source_type.isBlank()) {
            sql.append(" AND source_type = ?");
            params.add(source_type);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (transaction_no LIKE ? OR source_no LIKE ? OR item_name LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        sql.append(" ORDER BY id DESC LIMIT 500");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/opening-stocks")
    public Map<String, Object> listOpeningStocks() {
        permissionService.require("OpeningStock-index");
        return Map.of("data", jdbc.queryForList("SELECT os.*, u.name AS created_by_name FROM opening_stocks os LEFT JOIN users u ON u.id = os.created_by ORDER BY os.id DESC"));
    }

    @GetMapping("/opening-stocks/{id}/items")
    public Map<String, Object> openingStockItems(@PathVariable Long id) {
        permissionService.require("OpeningStock-index");
        return Map.of("data", jdbc.queryForList("SELECT * FROM stock_transactions WHERE source_type='opening' AND source_id=? ORDER BY id ASC", id));
    }

    @GetMapping("/stock-adjustments")
    public Map<String, Object> listStockAdjustments() {
        permissionService.require("StockAdjustment-index");
        return Map.of("data", jdbc.queryForList("SELECT sa.*, u.name AS created_by_name FROM stock_adjustments sa LEFT JOIN users u ON u.id = sa.created_by ORDER BY sa.id DESC"));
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
    public Map<String, Object> listPartReturns(@RequestParam(required = false) String status) {
        permissionService.require("PartReturn-index");
        StringBuilder sql = new StringBuilder("SELECT * FROM part_returns WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank()) {
            sql.append(" AND status = ?");
            params.add(status);
        }
        sql.append(" ORDER BY id DESC");
        List<Map<String, Object>> returns = jdbc.queryForList(sql.toString(), params.toArray());
        for (Map<String, Object> pr : returns) {
            pr.put("items", jdbc.queryForList("SELECT * FROM part_return_items WHERE part_return_id = ?", pr.get("id")));
        }
        return Map.of("data", returns);
    }

    @PostMapping("/part-returns/{id}/receive")
    @Transactional
    public Map<String, Object> receivePartReturn(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        permissionService.requireAny("PartReturn-receive", "PartReturn-action");
        Map<String, Object> pr = jdbc.queryForMap("SELECT * FROM part_returns WHERE id = ?", id);
        if ("Received".equalsIgnoreCase(Objects.toString(pr.get("status"), ""))) {
            throw ApiException.badRequest("Part return already received.");
        }
        AdminUserDetails user = permissionService.currentUser();
        Long uid = user != null ? user.getId() : null;
        String uname = user != null ? user.getName() : "Admin";

        List<Map<String, Object>> items = jdbc.queryForList("SELECT * FROM part_return_items WHERE part_return_id = ?", id);
        String returnType = Objects.toString(pr.get("return_type"), "unused");
        int idx = 1;
        for (Map<String, Object> pri : items) {
            BigDecimal qty = dec(pri.get("qty_returned"), BigDecimal.ONE);
            Long itemId = pri.get("item_id") instanceof Number n ? n.longValue() : null;
            if ("old_replaced".equalsIgnoreCase(returnType)) {
                String scrapNo = numberSeriesService.nextNumber("scrap_masters", "scrap_no", "SCR", LocalDate.now(), 4);
                jdbc.update(
                        "INSERT INTO scrap_masters (scrap_no, part_return_item_id, item_id, item_name, oem_part_no, uom, qty, disposed_qty, allocated_qty, `condition`, status, source_type, source_id, source_no, remark, created_at, updated_at) " +
                                "VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'In Scrap', ?, ?, ?, ?, NOW(), NOW())",
                        scrapNo, pri.get("id"), itemId, pri.get("item_name"), pri.get("oem_part_no"), pri.get("uom"),
                        qty, Objects.toString(pri.get("condition"), "Scrap"), pr.get("source_type"), pr.get("source_id"), pr.get("source_no"), pri.get("remark")
                );
            } else if (itemId != null) {
                stockLedgerService.recordTransaction(
                        "part_return", id, Objects.toString(pr.get("return_no"), ""),
                        "Unused Part Return", LocalDate.now(), itemId, "add", qty,
                        Objects.toString(pri.get("stock_type"), "new"), null,
                        "Returned from " + pr.get("source_no"), uid, idx++, items.size()
                );
            }
            jdbc.update("UPDATE part_return_items SET qty_accepted=?, updated_at=NOW() WHERE id=?", qty, pri.get("id"));
        }
        jdbc.update("UPDATE part_returns SET status='Received', received_by_id=?, received_by_name=?, received_at=NOW(), updated_at=NOW() WHERE id=?",
                uid, uname, id);
        return Map.of("message", "Part return received and verified.");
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
    public Map<String, Object> listScrapMasters() {
        permissionService.require("ScrapMaster-index");
        return Map.of("data", jdbc.queryForList("SELECT * FROM scrap_masters ORDER BY id DESC"));
    }

    @GetMapping("/scrap-masters/{id}")
    public Map<String, Object> getScrapMaster(@PathVariable Long id) {
        permissionService.require("ScrapMaster-index");
        Map<String, Object> s = jdbc.queryForList("SELECT * FROM scrap_masters WHERE id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Scrap record not found."));
        s.put("disposals", jdbc.queryForList("SELECT * FROM scrap_disposals WHERE scrap_master_id = ? ORDER BY id DESC", id));
        return s;
    }

    @PostMapping("/scrap-masters/{id}/sell")
    @Transactional
    public Map<String, Object> sellScrap(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.requireAny("ScrapMaster-sell", "ScrapMaster-action");
        return disposeScrap(id, "Sold", body);
    }

    @PostMapping("/scrap-masters/{id}/scrap")
    @Transactional
    public Map<String, Object> disposeAsScrap(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.requireAny("ScrapMaster-scrap", "ScrapMaster-action");
        return disposeScrap(id, "Scrapped", body);
    }

    private Map<String, Object> disposeScrap(Long id, String action, Map<String, Object> body) {
        Map<String, Object> sm = getScrapMaster(id);
        BigDecimal qty = dec(body.get("qty"), BigDecimal.ONE);
        BigDecimal rate = dec(body.get("rate"), BigDecimal.ZERO);
        BigDecimal amt = qty.multiply(rate);
        BigDecimal totalQty = dec(sm.get("qty"), BigDecimal.ZERO);
        BigDecimal prevDisposed = dec(sm.get("disposed_qty"), BigDecimal.ZERO);
        BigDecimal newDisposed = prevDisposed.add(qty);
        if (newDisposed.compareTo(totalQty) > 0) {
            throw ApiException.badRequest("Disposal quantity exceeds available scrap quantity.");
        }
        AdminUserDetails user = permissionService.currentUser();
        jdbc.update(
                "INSERT INTO scrap_disposals (scrap_master_id, action, qty, rate, amount, buyer_name, ref_no, disposal_date, reason, remark, done_by_id, done_by_name, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                id, action, qty, rate, amt, str(body.get("buyer_name")), str(body.get("ref_no")),
                str(body.getOrDefault("disposal_date", LocalDate.now().toString())), str(body.get("reason")),
                str(body.get("remark")), user != null ? user.getId() : null, user != null ? user.getName() : "Admin"
        );
        String newStatus = newDisposed.compareTo(totalQty) == 0 ? action : "Partially " + action;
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
