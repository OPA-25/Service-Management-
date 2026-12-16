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
                                                    @RequestParam(required = false) String status) {
        permissionService.require("VehicleServiceReport-index");
        StringBuilder sql = new StringBuilder(
                "SELECT jc.id, jc.job_card_no, jc.truck_no, jc.make_model, jc.vehicle_type, jc.level, jc.job_type, jc.status, jc.time_in, jc.odometer_in, jc.odometer_out, " +
                        "COALESCE((SELECT SUM(sale_value + COALESCE(gst_amount, 0)) FROM job_card_parts p WHERE p.job_card_id = jc.id AND p.status='Issued'), 0) AS parts_cost, " +
                        "COALESCE((SELECT SUM(task_amount) FROM job_card_tasks_mechanism t WHERE t.job_card_id = jc.id), 0) AS labour_cost " +
                        "FROM job_cards jc WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (truck_no != null && !truck_no.isBlank()) {
            sql.append(" AND jc.truck_no LIKE ?");
            params.add("%" + truck_no.trim() + "%");
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND jc.status = ?");
            params.add(status);
        }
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
        List<Map<String, Object>> rows = (List<Map<String, Object>>) vehicleServiceReport(null, null).get("data");
        return exportService.toExcelFromMaps("vehicle-service-report.xlsx", "Vehicle Service Report",
                List.of("Job Card", "Truck No", "Model", "Level", "Type", "Status", "Time In", "Parts Cost", "Labour Cost", "Total"),
                List.of("job_card_no", "truck_no", "make_model", "level", "job_type", "status", "time_in", "parts_cost", "labour_cost", "total_cost"),
                rows);
    }

    @GetMapping("/parts-history")
    public Map<String, Object> partsHistory(@RequestParam(required = false) String search) {
        permissionService.require("PartsHistory-index");
        String sql = "SELECT jcp.*, jc.job_card_no, jc.truck_no, jc.time_in FROM job_card_parts jcp " +
                "JOIN job_cards jc ON jc.id = jcp.job_card_id WHERE 1=1" +
                (search != null && !search.isBlank() ? " AND (jcp.item_name LIKE ? OR jc.truck_no LIKE ? OR jc.job_card_no LIKE ?)" : "") +
                " ORDER BY jcp.id DESC";
        List<Map<String, Object>> rows = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%", "%" + search.trim() + "%", "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        return Map.of("data", rows);
    }

    @GetMapping("/parts-history/export")
    public ResponseEntity<byte[]> exportPartsHistory() {
        permissionService.require("PartsHistory-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) partsHistory(null).get("data");
        return exportService.toExcelFromMaps("parts-history.xlsx", "Parts History",
                List.of("Job Card", "Truck No", "Item Name", "OEM Part No", "Qty", "UOM", "Status", "Sale Value", "GST"),
                List.of("job_card_no", "truck_no", "item_name", "oem_part_no", "qty", "uom", "status", "sale_value", "gst_amount"), rows);
    }

    @GetMapping("/mechanic-monthly")
    public Map<String, Object> mechanicMonthlyReport(@RequestParam(required = false) String month) {
        permissionService.require("MechanicMonthlyReport-index");
        List<Map<String, Object>> mechanics = jdbc.queryForList("SELECT id, mechanic_id, name, primary_skill, shift FROM mechanic_masters WHERE status='active' ORDER BY name");
        for (Map<String, Object> m : mechanics) {
            Long mid = ((Number) m.get("id")).longValue();
            Map<String, Object> jcStats = jdbc.queryForMap(
                    "SELECT COUNT(*) AS tasks_count, COALESCE(SUM(actual_hrs), 0) AS total_hrs, " +
                            "COALESCE(SUM(CASE WHEN lead_mechanic_id=? THEN COALESCE(lead_amount,0) ELSE 0 END) + SUM(CASE WHEN helper_mechanic_id=? THEN COALESCE(helper_amount,0) ELSE 0 END), 0) AS earned " +
                            "FROM job_card_tasks_mechanism WHERE lead_mechanic_id=? OR helper_mechanic_id=?",
                    mid, mid, mid, mid
            );
            m.putAll(jcStats);
        }
        return Map.of("data", mechanics);
    }

    @GetMapping("/mechanic-monthly/export")
    public ResponseEntity<byte[]> exportMechanicMonthly() {
        permissionService.require("MechanicMonthlyReport-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) mechanicMonthlyReport(null).get("data");
        return exportService.toExcelFromMaps("mechanic-monthly-report.xlsx", "Mechanic Monthly",
                List.of("Mechanic ID", "Name", "Skill", "Shift", "Tasks", "Total Hours", "Total Earned"),
                List.of("mechanic_id", "name", "primary_skill", "shift", "tasks_count", "total_hrs", "earned"), rows);
    }

    @GetMapping("/inventory")
    public Map<String, Object> inventoryReport(@RequestParam(required = false) String search) {
        permissionService.require("InventoryReport-index");
        String sql = "SELECT im.id, im.item_id, im.item_name, im.category, im.brand, im.uom, im.std_purchase_rate, im.sale_price, im.reorder_level, " +
                "COALESCE((SELECT SUM(CASE WHEN st.stock_action='add' THEN st.quantity ELSE -st.quantity END) FROM stock_transactions st WHERE st.item_id = im.id AND COALESCE(st.stock_type,'new')='new'), 0) AS stock_qty " +
                "FROM item_masters im WHERE im.status='active'" +
                (search != null && !search.isBlank() ? " AND (im.item_name LIKE ? OR im.category LIKE ? OR im.brand LIKE ?)" : "") +
                " ORDER BY im.item_name";
        List<Map<String, Object>> rows = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%", "%" + search.trim() + "%", "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        for (Map<String, Object> r : rows) {
            r.put("stock_value", dec(r.get("stock_qty")).multiply(dec(r.get("std_purchase_rate"))).setScale(2, RoundingMode.HALF_UP));
        }
        return Map.of("data", rows);
    }

    @GetMapping("/inventory/export")
    public ResponseEntity<byte[]> exportInventory() {
        permissionService.require("InventoryReport-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) inventoryReport(null).get("data");
        return exportService.toExcelFromMaps("inventory-report.xlsx", "Inventory Report",
                List.of("Code", "Item Name", "Category", "Brand", "UOM", "Rate", "Stock Qty", "Stock Value"),
                List.of("item_id", "item_name", "category", "brand", "uom", "std_purchase_rate", "stock_qty", "stock_value"), rows);
    }

    @GetMapping("/inward-grn")
    public Map<String, Object> inwardGrnReport() {
        permissionService.require("InwardTransactionReport-index");
        return Map.of("data", jdbc.queryForList(
                "SELECT * FROM stock_transactions WHERE source_type = 'grn' ORDER BY id DESC LIMIT 500"
        ));
    }

    @GetMapping("/inward-grn/export")
    public ResponseEntity<byte[]> exportInwardGrn() {
        permissionService.require("InwardTransactionReport-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) inwardGrnReport().get("data");
        return exportService.toExcelFromMaps("inward-grn-report.xlsx", "Inward GRN Transactions",
                List.of("Txn No", "Date", "GRN No", "Item", "Category", "Qty", "Balance"),
                List.of("transaction_no", "transaction_date", "source_no", "item_name", "category", "quantity", "balance_quantity"), rows);
    }

    @GetMapping("/issuance")
    public Map<String, Object> issuanceReport() {
        permissionService.require("IssuanceTransactionReport-index");
        return Map.of("data", jdbc.queryForList(
                "SELECT * FROM stock_transactions WHERE stock_action = 'deduct' AND source_type IN ('job_card','machine_work_order') ORDER BY id DESC LIMIT 500"
        ));
    }

    @GetMapping("/issuance/export")
    public ResponseEntity<byte[]> exportIssuance() {
        permissionService.require("IssuanceTransactionReport-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) issuanceReport().get("data");
        return exportService.toExcelFromMaps("issuance-report.xlsx", "Issuance Transactions",
                List.of("Txn No", "Date", "Source Type", "Source No", "Item", "Qty", "Stock Type"),
                List.of("transaction_no", "transaction_date", "source_type", "source_no", "item_name", "quantity", "stock_type"), rows);
    }

    @GetMapping("/workshop-consumables")
    public Map<String, Object> workshopConsumables() {
        permissionService.require("WorkshopConsumablesUsage-index");
        return Map.of("data", jdbc.queryForList(
                "SELECT st.item_id, st.item_name, st.category, st.uom, SUM(st.quantity) AS total_issued, COUNT(*) AS txns_count " +
                        "FROM stock_transactions st WHERE st.stock_action = 'deduct' GROUP BY st.item_id, st.item_name, st.category, st.uom ORDER BY total_issued DESC"
        ));
    }

    @GetMapping("/workshop-consumables/export")
    public ResponseEntity<byte[]> exportConsumables() {
        permissionService.require("WorkshopConsumablesUsage-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) workshopConsumables().get("data");
        return exportService.toExcelFromMaps("workshop-consumables.xlsx", "Workshop Consumables",
                List.of("Item Name", "Category", "UOM", "Total Issued", "Transactions"),
                List.of("item_name", "category", "uom", "total_issued", "txns_count"), rows);
    }

    @GetMapping("/profit-loss")
    public Map<String, Object> profitLossReport() {
        permissionService.require("PL-index");
        List<Map<String, Object>> jobCards = jdbc.queryForList(
                "SELECT jc.id, 'job_card' AS record_type, jc.job_card_no AS ref_no, jc.truck_no AS asset_ref, jc.status, jc.time_in AS date_ref, " +
                        "COALESCE((SELECT SUM(sale_value) FROM job_card_parts p WHERE p.job_card_id = jc.id AND p.status='Issued'), 0) AS parts_revenue, " +
                        "COALESCE((SELECT SUM(value) FROM job_card_parts p WHERE p.job_card_id = jc.id AND p.status='Issued'), 0) AS parts_cost, " +
                        "COALESCE((SELECT SUM(task_amount) FROM job_card_tasks_mechanism t WHERE t.job_card_id = jc.id), 0) AS labour_revenue, " +
                        "COALESCE((SELECT SUM(COALESCE(lead_amount,0) + COALESCE(helper_amount,0)) FROM job_card_tasks_mechanism t WHERE t.job_card_id = jc.id), 0) AS mechanic_payout " +
                        "FROM job_cards jc ORDER BY jc.id DESC"
        );

        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal totalCost = BigDecimal.ZERO;
        for (Map<String, Object> r : jobCards) {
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
                "data", jobCards,
                "summary", Map.of(
                        "total_revenue", totalRevenue,
                        "total_cost", totalCost,
                        "net_profit", totalRevenue.subtract(totalCost)
                )
        );
    }

    @GetMapping("/profit-loss/export")
    public ResponseEntity<byte[]> exportProfitLoss() {
        permissionService.require("PL-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> rows = (List<Map<String, Object>>) profitLossReport().get("data");
        return exportService.toExcelFromMaps("profit-loss-report.xlsx", "Profit and Loss",
                List.of("Reference", "Asset", "Status", "Parts Rev", "Labour Rev", "Total Revenue", "Total Cost", "Profit"),
                List.of("ref_no", "asset_ref", "status", "parts_revenue", "labour_revenue", "revenue", "cost", "profit"), rows);
    }

    private BigDecimal dec(Object o) {
        if (o == null) return BigDecimal.ZERO;
        try { return new BigDecimal(String.valueOf(o)); } catch (Exception e) { return BigDecimal.ZERO; }
    }
}
