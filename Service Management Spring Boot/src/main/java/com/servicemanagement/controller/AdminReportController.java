package com.servicemanagement.controller;

import com.servicemanagement.common.ExportService;
import com.servicemanagement.security.PermissionService;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@RestController
@RequestMapping("/api/admin/reports")
public class AdminReportController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final ExportService exportService;

    public AdminReportController(JdbcTemplate jdbc, PermissionService permissionService, ExportService exportService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.exportService = exportService;
    }

    @GetMapping("/vehicle-service")
    public Map<String, Object> vehicleServiceReport(@RequestParam(required = false) String truck_no,
                                                    @RequestParam(required = false) String status,
                                                    @RequestParam(required = false) String job_type,
                                                    @RequestParam(required = false) String from_date,
                                                    @RequestParam(required = false) String to_date) {
        permissionService.require("VehicleServiceReport-index");
        StringBuilder sql = new StringBuilder(
                "SELECT jc.id, jc.job_card_no, jc.truck_no, jc.make_model, jc.vehicle_type, jc.level, jc.job_type, jc.status, jc.time_in, jc.odometer_in, jc.odometer_out, " +
                        "COALESCE((SELECT SUM(sale_value + COALESCE(gst_amount, 0)) FROM job_card_parts p WHERE p.job_card_id = jc.id AND p.status='Issued'), 0) AS parts_cost, " +
                        "COALESCE((SELECT SUM(task_amount) FROM job_card_tasks_mechanism t WHERE t.job_card_id = jc.id), 0) AS labour_cost " +
                        "FROM job_cards jc WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (truck_no != null && !truck_no.isBlank()) {
            sql.append(" AND (jc.truck_no LIKE ? OR jc.job_card_no LIKE ?)");
            params.add("%" + truck_no.trim() + "%");
            params.add("%" + truck_no.trim() + "%");
        }
        if (status != null && !status.isBlank()) { sql.append(" AND jc.status = ?"); params.add(status); }
        if (job_type != null && !job_type.isBlank()) { sql.append(" AND jc.job_type = ?"); params.add(job_type); }
        if (from_date != null && !from_date.isBlank()) { sql.append(" AND DATE(COALESCE(jc.time_in, jc.created_at)) >= ?"); params.add(from_date); }
        if (to_date != null && !to_date.isBlank()) { sql.append(" AND DATE(COALESCE(jc.time_in, jc.created_at)) <= ?"); params.add(to_date); }
        sql.append(" ORDER BY jc.id DESC");
        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());
        for (Map<String, Object> r : rows) {
            r.put("total_cost", dec(r.get("parts_cost")).add(dec(r.get("labour_cost"))));
        }
        return Map.of("data", rows);
    }

    @GetMapping("/vehicle-service/export")
    public ResponseEntity<byte[]> exportVehicleServiceReport() {
        permissionService.require("VehicleServiceReport-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) vehicleServiceReport(null, null, null, null, null).get("data");
        return exportService.toExcelFromMaps("vehicle-service-report.xlsx", "Vehicle Service Report",
                List.of("Job Card", "Truck No", "Model", "Level", "Type", "Status", "Time In", "Parts Cost", "Labour Cost", "Total"),
                List.of("job_card_no", "truck_no", "make_model", "level", "job_type", "status", "time_in", "parts_cost", "labour_cost", "total_cost"),
                rows);
    }

    @GetMapping("/parts-history")
    public Map<String, Object> partsHistory(@RequestParam(required = false) String search,
                                            @RequestParam(required = false) String status,
                                            @RequestParam(required = false) String from_date,
                                            @RequestParam(required = false) String to_date) {
        permissionService.require("PartsHistory-index");
        StringBuilder sql = new StringBuilder(
                "SELECT jcp.*, jc.job_card_no, jc.truck_no, jc.time_in FROM job_card_parts jcp JOIN job_cards jc ON jc.id = jcp.job_card_id WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (jcp.item_name LIKE ? OR jc.truck_no LIKE ? OR jc.job_card_no LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        if (status != null && !status.isBlank()) { sql.append(" AND jcp.status = ?"); params.add(status); }
        if (from_date != null && !from_date.isBlank()) { sql.append(" AND DATE(jcp.created_at) >= ?"); params.add(from_date); }
        if (to_date != null && !to_date.isBlank()) { sql.append(" AND DATE(jcp.created_at) <= ?"); params.add(to_date); }
        sql.append(" ORDER BY jcp.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/parts-history/export")
    public ResponseEntity<byte[]> exportPartsHistory() {
        permissionService.require("PartsHistory-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) partsHistory(null, null, null, null).get("data");
        return exportService.toExcelFromMaps("parts-history.xlsx", "Parts History",
                List.of("Job Card", "Truck No", "Item Name", "OEM Part No", "Qty", "UOM", "Status", "Sale Value", "GST"),
                List.of("job_card_no", "truck_no", "item_name", "oem_part_no", "qty", "uom", "status", "sale_value", "gst_amount"), rows);
    }

    @GetMapping("/mechanic-monthly")
    public Map<String, Object> mechanicMonthlyReport(@RequestParam(required = false) String month,
                                                     @RequestParam(required = false) String designation,
                                                     @RequestParam(required = false) String search) {
        permissionService.require("MechanicMonthlyReport-index");
        StringBuilder mSql = new StringBuilder("SELECT id, mechanic_id, name, designation, primary_skill, shift FROM mechanic_masters WHERE status='active'");
        List<Object> mParams = new ArrayList<>();
        if (designation != null && !designation.isBlank()) { mSql.append(" AND designation = ?"); mParams.add(designation); }
        if (search != null && !search.isBlank()) { mSql.append(" AND (name LIKE ? OR mechanic_id LIKE ?)"); mParams.add("%" + search.trim() + "%"); mParams.add("%" + search.trim() + "%"); }
        mSql.append(" ORDER BY name");
        List<Map<String, Object>> mechanics = jdbc.queryForList(mSql.toString(), mParams.toArray());
        for (Map<String, Object> m : mechanics) {
            Long mid = ((Number) m.get("id")).longValue();
            StringBuilder tSql = new StringBuilder(
                    "SELECT COUNT(*) AS tasks_count, COALESCE(SUM(actual_hrs), 0) AS total_hrs, " +
                            "COALESCE(SUM(CASE WHEN lead_mechanic_id=? THEN COALESCE(lead_amount,0) ELSE 0 END) + SUM(CASE WHEN helper_mechanic_id=? THEN COALESCE(helper_amount,0) ELSE 0 END), 0) AS earned " +
                            "FROM job_card_tasks_mechanism WHERE (lead_mechanic_id=? OR helper_mechanic_id=?)");
            List<Object> tParams = new ArrayList<>(List.of(mid, mid, mid, mid));
            if (month != null && !month.isBlank()) {
                tSql.append(" AND DATE_FORMAT(COALESCE(ended_at, started_at, created_at), '%Y-%m') = ?");
                tParams.add(month);
            }
            m.putAll(jdbc.queryForMap(tSql.toString(), tParams.toArray()));
        }
        return Map.of("data", mechanics);
    }

    @GetMapping("/mechanic-monthly/export")
    public ResponseEntity<byte[]> exportMechanicMonthly() {
        permissionService.require("MechanicMonthlyReport-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) mechanicMonthlyReport(null, null, null).get("data");
        return exportService.toExcelFromMaps("mechanic-monthly-report.xlsx", "Mechanic Monthly",
                List.of("Mechanic ID", "Name", "Skill", "Shift", "Tasks", "Total Hours", "Total Earned"),
                List.of("mechanic_id", "name", "primary_skill", "shift", "tasks_count", "total_hrs", "earned"), rows);
    }

    @GetMapping("/inventory")
    public Map<String, Object> inventoryReport(@RequestParam(required = false) String search,
                                               @RequestParam(required = false) String item_type,
                                               @RequestParam(required = false) String category,
                                               @RequestParam(required = false) String stock_status) {
        permissionService.require("InventoryReport-index");
        StringBuilder sql = new StringBuilder(
                "SELECT im.id, im.item_id, im.item_name, im.item_type, im.category, im.brand, im.uom, im.std_purchase_rate, im.sale_price, im.reorder_level, " +
                        "COALESCE((SELECT SUM(CASE WHEN st.stock_action='add' THEN st.quantity ELSE -st.quantity END) FROM stock_transactions st WHERE st.item_id = im.id AND COALESCE(st.stock_type,'new')='new'), 0) AS stock_qty " +
                        "FROM item_masters im WHERE im.status='active'");
        List<Object> params = new ArrayList<>();
        if (item_type != null && !item_type.isBlank()) { sql.append(" AND im.item_type = ?"); params.add(item_type); }
        if (category != null && !category.isBlank()) { sql.append(" AND im.category = ?"); params.add(category); }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (im.item_name LIKE ? OR im.category LIKE ? OR im.brand LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        sql.append(" ORDER BY im.item_name");
        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());
        for (Map<String, Object> r : rows) {
            r.put("stock_value", dec(r.get("stock_qty")).multiply(dec(r.get("std_purchase_rate"))).setScale(2, RoundingMode.HALF_UP));
        }
        if (stock_status != null && !stock_status.isBlank()) {
            rows = rows.stream().filter(r -> {
                double q = dec(r.get("stock_qty")).doubleValue();
                double rl = dec(r.get("reorder_level")).doubleValue();
                return switch (stock_status) {
                    case "out_of_stock" -> q <= 0;
                    case "low_stock" -> q > 0 && q <= rl;
                    case "in_stock" -> q > rl;
                    default -> true;
                };
            }).toList();
        }
        return Map.of("data", rows);
    }

    @GetMapping("/inventory/export")
    public ResponseEntity<byte[]> exportInventory() {
        permissionService.require("InventoryReport-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) inventoryReport(null, null, null, null).get("data");
        return exportService.toExcelFromMaps("inventory-report.xlsx", "Inventory Report",
                List.of("Code", "Item Name", "Category", "Brand", "UOM", "Rate", "Stock Qty", "Stock Value"),
                List.of("item_id", "item_name", "category", "brand", "uom", "std_purchase_rate", "stock_qty", "stock_value"), rows);
    }

    @GetMapping("/inward-grn")
    public Map<String, Object> inwardGrnReport(@RequestParam(required = false) String from_date,
                                               @RequestParam(required = false) String to_date) {
        permissionService.require("InwardTransactionReport-index");
        StringBuilder sql = new StringBuilder("SELECT * FROM stock_transactions WHERE source_type = 'grn'");
        List<Object> params = new ArrayList<>();
        if (from_date != null && !from_date.isBlank()) { sql.append(" AND transaction_date >= ?"); params.add(from_date); }
        if (to_date != null && !to_date.isBlank()) { sql.append(" AND transaction_date <= ?"); params.add(to_date); }
        sql.append(" ORDER BY id DESC LIMIT 500");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/inward-grn/export")
    public ResponseEntity<byte[]> exportInwardGrn() {
        permissionService.require("InwardTransactionReport-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) inwardGrnReport(null, null).get("data");
        return exportService.toExcelFromMaps("inward-grn-report.xlsx", "Inward GRN Transactions",
                List.of("Txn No", "Date", "GRN No", "Item", "Category", "Qty", "Balance"),
                List.of("transaction_no", "transaction_date", "source_no", "item_name", "category", "quantity", "balance_quantity"), rows);
    }

    @GetMapping("/issuance")
    public Map<String, Object> issuanceReport(@RequestParam(required = false) String source_type,
                                              @RequestParam(required = false) String from_date,
                                              @RequestParam(required = false) String to_date) {
        permissionService.require("IssuanceTransactionReport-index");
        StringBuilder sql = new StringBuilder("SELECT * FROM stock_transactions WHERE stock_action = 'deduct' AND source_type IN ('job_card','machine_work_order')");
        List<Object> params = new ArrayList<>();
        if (source_type != null && !source_type.isBlank()) { sql.append(" AND source_type = ?"); params.add(source_type); }
        if (from_date != null && !from_date.isBlank()) { sql.append(" AND transaction_date >= ?"); params.add(from_date); }
        if (to_date != null && !to_date.isBlank()) { sql.append(" AND transaction_date <= ?"); params.add(to_date); }
        sql.append(" ORDER BY id DESC LIMIT 500");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/issuance/export")
    public ResponseEntity<byte[]> exportIssuance() {
        permissionService.require("IssuanceTransactionReport-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) issuanceReport(null, null, null).get("data");
        return exportService.toExcelFromMaps("issuance-report.xlsx", "Issuance Transactions",
                List.of("Txn No", "Date", "Source Type", "Source No", "Item", "Qty", "Stock Type"),
                List.of("transaction_no", "transaction_date", "source_type", "source_no", "item_name", "quantity", "stock_type"), rows);
    }

    @GetMapping("/workshop-consumables")
    public Map<String, Object> workshopConsumables(@RequestParam(required = false) String from_date,
                                                   @RequestParam(required = false) String to_date) {
        permissionService.require("WorkshopConsumablesUsage-index");
        StringBuilder sql = new StringBuilder(
                "SELECT st.item_id, st.item_name, st.category, st.uom, SUM(st.quantity) AS total_issued, COUNT(*) AS txns_count " +
                        "FROM stock_transactions st WHERE st.stock_action = 'deduct'");
        List<Object> params = new ArrayList<>();
        if (from_date != null && !from_date.isBlank()) { sql.append(" AND st.transaction_date >= ?"); params.add(from_date); }
        if (to_date != null && !to_date.isBlank()) { sql.append(" AND st.transaction_date <= ?"); params.add(to_date); }
        sql.append(" GROUP BY st.item_id, st.item_name, st.category, st.uom ORDER BY total_issued DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/workshop-consumables/export")
    public ResponseEntity<byte[]> exportConsumables() {
        permissionService.require("WorkshopConsumablesUsage-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) workshopConsumables(null, null).get("data");
        return exportService.toExcelFromMaps("workshop-consumables.xlsx", "Workshop Consumables",
                List.of("Item Name", "Category", "UOM", "Total Issued", "Transactions"),
                List.of("item_name", "category", "uom", "total_issued", "txns_count"), rows);
    }

    @GetMapping("/profit-loss")
    public Map<String, Object> profitLossReport(@RequestParam(required = false) String from_date,
                                                @RequestParam(required = false) String to_date,
                                                @RequestParam(required = false) String record_type) {
        permissionService.require("PL-index");
        StringBuilder jcSql = new StringBuilder(
                "SELECT jc.id, 'job_card' AS record_type, jc.job_card_no AS ref_no, jc.truck_no AS asset_ref, jc.status, jc.time_in AS date_ref, " +
                        "COALESCE((SELECT SUM(sale_value) FROM job_card_parts p WHERE p.job_card_id = jc.id AND p.status='Issued'), 0) AS parts_revenue, " +
                        "COALESCE((SELECT SUM(value) FROM job_card_parts p WHERE p.job_card_id = jc.id AND p.status='Issued'), 0) AS parts_cost, " +
                        "COALESCE((SELECT SUM(task_amount) FROM job_card_tasks_mechanism t WHERE t.job_card_id = jc.id), 0) AS labour_revenue, " +
                        "COALESCE((SELECT SUM(COALESCE(lead_amount,0) + COALESCE(helper_amount,0)) FROM job_card_tasks_mechanism t WHERE t.job_card_id = jc.id), 0) AS mechanic_payout " +
                        "FROM job_cards jc WHERE 1=1");
        List<Object> p1 = new ArrayList<>();
        if (from_date != null && !from_date.isBlank()) { jcSql.append(" AND DATE(COALESCE(jc.time_in, jc.created_at)) >= ?"); p1.add(from_date); }
        if (to_date != null && !to_date.isBlank()) { jcSql.append(" AND DATE(COALESCE(jc.time_in, jc.created_at)) <= ?"); p1.add(to_date); }
        jcSql.append(" ORDER BY jc.id DESC");

        StringBuilder mwoSql = new StringBuilder(
                "SELECT mwo.id, 'machine_work_order' AS record_type, mwo.mwo_no AS ref_no, CONCAT(mwo.asset_code, ' - ', mwo.machine_tool) AS asset_ref, mwo.status, mwo.started_at AS date_ref, " +
                        "0 AS parts_revenue, COALESCE(mwo.parts_cost, 0) AS parts_cost, " +
                        "0 AS labour_revenue, COALESCE(mwo.labour_cost, 0) + COALESCE(mwo.vendor_cost, 0) + COALESCE(mwo.other_cost, 0) AS mechanic_payout " +
                        "FROM machine_work_orders mwo WHERE 1=1");
        List<Object> p2 = new ArrayList<>();
        if (from_date != null && !from_date.isBlank()) { mwoSql.append(" AND DATE(COALESCE(mwo.started_at, mwo.created_at)) >= ?"); p2.add(from_date); }
        if (to_date != null && !to_date.isBlank()) { mwoSql.append(" AND DATE(COALESCE(mwo.started_at, mwo.created_at)) <= ?"); p2.add(to_date); }
        mwoSql.append(" ORDER BY mwo.id DESC");

        List<Map<String, Object>> combined = new ArrayList<>();
        if (record_type == null || record_type.isBlank() || "job_card".equals(record_type)) {
            combined.addAll(jdbc.queryForList(jcSql.toString(), p1.toArray()));
        }
        if (record_type == null || record_type.isBlank() || "machine_work_order".equals(record_type)) {
            combined.addAll(jdbc.queryForList(mwoSql.toString(), p2.toArray()));
        }

        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal totalCost = BigDecimal.ZERO;
        for (Map<String, Object> r : combined) {
            BigDecimal rev = dec(r.get("parts_revenue")).add(dec(r.get("labour_revenue")));
            BigDecimal cost = dec(r.get("parts_cost")).add(dec(r.get("mechanic_payout")));
            BigDecimal profit = rev.subtract(cost);
            r.put("revenue", rev);
            r.put("cost", cost);
            r.put("profit", profit);
            totalRevenue = totalRevenue.add(rev);
            totalCost = totalCost.add(cost);
        }
        return Map.of(
                "data", combined,
                "summary", Map.of(
                        "total_revenue", totalRevenue,
                        "total_cost", totalCost,
                        "net_profit", totalRevenue.subtract(totalCost)
                )
        );
    }

    @GetMapping("/profit-loss/{type}/{id}")
    public Map<String, Object> profitLossDetail(@PathVariable String type, @PathVariable Long id) {
        permissionService.require("PL-index");
        if ("machine_work_order".equals(type)) {
            Map<String, Object> mwo = jdbc.queryForMap("SELECT * FROM machine_work_orders WHERE id = ?", id);
            return Map.of(
                    "header", mwo,
                    "tasks", jdbc.queryForList("SELECT * FROM machine_work_order_tasks WHERE machine_work_order_id = ?", id),
                    "parts", jdbc.queryForList("SELECT * FROM machine_work_order_parts WHERE machine_work_order_id = ?", id),
                    "expenses", jdbc.queryForList("SELECT * FROM machine_work_order_expenses WHERE machine_work_order_id = ?", id)
            );
        }
        Map<String, Object> jc = jdbc.queryForMap("SELECT * FROM job_cards WHERE id = ?", id);
        return Map.of(
                "header", jc,
                "tasks", jdbc.queryForList("SELECT * FROM job_card_tasks_mechanism WHERE job_card_id = ?", id),
                "parts", jdbc.queryForList("SELECT * FROM job_card_parts WHERE job_card_id = ?", id)
        );
    }

    @GetMapping("/profit-loss/export")
    public ResponseEntity<byte[]> exportProfitLoss() {
        permissionService.require("PL-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) profitLossReport(null, null, null).get("data");
        return exportService.toExcelFromMaps("profit-loss-report.xlsx", "Profit and Loss",
                List.of("Type", "Reference", "Asset", "Status", "Parts Rev", "Labour Rev", "Total Revenue", "Total Cost", "Profit"),
                List.of("record_type", "ref_no", "asset_ref", "status", "parts_revenue", "labour_revenue", "revenue", "cost", "profit"), rows);
    }

    private BigDecimal dec(Object o) {
        if (o == null) return BigDecimal.ZERO;
        try { return new BigDecimal(String.valueOf(o)); } catch (Exception e) { return BigDecimal.ZERO; }
    }
}
