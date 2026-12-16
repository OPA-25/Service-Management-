package com.servicemanagement.controller;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.AuditLogService;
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
import java.math.RoundingMode;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminMachineWorkOrderController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final AuditLogService auditLogService;
    private final NumberSeriesService numberSeriesService;
    private final StockLedgerService stockLedgerService;
    private final ExportService exportService;

    public AdminMachineWorkOrderController(JdbcTemplate jdbc, PermissionService permissionService, AuditLogService auditLogService, NumberSeriesService numberSeriesService, StockLedgerService stockLedgerService, ExportService exportService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.auditLogService = auditLogService;
        this.numberSeriesService = numberSeriesService;
        this.stockLedgerService = stockLedgerService;
        this.exportService = exportService;
    }

    @GetMapping("/machine-work-orders/lookups")
    public Map<String, Object> mwoLookups() {
        permissionService.requireAny("MachineWorkOrder-index", "MachineWorkOrder-create", "MachineWorkOrder-edit");
        Map<Long, BigDecimal> stockMap = stockLedgerService.currentNewQtyMap();
        List<Map<String, Object>> items = jdbc.queryForList("SELECT id, item_id, item_name, oem_part_no, uom, std_purchase_rate, gst_percentage FROM item_masters WHERE status='active' ORDER BY item_name");
        for (Map<String, Object> it : items) {
            it.put("in_stock", stockMap.getOrDefault(((Number) it.get("id")).longValue(), BigDecimal.ZERO));
        }
        Map<Long, BigDecimal> taskCosts = new HashMap<>();
        for (Map<String, Object> tc : jdbc.queryForList("SELECT labour_task_master_id, cost FROM cost_masters WHERE labour_task_master_id IS NOT NULL")) {
            if (tc.get("cost") != null) {
                taskCosts.put(((Number) tc.get("labour_task_master_id")).longValue(), dec(tc.get("cost"), BigDecimal.ZERO));
            }
        }
        return Map.of(
                "machines", jdbc.queryForList("SELECT * FROM workshop_machines ORDER BY asset_code"),
                "vendors", jdbc.queryForList("SELECT id, vendor_id, vendor_name FROM vendor_masters WHERE status='active' ORDER BY vendor_name"),
                "mechanics", jdbc.queryForList("SELECT id, mechanic_id, name, primary_skill FROM mechanic_masters WHERE status='active' ORDER BY name"),
                "labourTasks", jdbc.queryForList("SELECT * FROM labour_task_masters WHERE status='active' AND task_type='machine_maintenance' AND deleted_at IS NULL ORDER BY labour_code"),
                "taskCosts", taskCosts,
                "conditions", jdbc.queryForList("SELECT id, name FROM workshop_machine_conditions WHERE status='active' ORDER BY id"),
                "items", items
        );
    }

    @GetMapping("/machine-work-orders")
    public Map<String, Object> listMwos(@RequestParam(required = false) String status,
                                        @RequestParam(required = false) String search) {
        permissionService.require("MachineWorkOrder-index");
        StringBuilder sql = new StringBuilder(
                "SELECT mwo.*, vm.vendor_name FROM machine_work_orders mwo LEFT JOIN vendor_masters vm ON vm.id = mwo.vendor_id WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank()) {
            sql.append(" AND mwo.status = ?");
            params.add(status);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (mwo.mwo_no LIKE ? OR mwo.asset_code LIKE ? OR mwo.machine_tool LIKE ? OR mwo.reported_issue LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l));
        }
        sql.append(" ORDER BY mwo.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/machine-work-orders/export")
    public ResponseEntity<byte[]> exportMwos() {
        permissionService.require("MachineWorkOrder-index");
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT mwo_no, asset_code, machine_tool, maintenance_type, priority, scheduled_date, status, labour_cost, parts_cost, vendor_cost, other_cost, total_cost FROM machine_work_orders ORDER BY id DESC"
        );
        return exportService.toExcelFromMaps("machine-work-orders.xlsx", "Machine Work Orders",
                List.of("MWO No", "Asset Code", "Machine", "Type", "Priority", "Scheduled Date", "Status", "Labour Cost", "Parts Cost", "Vendor Cost", "Other Cost", "Total Cost"),
                List.of("mwo_no", "asset_code", "machine_tool", "maintenance_type", "priority", "scheduled_date", "status", "labour_cost", "parts_cost", "vendor_cost", "other_cost", "total_cost"),
                rows);
    }

    @GetMapping("/machine-work-orders-reports")
    public Map<String, Object> mwoReports(@RequestParam(required = false) Long workshop_machine_id,
                                          @RequestParam(required = false) String from_date,
                                          @RequestParam(required = false) String to_date,
                                          @RequestParam(required = false) String status,
                                          @RequestParam(required = false) String maintenance_type) {
        permissionService.require("MachineWorkOrder-index");
        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (workshop_machine_id != null) { where.append(" AND workshop_machine_id = ?"); params.add(workshop_machine_id); }
        if (from_date != null && !from_date.isBlank()) { where.append(" AND DATE(scheduled_date) >= ?"); params.add(from_date.trim()); }
        if (to_date != null && !to_date.isBlank()) { where.append(" AND DATE(scheduled_date) <= ?"); params.add(to_date.trim()); }
        if (status != null && !status.isBlank()) { where.append(" AND status = ?"); params.add(status.trim()); }
        if (maintenance_type != null && !maintenance_type.isBlank()) { where.append(" AND maintenance_type = ?"); params.add(maintenance_type.trim()); }

        List<Map<String, Object>> orders = jdbc.queryForList("SELECT * FROM machine_work_orders" + where + " ORDER BY id DESC", params.toArray());
        List<Map<String, Object>> costPerMachine = jdbc.queryForList(
                "SELECT workshop_machine_id, MAX(asset_code) AS asset_code, MAX(machine_tool) AS machine_tool, MAX(category) AS category, " +
                        "COUNT(*) AS orders_count, COALESCE(SUM(labour_cost),0) AS total_labour, COALESCE(SUM(parts_cost),0) AS total_parts, " +
                        "COALESCE(SUM(vendor_cost),0) AS total_vendor, COALESCE(SUM(other_cost),0) AS total_other, COALESCE(SUM(total_cost),0) AS grand_total_cost, " +
                        "COALESCE(SUM(downtime_minutes),0) AS total_downtime FROM machine_work_orders" + where + " GROUP BY workshop_machine_id ORDER BY grand_total_cost DESC",
                params.toArray()
        );
        List<Map<String, Object>> partsSummary = jdbc.queryForList(
                "SELECT p.item_name, MAX(p.oem_part_no) AS oem_part_no, MAX(p.uom) AS uom, COUNT(*) AS usage_count, " +
                        "COALESCE(SUM(p.qty),0) AS total_qty, COALESCE(AVG(p.rate),0) AS avg_rate, COALESCE(SUM(p.amount),0) AS total_amount " +
                        "FROM machine_work_order_parts p JOIN machine_work_orders mwo ON mwo.id = p.machine_work_order_id " +
                        "WHERE p.status='Issued'" + where.toString().replace(" WHERE 1=1", "").replace("workshop_machine_id", "mwo.workshop_machine_id").replace("scheduled_date", "mwo.scheduled_date").replace("status", "mwo.status").replace("maintenance_type", "mwo.maintenance_type") +
                        " GROUP BY p.item_name ORDER BY total_amount DESC",
                params.toArray()
        );
        List<Map<String, Object>> downtimeReport = jdbc.queryForList(
                "SELECT workshop_machine_id, MAX(asset_code) AS asset_code, MAX(machine_tool) AS machine_tool, maintenance_type, " +
                        "COUNT(*) AS total_runs, COALESCE(SUM(downtime_minutes),0) AS total_downtime_mins, COALESCE(AVG(downtime_minutes),0) AS avg_downtime_mins " +
                        "FROM machine_work_orders" + where + " GROUP BY workshop_machine_id, maintenance_type ORDER BY total_downtime_mins DESC",
                params.toArray()
        );

        BigDecimal totalCost = BigDecimal.ZERO, sumLabour = BigDecimal.ZERO, sumParts = BigDecimal.ZERO, sumVendor = BigDecimal.ZERO, sumOther = BigDecimal.ZERO;
        long sumDowntime = 0;
        for (Map<String, Object> c : costPerMachine) {
            totalCost = totalCost.add(dec(c.get("grand_total_cost"), BigDecimal.ZERO));
            sumLabour = sumLabour.add(dec(c.get("total_labour"), BigDecimal.ZERO));
            sumParts = sumParts.add(dec(c.get("total_parts"), BigDecimal.ZERO));
            sumVendor = sumVendor.add(dec(c.get("total_vendor"), BigDecimal.ZERO));
            sumOther = sumOther.add(dec(c.get("total_other"), BigDecimal.ZERO));
            sumDowntime += c.get("total_downtime") instanceof Number n ? n.longValue() : 0;
        }
        return Map.of(
                "data", orders,
                "costPerMachine", costPerMachine,
                "partsSummary", partsSummary,
                "downtimeReport", downtimeReport,
                "machines", jdbc.queryForList("SELECT id, asset_code, machine_tool FROM workshop_machines ORDER BY asset_code"),
                "summary", Map.of(
                        "total", orders.size(), "total_cost", totalCost, "total_labour", sumLabour,
                        "total_parts", sumParts, "total_vendor", sumVendor, "total_other", sumOther, "total_downtime", sumDowntime
                )
        );
    }

    @GetMapping("/machine-work-orders-reports/export")
    public ResponseEntity<byte[]> exportMwoReports() {
        return exportMwos();
    }

    @GetMapping("/machine-work-orders/{id}")
    public Map<String, Object> getMwo(@PathVariable Long id) {
        permissionService.require("MachineWorkOrder-index");
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders")
    @Transactional
    public Map<String, Object> createMwo(@RequestBody Map<String, Object> body) {
        permissionService.require("MachineWorkOrder-create");
        Long machineId = Long.parseLong(String.valueOf(body.get("workshop_machine_id")));
        Map<String, Object> machine = jdbc.queryForMap("SELECT * FROM workshop_machines WHERE id = ?", machineId);
        String mwoNo = numberSeriesService.nextNumber("machine_work_orders", "mwo_no", "MWO", LocalDate.now(), 4);
        AdminUserDetails user = permissionService.currentUser();

        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO machine_work_orders (mwo_no, workshop_machine_id, asset_code, machine_tool, category, make, model, location, maintenance_type, priority, reported_issue, scheduled_date, serviced_by_type, vendor_id, status, created_by, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, mwoNo);
            ps.setLong(2, machineId);
            ps.setString(3, Objects.toString(machine.get("asset_code"), ""));
            ps.setString(4, Objects.toString(machine.get("machine_tool"), ""));
            ps.setString(5, Objects.toString(machine.get("category"), ""));
            ps.setString(6, Objects.toString(machine.get("make"), ""));
            ps.setString(7, Objects.toString(machine.get("model"), ""));
            ps.setString(8, Objects.toString(machine.get("location"), ""));
            ps.setString(9, str(body.getOrDefault("maintenance_type", "Preventive")));
            ps.setString(10, str(body.getOrDefault("priority", "Medium")));
            ps.setString(11, str(body.get("reported_issue")));
            ps.setObject(12, nullBlank(body.getOrDefault("scheduled_date", LocalDate.now().toString())));
            ps.setString(13, str(body.getOrDefault("serviced_by_type", "in_house")));
            ps.setObject(14, numOrNull(body.get("vendor_id")));
            ps.setObject(15, user != null ? user.getId() : null);
            return ps;
        }, kh);
        Long mwoId = kh.getKey().longValue();
        logTimeline(mwoId, "Machine Work Order " + mwoNo + " created.", "Draft");
        auditLogService.log("App\\Models\\MachineWorkOrder", mwoId, "created", "Created MWO " + mwoNo, null, body);
        return loadFullMwo(mwoId);
    }

    @PutMapping("/machine-work-orders/{id}")
    @Transactional
    public Map<String, Object> updateMwo(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("MachineWorkOrder-edit");
        loadFullMwo(id);
        jdbc.update(
                "UPDATE machine_work_orders SET maintenance_type=?, priority=?, reported_issue=?, scheduled_date=?, serviced_by_type=?, vendor_id=?, work_done=?, vendor_cost=COALESCE(?, vendor_cost), updated_at=NOW() WHERE id=?",
                str(body.getOrDefault("maintenance_type", "Preventive")), str(body.getOrDefault("priority", "Medium")),
                str(body.get("reported_issue")), nullBlank(body.get("scheduled_date")),
                str(body.getOrDefault("serviced_by_type", "in_house")), numOrNull(body.get("vendor_id")),
                str(body.get("work_done")), body.get("vendor_cost") != null ? dec(body.get("vendor_cost"), BigDecimal.ZERO) : null, id
        );
        recalculateMwoCosts(id);
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/approve")
    @Transactional
    public Map<String, Object> approveMwo(@PathVariable Long id) {
        return transitionMwoStatus(id, "Approved", "Work Order Approved", false);
    }

    @PostMapping("/machine-work-orders/{id}/start")
    @Transactional
    public Map<String, Object> startMwo(@PathVariable Long id) {
        Map<String, Object> mwo = loadFullMwo(id);
        jdbc.update("UPDATE machine_work_orders SET status='In Progress', started_at=COALESCE(started_at, NOW()), updated_at=NOW() WHERE id=?", id);
        jdbc.update("UPDATE workshop_machines SET previous_condition=`condition`, `condition`='Under Maintenance', maintenance_status='In Progress', updated_at=NOW() WHERE id=?",
                mwo.get("workshop_machine_id"));
        logTimeline(id, "Work Order Started", "In Progress");
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/hold")
    @Transactional
    public Map<String, Object> holdMwo(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        String remark = body != null ? str(body.get("status_remark")) : "";
        jdbc.update("UPDATE machine_work_orders SET status='On Hold', status_remark=?, updated_at=NOW() WHERE id=?", remark, id);
        logTimeline(id, "Work Order placed On Hold" + (remark.isEmpty() ? "" : ": " + remark), "On Hold");
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/resume")
    @Transactional
    public Map<String, Object> resumeMwo(@PathVariable Long id) {
        return transitionMwoStatus(id, "In Progress", "Work Order Resumed", false);
    }

    @PostMapping("/machine-work-orders/{id}/send-to-qc")
    @Transactional
    public Map<String, Object> sendToQcMwo(@PathVariable Long id) {
        Integer qcCnt = jdbc.queryForObject("SELECT COUNT(*) FROM machine_work_order_qc WHERE machine_work_order_id = ?", Integer.class, id);
        if (qcCnt == null || qcCnt == 0) {
            for (String cp : List.of("Machine guards and safety interlocks checked", "Trial run vibration & noise normal", "Work area cleaned & tools returned", "Calibration / alignment verified")) {
                jdbc.update("INSERT INTO machine_work_order_qc (machine_work_order_id, check_point, status, created_at, updated_at) VALUES (?, ?, '', NOW(), NOW())", id, cp);
            }
        }
        return transitionMwoStatus(id, "QC Pending", "Sent to Quality Check", false);
    }

    @PostMapping("/machine-work-orders/{id}/return-to-in-progress")
    @Transactional
    public Map<String, Object> returnToInProgressMwo(@PathVariable Long id) {
        return transitionMwoStatus(id, "In Progress", "Returned to In Progress from QC", false);
    }

    @PostMapping("/machine-work-orders/{id}/complete")
    @Transactional
    public Map<String, Object> completeMwo(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        permissionService.requireAny("MachineWorkOrder-edit", "MachineWorkOrder-action");
        Map<String, Object> mwo = loadFullMwo(id);
        AdminUserDetails user = permissionService.currentUser();
        jdbc.update("UPDATE machine_work_orders SET status='Completed', ended_at=NOW(), work_done=COALESCE(?, work_done), completed_by=?, updated_at=NOW() WHERE id=?",
                body != null ? nullBlank(body.get("work_done")) : null, user != null ? user.getId() : null, id);
        jdbc.update("UPDATE workshop_machines SET `condition`='Running', maintenance_status='OK', last_maintenance=CURDATE(), next_due=DATE_ADD(CURDATE(), INTERVAL COALESCE(frequency_days, 90) DAY), updated_at=NOW() WHERE id=?",
                mwo.get("workshop_machine_id"));
        recalculateMwoCosts(id);
        logTimeline(id, "Machine Work Order Completed", "Completed");
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/vendor-maintenance-complete")
    @Transactional
    public Map<String, Object> completeVendorMwo(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        permissionService.requireAny("MachineWorkOrder-edit", "MachineWorkOrder-action");
        Map<String, Object> mwo = loadFullMwo(id);
        BigDecimal totalVendorCost = BigDecimal.ZERO;
        if (body != null && body.get("task_items") instanceof List<?> taskItems) {
            for (Object o : taskItems) {
                if (o instanceof Map<?, ?> tm && !str(tm.get("task_name")).isEmpty()) {
                    BigDecimal amt = dec(tm.get("amount"), BigDecimal.ZERO);
                    totalVendorCost = totalVendorCost.add(amt);
                    jdbc.update("INSERT INTO machine_work_order_tasks (machine_work_order_id, task_name, labour_cost, status, created_at, updated_at) VALUES (?, ?, ?, 'Completed', NOW(), NOW())",
                            id, str(tm.get("task_name")), amt);
                }
            }
        }
        if (body != null && body.get("part_items") instanceof List<?> partItems) {
            for (Object o : partItems) {
                if (o instanceof Map<?, ?> pm && !str(pm.get("part_name")).isEmpty()) {
                    BigDecimal amt = dec(pm.get("amount"), BigDecimal.ZERO);
                    totalVendorCost = totalVendorCost.add(amt);
                    jdbc.update("INSERT INTO machine_work_order_parts (machine_work_order_id, item_name, qty, rate, amount, status, created_at, updated_at) VALUES (?, ?, 1, ?, ?, 'Issued', NOW(), NOW())",
                            id, str(pm.get("part_name")), amt, amt);
                }
            }
        }
        BigDecimal explicitVendor = (body != null && body.get("vendor_cost") != null) ? dec(body.get("vendor_cost"), totalVendorCost) : totalVendorCost;
        jdbc.update("UPDATE machine_work_orders SET status='Completed', vendor_completed_at=NOW(), ended_at=NOW(), vendor_completion_remark=?, vendor_cost=?, updated_at=NOW() WHERE id=?",
                body != null ? str(body.get("vendor_completion_remark")) : "", explicitVendor, id);
        jdbc.update("UPDATE workshop_machines SET `condition`='Running', maintenance_status='OK', last_maintenance=CURDATE(), next_due=DATE_ADD(CURDATE(), INTERVAL COALESCE(frequency_days, 90) DAY), updated_at=NOW() WHERE id=?",
                mwo.get("workshop_machine_id"));
        recalculateMwoCosts(id);
        logTimeline(id, "Vendor Maintenance Completed", "Completed");
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/cancel")
    @Transactional
    public Map<String, Object> cancelMwo(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        Map<String, Object> mwo = loadFullMwo(id);
        String remark = body != null ? str(body.get("status_remark")) : "";
        jdbc.update("UPDATE machine_work_orders SET status='Cancelled', status_remark=?, updated_at=NOW() WHERE id=?", remark, id);
        jdbc.update("UPDATE workshop_machines SET `condition`=COALESCE(previous_condition, 'Running'), updated_at=NOW() WHERE id=?",
                mwo.get("workshop_machine_id"));
        logTimeline(id, "Machine Work Order Cancelled", "Cancelled");
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/close-with-condition")
    @Transactional
    public Map<String, Object> closeWithConditionMwo(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Map<String, Object> mwo = loadFullMwo(id);
        String cond = reqStr(body, "machine_condition", "Machine condition is required.");
        String remark = str(body.get("status_remark"));
        jdbc.update("UPDATE machine_work_orders SET status='Closed with Condition', ended_at=NOW(), status_remark=?, updated_at=NOW() WHERE id=?", remark, id);
        jdbc.update("UPDATE workshop_machines SET `condition`=?, updated_at=NOW() WHERE id=?", cond, mwo.get("workshop_machine_id"));
        recalculateMwoCosts(id);
        logTimeline(id, "Closed with Condition (" + cond + ")", "Closed with Condition");
        return loadFullMwo(id);
    }

    // ===================== TASKS =====================

    @PostMapping("/machine-work-orders/{id}/tasks")
    @Transactional
    public Map<String, Object> addMwoTask(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("MachineWorkOrder-edit");
        Long leadId = numOrNull(body.get("lead_mechanic_id")) instanceof Number n ? n.longValue() : null;
        Long helperId = numOrNull(body.get("helper_mechanic_id")) instanceof Number n ? n.longValue() : null;
        String leadName = str(body.get("lead_mechanic"));
        String helperName = str(body.get("helper_mechanic"));
        if (leadId != null && leadName.isEmpty()) leadName = jdbc.queryForList("SELECT name FROM mechanic_masters WHERE id=?", String.class, leadId).stream().findFirst().orElse("");
        if (helperId != null && helperName.isEmpty()) helperName = jdbc.queryForList("SELECT name FROM mechanic_masters WHERE id=?", String.class, helperId).stream().findFirst().orElse("");

        String labourCode = str(body.get("labour_code"));
        BigDecimal labourCost = dec(body.get("labour_cost"), BigDecimal.ZERO);
        if (labourCost.compareTo(BigDecimal.ZERO) == 0 && !labourCode.isEmpty()) {
            labourCost = jdbc.queryForList("SELECT cm.cost FROM cost_masters cm JOIN labour_task_masters ltm ON ltm.id=cm.labour_task_master_id WHERE ltm.labour_code=? LIMIT 1", BigDecimal.class, labourCode)
                    .stream().findFirst().orElse(BigDecimal.ZERO);
        }

        String finalLead = leadName;
        String finalHelper = helperName;
        BigDecimal finalCost = labourCost;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO machine_work_order_tasks (machine_work_order_id, labour_task_master_id, task_name, labour_code, std_hrs, lead_mechanic_id, lead_mechanic, helper_mechanic_id, helper_mechanic, labour_cost, status, remarks, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, id);
            ps.setObject(2, numOrNull(body.get("labour_task_master_id")));
            ps.setString(3, reqStr(body, "task_name", "Task name is required."));
            ps.setString(4, labourCode);
            ps.setBigDecimal(5, dec(body.get("std_hrs"), BigDecimal.ONE));
            ps.setObject(6, leadId);
            ps.setString(7, finalLead);
            ps.setObject(8, helperId);
            ps.setString(9, finalHelper);
            ps.setBigDecimal(10, finalCost);
            ps.setString(11, str(body.get("remarks")));
            return ps;
        }, kh);
        recalculateMwoCosts(id);
        return loadFullMwo(id);
    }

    @DeleteMapping("/machine-work-orders/{id}/tasks/{taskId}")
    @Transactional
    public Map<String, Object> deleteMwoTask(@PathVariable Long id, @PathVariable Long taskId) {
        permissionService.require("MachineWorkOrder-edit");
        jdbc.update("DELETE FROM machine_work_order_tasks WHERE id=? AND machine_work_order_id=?", taskId, id);
        recalculateMwoCosts(id);
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/tasks/{taskId}/start")
    @Transactional
    public Map<String, Object> startMwoTask(@PathVariable Long id, @PathVariable Long taskId) {
        Map<String, Object> t = jdbc.queryForMap("SELECT * FROM machine_work_order_tasks WHERE id=? AND machine_work_order_id=?", taskId, id);
        jdbc.update("UPDATE machine_work_order_tasks SET status='In Progress', started_at=COALESCE(started_at, NOW()), updated_at=NOW() WHERE id=?", taskId);
        if (t.get("lead_mechanic_id") != null) {
            jdbc.update("INSERT INTO task_timer_logs (task_type, task_id, place_type, place_id, mechanic_id, mechanic_name, role, started_at, source, created_at, updated_at) VALUES ('machine_work_order', ?, 'machine_work_order', ?, ?, ?, 'lead', NOW(), 'web', NOW(), NOW())",
                    taskId, id, t.get("lead_mechanic_id"), t.get("lead_mechanic"));
        }
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/tasks/{taskId}/stop")
    @Transactional
    public Map<String, Object> stopMwoTask(@PathVariable Long id, @PathVariable Long taskId) {
        return stopOrEndMwoTask(id, taskId, false);
    }

    @PostMapping("/machine-work-orders/{id}/tasks/{taskId}/end")
    @Transactional
    public Map<String, Object> endMwoTask(@PathVariable Long id, @PathVariable Long taskId) {
        return stopOrEndMwoTask(id, taskId, true);
    }

    @PostMapping("/machine-work-orders/tasks/{taskId}/force-stop")
    @Transactional
    public Map<String, Object> forceStopMwoTask(@PathVariable Long taskId) {
        Map<String, Object> t = jdbc.queryForMap("SELECT machine_work_order_id FROM machine_work_order_tasks WHERE id=?", taskId);
        return stopOrEndMwoTask(((Number) t.get("machine_work_order_id")).longValue(), taskId, false);
    }

    private Map<String, Object> stopOrEndMwoTask(Long mwoId, Long taskId, boolean end) {
        Map<String, Object> t = jdbc.queryForMap("SELECT * FROM machine_work_order_tasks WHERE id=? AND machine_work_order_id=?", taskId, mwoId);
        List<Map<String, Object>> logs = jdbc.queryForList("SELECT started_at FROM task_timer_logs WHERE task_type='machine_work_order' AND task_id=? AND ended_at IS NULL", taskId);
        double secs = 0.0;
        LocalDateTime now = LocalDateTime.now();
        for (Map<String, Object> l : logs) {
            if (l.get("started_at") instanceof Timestamp ts) secs = Math.max(secs, Duration.between(ts.toLocalDateTime(), now).getSeconds());
        }
        jdbc.update("UPDATE task_timer_logs SET ended_at=NOW(), updated_at=NOW() WHERE task_type='machine_work_order' AND task_id=? AND ended_at IS NULL", taskId);
        BigDecimal totalHrs = dec(t.get("actual_hrs"), BigDecimal.ZERO).add(BigDecimal.valueOf(secs / 3600.0)).setScale(4, RoundingMode.HALF_UP);
        jdbc.update("UPDATE machine_work_order_tasks SET status=?, actual_hrs=?, ended_at=CASE WHEN ? THEN NOW() ELSE ended_at END, updated_at=NOW() WHERE id=?",
                end ? "Completed" : "On Hold", totalHrs, end, taskId);
        recalculateMwoCosts(mwoId);
        return loadFullMwo(mwoId);
    }

    // ===================== PARTS, EXPENSES, QC =====================

    @PostMapping("/machine-work-orders/{id}/parts")
    @Transactional
    public Map<String, Object> addMwoPart(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("MachineWorkOrder-edit");
        Long itemId = Long.parseLong(String.valueOf(body.get("item_id")));
        Map<String, Object> item = jdbc.queryForMap("SELECT * FROM item_masters WHERE id = ?", itemId);
        BigDecimal qty = dec(body.get("qty"), BigDecimal.ONE);
        BigDecimal rate = dec(item.get("std_purchase_rate"), BigDecimal.ZERO);
        BigDecimal gst = dec(item.get("gst_percentage"), BigDecimal.ZERO);
        BigDecimal amount = rate.multiply(qty).multiply(BigDecimal.ONE.add(gst.divide(new BigDecimal("100"), 6, RoundingMode.HALF_UP))).setScale(2, RoundingMode.HALF_UP);
        AdminUserDetails user = permissionService.currentUser();

        jdbc.update(
                "INSERT INTO machine_work_order_parts (machine_work_order_id, item_id, item_name, oem_part_no, qty, uom, rate, gst_percent, amount, status, requested_by_name, requested_at, remarks, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, NOW(), ?, NOW(), NOW())",
                id, itemId, item.get("item_name"), item.get("oem_part_no"), qty, item.get("uom"), rate, gst, amount,
                user != null ? user.getName() : "Admin", str(body.get("remarks"))
        );
        recalculateMwoCosts(id);
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/parts/{partId}/issue")
    @Transactional
    public Map<String, Object> issueMwoPart(@PathVariable Long id, @PathVariable Long partId) {
        permissionService.require("MachineWorkOrder-edit");
        Map<String, Object> mwo = jdbc.queryForMap("SELECT mwo_no FROM machine_work_orders WHERE id = ?", id);
        Map<String, Object> part = jdbc.queryForMap("SELECT * FROM machine_work_order_parts WHERE id=? AND machine_work_order_id=?", partId, id);
        if ("Issued".equalsIgnoreCase(Objects.toString(part.get("status"), ""))) {
            throw ApiException.badRequest("Part already issued.");
        }
        AdminUserDetails user = permissionService.currentUser();
        stockLedgerService.recordTransaction(
                "machine_work_order", id, Objects.toString(mwo.get("mwo_no"), ""),
                "Machine Work Order Issue", LocalDate.now(), ((Number) part.get("item_id")).longValue(),
                "deduct", dec(part.get("qty"), BigDecimal.ONE), "new", null,
                "Issued to MWO " + mwo.get("mwo_no"), user != null ? user.getId() : null, 1, 1
        );
        jdbc.update("UPDATE machine_work_order_parts SET status='Issued', issued_by_name=?, issued_at=NOW(), updated_at=NOW() WHERE id=?",
                user != null ? user.getName() : "Admin", partId);
        recalculateMwoCosts(id);
        logTimeline(id, "Issued " + part.get("qty") + " x " + part.get("item_name"), Objects.toString(mwo.get("status"), "In Progress"));
        return loadFullMwo(id);
    }

    @DeleteMapping("/machine-work-orders/{id}/parts/{partId}")
    @Transactional
    public Map<String, Object> deleteMwoPart(@PathVariable Long id, @PathVariable Long partId) {
        permissionService.require("MachineWorkOrder-edit");
        jdbc.update("DELETE FROM machine_work_order_parts WHERE id=? AND machine_work_order_id=? AND status <> 'Issued'", partId, id);
        recalculateMwoCosts(id);
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/expenses")
    @Transactional
    public Map<String, Object> addMwoExpense(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("MachineWorkOrder-edit");
        jdbc.update(
                "INSERT INTO machine_work_order_expenses (machine_work_order_id, expense_type, description, bill_no, bill_date, amount, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())",
                id, reqStr(body, "expense_type", "Expense type is required."), str(body.get("description")),
                str(body.get("bill_no")), nullBlank(body.get("bill_date")), dec(body.get("amount"), BigDecimal.ZERO)
        );
        recalculateMwoCosts(id);
        return loadFullMwo(id);
    }

    @DeleteMapping("/machine-work-orders/{id}/expenses/{expenseId}")
    @Transactional
    public Map<String, Object> deleteMwoExpense(@PathVariable Long id, @PathVariable Long expenseId) {
        permissionService.require("MachineWorkOrder-edit");
        jdbc.update("DELETE FROM machine_work_order_expenses WHERE id=? AND machine_work_order_id=?", expenseId, id);
        recalculateMwoCosts(id);
        return loadFullMwo(id);
    }

    @PostMapping("/machine-work-orders/{id}/qc")
    @Transactional
    public Map<String, Object> updateMwoQc(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("MachineWorkOrder-edit");
        AdminUserDetails user = permissionService.currentUser();
        Long uid = user != null ? user.getId() : null;
        String uname = user != null ? user.getName() : "Admin";
        if (body.get("items") instanceof List<?> items) {
            for (Object obj : items) {
                if (obj instanceof Map<?, ?> m) {
                    Long qid = Long.parseLong(String.valueOf(m.get("id")));
                    jdbc.update("UPDATE machine_work_order_qc SET status=?, remarks=?, marked_by=?, marked_by_name=?, marked_at=NOW(), updated_at=NOW() WHERE id=? AND machine_work_order_id=?",
                            str(m.get("status")), str(m.get("remarks")), uid, uname, qid, id);
                }
            }
        } else {
            jdbc.update(
                    "INSERT INTO machine_work_order_qc (machine_work_order_id, check_point, status, remarks, marked_by, marked_by_name, marked_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW(), NOW())",
                    id, reqStr(body, "check_point", "Check point is required."), str(body.getOrDefault("status", "ok")),
                    str(body.get("remarks")), uid, uname
            );
        }
        return loadFullMwo(id);
    }

    @GetMapping("/machine-work-orders/{id}/download-bill")
    public ResponseEntity<byte[]> downloadMwoBill(@PathVariable Long id) {
        permissionService.require("MachineWorkOrder-index");
        Map<String, Object> mwo = loadFullMwo(id);
        Map<String, String> meta = new LinkedHashMap<>();
        meta.put("MWO No", Objects.toString(mwo.get("mwo_no"), ""));
        meta.put("Machine", mwo.get("asset_code") + " - " + mwo.get("machine_tool"));
        meta.put("Type / Priority", mwo.get("maintenance_type") + " / " + mwo.get("priority"));
        meta.put("Status", Objects.toString(mwo.get("status"), ""));

        List<List<String>> rows = new ArrayList<>();
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> tasks = (List<Map<String, Object>>) mwo.get("tasks");
        for (Map<String, Object> t : tasks) {
            rows.add(List.of("Task: " + t.get("task_name"), String.valueOf(t.getOrDefault("actual_hrs", t.get("std_hrs"))),
                    "-", "0", String.valueOf(t.getOrDefault("labour_cost", "0.00"))));
        }
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> parts = (List<Map<String, Object>>) mwo.get("parts");
        for (Map<String, Object> p : parts) {
            rows.add(List.of("Part: " + p.get("item_name"), String.valueOf(p.get("qty")),
                    String.valueOf(p.get("rate")), String.valueOf(p.get("gst_percent")) + "%",
                    String.valueOf(p.get("amount"))));
        }
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> exps = (List<Map<String, Object>>) mwo.get("expenses");
        for (Map<String, Object> ex : exps) {
            rows.add(List.of("Expense: " + ex.get("expense_type"), "1", "-", "0", String.valueOf(ex.get("amount"))));
        }

        Map<String, String> totals = new LinkedHashMap<>();
        totals.put("Labour Cost", "INR " + mwo.get("labour_cost"));
        totals.put("Parts Cost", "INR " + mwo.get("parts_cost"));
        totals.put("Vendor Cost", "INR " + mwo.get("vendor_cost"));
        totals.put("Other Expenses", "INR " + mwo.get("other_cost"));
        totals.put("Total Cost", "INR " + mwo.get("total_cost"));

        return exportService.toBillPdf("mwo-" + mwo.get("mwo_no") + ".pdf", "Service Management System",
                "Machine Work Order Cost Summary", meta,
                List.of("Item", "Qty / Hrs", "Rate", "Tax", "Amount (INR)"), rows, totals);
    }

    private Map<String, Object> loadFullMwo(Long id) {
        Map<String, Object> mwo = jdbc.queryForList(
                "SELECT mwo.*, vm.vendor_name FROM machine_work_orders mwo LEFT JOIN vendor_masters vm ON vm.id = mwo.vendor_id WHERE mwo.id = ?", id
        ).stream().findFirst().orElseThrow(() -> ApiException.notFound("Machine Work Order not found."));
        mwo.put("tasks", jdbc.queryForList("SELECT * FROM machine_work_order_tasks WHERE machine_work_order_id = ? ORDER BY id ASC", id));
        List<Map<String, Object>> parts = jdbc.queryForList("SELECT * FROM machine_work_order_parts WHERE machine_work_order_id = ? ORDER BY id ASC", id);
        Map<Long, BigDecimal> stockMap = stockLedgerService.currentNewQtyMap();
        for (Map<String, Object> p : parts) {
            Object iid = p.get("item_id");
            p.put("in_stock", iid instanceof Number n ? stockMap.getOrDefault(n.longValue(), BigDecimal.ZERO) : BigDecimal.ZERO);
        }
        mwo.put("parts", parts);
        mwo.put("expenses", jdbc.queryForList("SELECT * FROM machine_work_order_expenses WHERE machine_work_order_id = ? ORDER BY id ASC", id));
        mwo.put("qc", jdbc.queryForList("SELECT * FROM machine_work_order_qc WHERE machine_work_order_id = ? ORDER BY id ASC", id));
        mwo.put("timelines", jdbc.queryForList("SELECT * FROM machine_work_order_timelines WHERE machine_work_order_id = ? ORDER BY id DESC", id));
        return mwo;
    }

    private void recalculateMwoCosts(Long mwoId) {
        BigDecimal labour = jdbc.queryForObject("SELECT COALESCE(SUM(labour_cost), 0) FROM machine_work_order_tasks WHERE machine_work_order_id = ?", BigDecimal.class, mwoId);
        BigDecimal parts = jdbc.queryForObject("SELECT COALESCE(SUM(amount), 0) FROM machine_work_order_parts WHERE machine_work_order_id = ? AND status = 'Issued'", BigDecimal.class, mwoId);
        BigDecimal other = jdbc.queryForObject("SELECT COALESCE(SUM(amount), 0) FROM machine_work_order_expenses WHERE machine_work_order_id = ?", BigDecimal.class, mwoId);
        BigDecimal vendor = jdbc.queryForObject("SELECT COALESCE(vendor_cost, 0) FROM machine_work_orders WHERE id = ?", BigDecimal.class, mwoId);
        BigDecimal total = (labour != null ? labour : BigDecimal.ZERO)
                .add(parts != null ? parts : BigDecimal.ZERO)
                .add(other != null ? other : BigDecimal.ZERO)
                .add(vendor != null ? vendor : BigDecimal.ZERO);
        jdbc.update("UPDATE machine_work_orders SET labour_cost=?, parts_cost=?, other_cost=?, total_cost=?, updated_at=NOW() WHERE id=?",
                labour, parts, other, total, mwoId);
    }

    private Map<String, Object> transitionMwoStatus(Long id, String status, String event, boolean setEnded) {
        permissionService.requireAny("MachineWorkOrder-edit", "MachineWorkOrder-action");
        jdbc.update("UPDATE machine_work_orders SET status=?, ended_at=CASE WHEN ? THEN NOW() ELSE ended_at END, updated_at=NOW() WHERE id=?", status, setEnded, id);
        logTimeline(id, event, status);
        return loadFullMwo(id);
    }

    private void logTimeline(Long mwoId, String text, String status) {
        AdminUserDetails user = permissionService.currentUser();
        jdbc.update("INSERT INTO machine_work_order_timelines (machine_work_order_id, event_text, status, logged_by, logged_by_name, logged_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(), NOW(), NOW())",
                mwoId, text, status, user != null ? user.getId() : null, user != null ? user.getName() : "Admin");
    }

    private String reqStr(Map<String, Object> body, String key, String msg) {
        String v = str(body.get(key));
        if (v.isEmpty()) throw ApiException.unprocessable(key, msg);
        return v;
    }
    private String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }
    private String nullBlank(Object o) { String s = str(o); return s.isEmpty() ? null : s; }
    private Object numOrNull(Object o) {
        String s = str(o);
        if (s.isEmpty()) return null;
        try { return Long.parseLong(s); } catch (Exception e) { return null; }
    }
    private BigDecimal dec(Object o, BigDecimal def) {
        String s = str(o);
        if (s.isEmpty()) return def;
        try { return new BigDecimal(s); } catch (Exception e) { return def; }
    }
}
