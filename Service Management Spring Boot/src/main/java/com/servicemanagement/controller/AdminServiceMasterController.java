package com.servicemanagement.controller;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.AuditLogService;
import com.servicemanagement.common.ExportService;
import com.servicemanagement.common.NumberSeriesService;
import com.servicemanagement.security.PermissionService;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminServiceMasterController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final AuditLogService auditLogService;
    private final ExportService exportService;
    private final NumberSeriesService numberSeriesService;
    private final PasswordEncoder passwordEncoder;

    public AdminServiceMasterController(JdbcTemplate jdbc, PermissionService permissionService, AuditLogService auditLogService, ExportService exportService, NumberSeriesService numberSeriesService, PasswordEncoder passwordEncoder) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.auditLogService = auditLogService;
        this.exportService = exportService;
        this.numberSeriesService = numberSeriesService;
        this.passwordEncoder = passwordEncoder;
    }

    // ===================== MECHANIC SKILL MASTER =====================

    @GetMapping("/mechanic-skill-masters")
    public Map<String, Object> listMechanicSkills(@RequestParam(required = false) String search) {
        permissionService.require("MechanicSkillMaster-index");
        String sql = "SELECT * FROM mechanic_skill_masters WHERE 1=1"
                + (search != null && !search.isBlank() ? " AND skill_name LIKE ?" : "")
                + " ORDER BY skill_name ASC";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        return Map.of("data", data);
    }

    @GetMapping("/mechanic-skill-masters/export")
    public ResponseEntity<byte[]> exportMechanicSkills() {
        permissionService.require("MechanicSkillMaster-index");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT id, skill_name, remark, status FROM mechanic_skill_masters ORDER BY skill_name");
        return exportService.toExcelFromMaps("mechanic-skills.xlsx", "Mechanic Skills",
                List.of("ID", "Skill Name", "Remark", "Status"), List.of("id", "skill_name", "remark", "status"), rows);
    }

    @PostMapping("/mechanic-skill-masters")
    public Map<String, Object> createMechanicSkill(@RequestBody Map<String, Object> body) {
        permissionService.require("MechanicSkillMaster-create");
        String name = reqStr(body, "skill_name", "Skill name is required.");
        jdbc.update("INSERT INTO mechanic_skill_masters (skill_name, remark, status, created_at, updated_at) VALUES (?, ?, 'active', NOW(), NOW())",
                name, str(body.get("remark")));
        return Map.of("message", "Mechanic skill created.");
    }

    @PutMapping("/mechanic-skill-masters/{id}")
    public Map<String, Object> updateMechanicSkill(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("MechanicSkillMaster-edit");
        jdbc.update("UPDATE mechanic_skill_masters SET skill_name=?, remark=?, updated_at=NOW() WHERE id=?",
                reqStr(body, "skill_name", "Skill name is required."), str(body.get("remark")), id);
        return Map.of("message", "Mechanic skill updated.");
    }

    @PostMapping("/mechanic-skill-masters/{id}/activate")
    public Map<String, Object> activateSkill(@PathVariable Long id) {
        permissionService.requireAny("MechanicSkillMaster-activate", "MechanicSkillMaster-action");
        jdbc.update("UPDATE mechanic_skill_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Skill activated.");
    }

    @PostMapping("/mechanic-skill-masters/{id}/inactivate")
    public Map<String, Object> inactivateSkill(@PathVariable Long id) {
        permissionService.requireAny("MechanicSkillMaster-inactivate", "MechanicSkillMaster-action");
        jdbc.update("UPDATE mechanic_skill_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Skill inactivated.");
    }

    @DeleteMapping("/mechanic-skill-masters/{id}")
    public Map<String, Object> deleteSkill(@PathVariable Long id) {
        permissionService.require("MechanicSkillMaster-delete");
        jdbc.update("DELETE FROM mechanic_skill_masters WHERE id=?", id);
        return Map.of("message", "Skill deleted.");
    }

    // ===================== MECHANIC MASTER =====================

    @GetMapping("/mechanic-masters/lookups")
    public Map<String, Object> mechanicLookups() {
        return Map.of(
                "skills", jdbc.queryForList("SELECT id, skill_name FROM mechanic_skill_masters WHERE status='active' ORDER BY skill_name"),
                "shifts", jdbc.queryForList("SELECT id, shift_name, start_time, end_time FROM shift_masters WHERE status='active' ORDER BY id"),
                "fleetOwners", jdbc.queryForList("SELECT id, fleet_owner_name FROM fleet_owner_masters WHERE status='active' ORDER BY fleet_owner_name")
        );
    }

    @GetMapping("/mechanic-masters")
    public Map<String, Object> listMechanics(@RequestParam(required = false) String search,
                                             @RequestParam(required = false) String status) {
        permissionService.require("MechanicMaster-index");
        StringBuilder sql = new StringBuilder("SELECT id, mechanic_id, fleet_owner_id, name, designation, primary_skill, specialisation, experience_years, shift, mobile, app_login_id, remark, status, created_at FROM mechanic_masters WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (name LIKE ? OR mechanic_id LIKE ? OR mobile LIKE ? OR primary_skill LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l));
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND status = ?");
            params.add(status);
        }
        sql.append(" ORDER BY id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/mechanic-masters/export")
    public ResponseEntity<byte[]> exportMechanics() {
        permissionService.require("MechanicMaster-index");
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT mechanic_id, name, designation, primary_skill, specialisation, experience_years, shift, mobile, status FROM mechanic_masters ORDER BY id DESC"
        );
        return exportService.toExcelFromMaps("mechanics.xlsx", "Mechanics",
                List.of("Mechanic ID", "Name", "Designation", "Primary Skill", "Specialisation", "Experience (Yrs)", "Shift", "Mobile", "Status"),
                List.of("mechanic_id", "name", "designation", "primary_skill", "specialisation", "experience_years", "shift", "mobile", "status"),
                rows);
    }

    @GetMapping("/mechanic-masters/{id}")
    public Map<String, Object> getMechanic(@PathVariable Long id) {
        permissionService.requireAny("MechanicMaster-index", "MechanicMaster-edit");
        return jdbc.queryForList(
                "SELECT id, mechanic_id, fleet_owner_id, name, designation, primary_skill, specialisation, experience_years, shift, mobile, app_login_id, remark, status, created_at FROM mechanic_masters WHERE id = ?",
                id
        ).stream().findFirst().orElseThrow(() -> ApiException.notFound("Mechanic not found."));
    }

    @PostMapping("/mechanic-masters")
    public Map<String, Object> createMechanic(@RequestBody Map<String, Object> body) {
        permissionService.require("MechanicMaster-create");
        String name = reqStr(body, "name", "Mechanic name is required.");
        String mobile = reqStr(body, "mobile", "Mobile number is required.");
        String mechId = str(body.get("mechanic_id"));
        if (mechId.isEmpty()) mechId = numberSeriesService.nextSimpleCode("mechanic_masters", "mechanic_id", "MECH-", 4);
        String pw = str(body.get("password"));
        String encodedPw = !pw.isEmpty() ? passwordEncoder.encode(pw) : passwordEncoder.encode("Mechanic@123");

        String finalMechId = mechId;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO mechanic_masters (mechanic_id, fleet_owner_id, name, designation, primary_skill, specialisation, experience_years, shift, mobile, app_login_id, password, remark, status, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, finalMechId);
            ps.setObject(2, numOrNull(body.get("fleet_owner_id")));
            ps.setString(3, name);
            ps.setString(4, str(body.get("designation")));
            ps.setString(5, str(body.get("primary_skill")));
            ps.setString(6, str(body.get("specialisation")));
            ps.setObject(7, numOrNull(body.get("experience_years")));
            ps.setString(8, str(body.get("shift")));
            ps.setString(9, mobile);
            ps.setString(10, nullIfBlank(body.get("app_login_id")));
            ps.setString(11, encodedPw);
            ps.setString(12, str(body.get("remark")));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        auditLogService.log("App\\Models\\MechanicMaster", id, "created", "Created mechanic " + name, null, Map.of("name", name, "mobile", mobile));
        return getMechanic(id);
    }

    @PutMapping("/mechanic-masters/{id}")
    public Map<String, Object> updateMechanic(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("MechanicMaster-edit");
        getMechanic(id);
        String name = reqStr(body, "name", "Mechanic name is required.");
        String mobile = reqStr(body, "mobile", "Mobile number is required.");
        String pw = str(body.get("password"));

        jdbc.update(
                "UPDATE mechanic_masters SET fleet_owner_id=?, name=?, designation=?, primary_skill=?, specialisation=?, experience_years=?, shift=?, mobile=?, app_login_id=?, remark=?, updated_at=NOW() WHERE id=?",
                numOrNull(body.get("fleet_owner_id")), name, str(body.get("designation")), str(body.get("primary_skill")),
                str(body.get("specialisation")), numOrNull(body.get("experience_years")), str(body.get("shift")),
                mobile, nullIfBlank(body.get("app_login_id")), str(body.get("remark")), id
        );
        if (!pw.isEmpty()) {
            jdbc.update("UPDATE mechanic_masters SET password=?, updated_at=NOW() WHERE id=?", passwordEncoder.encode(pw), id);
        }
        return getMechanic(id);
    }

    @PostMapping("/mechanic-masters/{id}/activate")
    public Map<String, Object> activateMechanic(@PathVariable Long id) {
        permissionService.requireAny("MechanicMaster-activate", "MechanicMaster-action");
        jdbc.update("UPDATE mechanic_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Mechanic activated.");
    }

    @PostMapping("/mechanic-masters/{id}/inactivate")
    public Map<String, Object> inactivateMechanic(@PathVariable Long id) {
        permissionService.requireAny("MechanicMaster-inactivate", "MechanicMaster-action");
        jdbc.update("UPDATE mechanic_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Mechanic inactivated.");
    }

    @DeleteMapping("/mechanic-masters/{id}")
    public Map<String, Object> deleteMechanic(@PathVariable Long id) {
        permissionService.require("MechanicMaster-delete");
        jdbc.update("DELETE FROM mechanic_masters WHERE id=?", id);
        return Map.of("message", "Mechanic deleted.");
    }

    // ===================== WORKSHOP MACHINES & MAINTENANCE RECORDS =====================

    @GetMapping("/workshop-machines/lookups")
    public Map<String, Object> workshopMachineLookups() {
        return Map.of(
                "categories", jdbc.queryForList("SELECT id, category_name AS name FROM categories WHERE status='active' ORDER BY category_name"),
                "makes", jdbc.queryForList("SELECT id, make_name AS name FROM make_masters WHERE status='active' ORDER BY make_name"),
                "models", jdbc.queryForList("SELECT mm.id, mm.make_id, mm.model_name AS name, mk.make_name FROM model_masters mm LEFT JOIN make_masters mk ON mk.id = mm.make_id WHERE mm.status='active' ORDER BY mm.model_name"),
                "locations", jdbc.queryForList("SELECT id, store_location_name AS name FROM store_locations WHERE status='active' ORDER BY store_location_name"),
                "conditions", jdbc.queryForList("SELECT id, name, is_available FROM workshop_machine_conditions WHERE status='active' ORDER BY id"),
                "serviceOptions", jdbc.queryForList("SELECT id, name FROM maintenance_service_options WHERE status='active' ORDER BY id"),
                "vendors", jdbc.queryForList("SELECT id, vendor_id, vendor_name FROM vendor_masters WHERE status='active' ORDER BY vendor_name")
        );
    }

    @GetMapping("/workshop-machines")
    public Map<String, Object> listWorkshopMachines(@RequestParam(required = false) String search) {
        permissionService.require("WorkshopMachine-index");
        String sql = "SELECT * FROM workshop_machines WHERE 1=1"
                + (search != null && !search.isBlank() ? " AND (asset_code LIKE ? OR machine_tool LIKE ? OR category LIKE ? OR location LIKE ?)" : "")
                + " ORDER BY id DESC";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%", "%" + search.trim() + "%", "%" + search.trim() + "%", "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        LocalDate today = LocalDate.now();
        for (Map<String, Object> m : data) {
            Object nd = m.get("next_due");
            if (nd != null) {
                try {
                    LocalDate due = LocalDate.parse(String.valueOf(nd).substring(0, 10));
                    m.put("days_to_due", ChronoUnit.DAYS.between(today, due));
                } catch (Exception ignored) {}
            }
        }
        List<Map<String, Object>> allM = jdbc.queryForList("SELECT `condition` FROM workshop_machines");
        BigDecimal totalSpend = jdbc.queryForObject("SELECT COALESCE(SUM(total_cost), 0) FROM machine_work_orders", BigDecimal.class);
        Map<String, Object> summary = Map.of(
                "total", allM.size(),
                "running", allM.stream().filter(x -> "Running".equalsIgnoreCase(Objects.toString(x.get("condition"), ""))).count(),
                "under_repair", allM.stream().filter(x -> "Under Repair".equalsIgnoreCase(Objects.toString(x.get("condition"), ""))).count(),
                "under_maintenance", allM.stream().filter(x -> "Under Maintenance".equalsIgnoreCase(Objects.toString(x.get("condition"), ""))).count(),
                "breakdown", allM.stream().filter(x -> "Breakdown".equalsIgnoreCase(Objects.toString(x.get("condition"), ""))).count(),
                "calibration_due", allM.stream().filter(x -> "Calibration Due".equalsIgnoreCase(Objects.toString(x.get("condition"), ""))).count(),
                "maintenance_cost", totalSpend != null ? totalSpend : BigDecimal.ZERO
        );
        return Map.of("data", data, "summary", summary);
    }

    @GetMapping("/workshop-machines/{id}")
    public Map<String, Object> getWorkshopMachine(@PathVariable Long id) {
        permissionService.requireAny("WorkshopMachine-index", "WorkshopMachine-edit");
        Map<String, Object> m = jdbc.queryForList("SELECT * FROM workshop_machines WHERE id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Workshop machine not found."));
        List<Map<String, Object>> records = jdbc.queryForList(
                "SELECT * FROM machine_maintenance_masters WHERE workshop_machine_id = ? ORDER BY id DESC", id
        );
        List<Map<String, Object>> workOrders = jdbc.queryForList(
                "SELECT * FROM machine_work_orders WHERE workshop_machine_id = ? ORDER BY id DESC", id
        );
        m.put("maintenance_records", records);
        m.put("work_orders", workOrders);
        return m;
    }

    @PostMapping("/workshop-machines")
    @Transactional
    public Map<String, Object> createWorkshopMachine(@RequestBody Map<String, Object> body) {
        permissionService.require("WorkshopMachine-create");
        String machineTool = reqStr(body, "machine_tool", "Machine/Tool name is required.");
        int qty = Math.max(1, Math.min(50, intVal(body.get("quantity"), 1)));
        List<?> units = body.get("units") instanceof List<?> u ? u : List.of();
        List<Map<String, Object>> created = new ArrayList<>();

        for (int i = 0; i < qty; i++) {
            Map<?, ?> unit = (qty > 1 && i < units.size() && units.get(i) instanceof Map<?, ?> um) ? um : body;
            String assetCode = (qty == 1 && !str(body.get("asset_code")).isEmpty())
                    ? str(body.get("asset_code"))
                    : numberSeriesService.nextSimpleCode("workshop_machines", "asset_code", "MCH-", 3);
            String freq = str(unit.get("maintenance_frequency"));
            if (freq.isEmpty()) freq = str(body.getOrDefault("maintenance_frequency", "Quarterly"));
            int freqDays = unit.get("frequency_days") != null ? intVal(unit.get("frequency_days"), daysForFreq(freq)) : daysForFreq(freq);
            String lastMaint = nullIfBlank(body.get("last_maintenance"));
            String nextDue = nullIfBlank(body.get("next_due"));
            if (nextDue == null && lastMaint != null) {
                nextDue = LocalDate.parse(lastMaint).plusDays(freqDays).toString();
            }
            String loc = str(unit.get("location")).isEmpty() ? str(body.get("location")) : str(unit.get("location"));
            String ser = str(unit.get("serial_number")).isEmpty() ? str(body.get("serial_number")) : str(unit.get("serial_number"));
            String finalCode = assetCode;
            String finalNext = nextDue;
            String finalLoc = loc;
            String finalSer = ser;
            String finalFreq = freq;

            KeyHolder kh = new GeneratedKeyHolder();
            jdbc.update(con -> {
                PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO workshop_machines (asset_code, machine_tool, category, make, model, serial_number, location, year_installed, maintenance_frequency, frequency_days, last_maintenance, next_due, serviced_by, `condition`, maintenance_status, remark, created_at, updated_at) " +
                                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                        Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, finalCode);
                ps.setString(2, machineTool);
                ps.setString(3, str(body.get("category")));
                ps.setString(4, str(body.get("make")));
                ps.setString(5, str(body.get("model")));
                ps.setString(6, finalSer);
                ps.setString(7, finalLoc);
                ps.setObject(8, numOrNull(body.get("year_installed")));
                ps.setString(9, finalFreq);
                ps.setInt(10, freqDays);
                ps.setObject(11, lastMaint);
                ps.setObject(12, finalNext);
                ps.setString(13, str(body.getOrDefault("serviced_by", "In-House")));
                ps.setString(14, str(body.getOrDefault("condition", "Running")));
                ps.setString(15, str(body.getOrDefault("maintenance_status", "Not Scheduled Yet")));
                ps.setString(16, str(body.get("remark")));
                return ps;
            }, kh);
            created.add(getWorkshopMachine(kh.getKey().longValue()));
        }
        return created.size() == 1 ? created.get(0) : Map.of("created", created, "count", created.size());
    }

    private int daysForFreq(String freq) {
        return switch (freq != null ? freq.trim() : "") {
            case "Weekly" -> 7;
            case "Monthly" -> 30;
            case "Quarterly" -> 90;
            case "Half-Yearly" -> 180;
            case "Yearly", "Annual" -> 365;
            default -> 90;
        };
    }

    @PutMapping("/workshop-machines/{id}")
    public Map<String, Object> updateWorkshopMachine(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("WorkshopMachine-edit");
        getWorkshopMachine(id);
        jdbc.update(
                "UPDATE workshop_machines SET machine_tool=?, category=?, make=?, model=?, serial_number=?, location=?, year_installed=?, maintenance_frequency=?, frequency_days=?, last_maintenance=?, next_due=?, serviced_by=?, `condition`=?, maintenance_status=?, remark=?, updated_at=NOW() WHERE id=?",
                reqStr(body, "machine_tool", "Machine/Tool name is required."), str(body.get("category")),
                str(body.get("make")), str(body.get("model")), str(body.get("serial_number")),
                str(body.get("location")), numOrNull(body.get("year_installed")),
                str(body.getOrDefault("maintenance_frequency", "Quarterly")), intVal(body.get("frequency_days"), 90),
                nullIfBlank(body.get("last_maintenance")), nullIfBlank(body.get("next_due")),
                str(body.getOrDefault("serviced_by", "In-House")), str(body.getOrDefault("condition", "Running")),
                str(body.getOrDefault("maintenance_status", "OK")), str(body.get("remark")), id
        );
        return getWorkshopMachine(id);
    }

    @PostMapping("/workshop-machines/{id}/change-condition")
    public Map<String, Object> changeMachineCondition(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("WorkshopMachine-edit");
        String cond = reqStr(body, "condition", "Condition is required.");
        jdbc.update("UPDATE workshop_machines SET `condition`=?, remark=COALESCE(?, remark), updated_at=NOW() WHERE id=?",
                cond, nullIfBlank(body.get("remark")), id);
        return getWorkshopMachine(id);
    }

    @PostMapping("/workshop-machines/{id}/change-period")
    public Map<String, Object> changeMachinePeriod(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("WorkshopMachine-edit");
        String freq = reqStr(body, "maintenance_frequency", "Frequency is required.");
        int days = intVal(body.get("frequency_days"), 90);
        jdbc.update("UPDATE workshop_machines SET maintenance_frequency=?, frequency_days=?, updated_at=NOW() WHERE id=?", freq, days, id);
        return getWorkshopMachine(id);
    }

    @PostMapping("/workshop-machines/{id}/schedule-maintenance")
    @Transactional
    public Map<String, Object> scheduleMachineMaintenance(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("WorkshopMachine-edit");
        Map<String, Object> m = getWorkshopMachine(id);
        String scheduledDate = str(body.getOrDefault("scheduled_date", LocalDate.now().toString()));
        String servicedBy = str(body.getOrDefault("serviced_by", "In-House"));
        jdbc.update(
                "INSERT INTO machine_maintenance_masters (workshop_machine_id, asset_code, machine_tool, category, make, model, location, maintenance_frequency, frequency_days, scheduled_date, last_maintenance, next_due, serviced_by, `condition`, maintenance_status, transaction_type, remark, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled', 'Maintenance Scheduled', ?, NOW(), NOW())",
                id, m.get("asset_code"), m.get("machine_tool"), m.get("category"), m.get("make"), m.get("model"),
                m.get("location"), m.get("maintenance_frequency"), m.get("frequency_days"), scheduledDate,
                m.get("last_maintenance"), m.get("next_due"), servicedBy, m.get("condition"), str(body.get("remark"))
        );
        jdbc.update("UPDATE workshop_machines SET maintenance_status='Scheduled', updated_at=NOW() WHERE id=?", id);
        return getWorkshopMachine(id);
    }

    @PostMapping("/workshop-machines/{id}/complete-maintenance")
    @Transactional
    public Map<String, Object> completeMachineMaintenance(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("WorkshopMachine-edit");
        Map<String, Object> m = getWorkshopMachine(id);
        String completedDate = str(body.getOrDefault("completed_date", LocalDate.now().toString()));
        int freqDays = intVal(m.get("frequency_days"), 90);
        String nextDue = LocalDate.parse(completedDate).plusDays(freqDays).toString();
        jdbc.update("UPDATE workshop_machines SET last_maintenance=?, next_due=?, maintenance_status='OK', `condition`='Running', updated_at=NOW() WHERE id=?",
                completedDate, nextDue, id);
        jdbc.update(
                "INSERT INTO machine_maintenance_masters (workshop_machine_id, asset_code, machine_tool, category, make, model, location, maintenance_frequency, frequency_days, last_maintenance, next_due, serviced_by, `condition`, maintenance_status, transaction_type, completed_at, remark, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Running', 'Completed', 'Maintenance Completed', NOW(), ?, NOW(), NOW())",
                id, m.get("asset_code"), m.get("machine_tool"), m.get("category"), m.get("make"), m.get("model"),
                m.get("location"), m.get("maintenance_frequency"), freqDays, completedDate, nextDue,
                str(body.getOrDefault("serviced_by", m.get("serviced_by"))), str(body.get("remark"))
        );
        return getWorkshopMachine(id);
    }

    @PostMapping("/workshop-machines/{id}/schedule-vendor-maintenance")
    @Transactional
    public Map<String, Object> scheduleVendorMaintenance(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("WorkshopMachine-edit");
        Map<String, Object> m = getWorkshopMachine(id);
        Long vendorId = numOrNull(body.get("vendor_id")) instanceof Number n ? n.longValue() : null;
        String expectedBack = nullIfBlank(body.get("expected_back_at"));
        jdbc.update("UPDATE workshop_machines SET previous_condition=`condition`, `condition`='Under Maintenance', maintenance_status='Under Vendor Maintenance', expected_back_at=?, updated_at=NOW() WHERE id=?",
                expectedBack, id);
        jdbc.update(
                "INSERT INTO machine_maintenance_masters (workshop_machine_id, asset_code, machine_tool, category, make, model, location, maintenance_frequency, frequency_days, serviced_by, provider_type, vendor_id, expected_back_at, `condition`, maintenance_status, transaction_type, started_at, remark, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'vendor', ?, ?, 'Under Maintenance', 'Scheduled', 'Vendor Maintenance Scheduled', NOW(), ?, NOW(), NOW())",
                id, m.get("asset_code"), m.get("machine_tool"), m.get("category"), m.get("make"), m.get("model"),
                m.get("location"), m.get("maintenance_frequency"), m.get("frequency_days"),
                str(body.getOrDefault("serviced_by", "Vendor")), vendorId, expectedBack, str(body.get("remark"))
        );
        return getWorkshopMachine(id);
    }

    @PostMapping("/workshop-machines/{id}/complete-vendor-maintenance")
    @Transactional
    public Map<String, Object> completeVendorMaintenance(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("WorkshopMachine-edit");
        Map<String, Object> m = getWorkshopMachine(id);
        String today = LocalDate.now().toString();
        int freqDays = intVal(m.get("frequency_days"), 90);
        String nextDue = LocalDate.parse(today).plusDays(freqDays).toString();
        jdbc.update("UPDATE workshop_machines SET `condition`='Running', maintenance_status='OK', last_maintenance=?, next_due=?, expected_back_at=NULL, updated_at=NOW() WHERE id=?",
                today, nextDue, id);
        jdbc.update(
                "INSERT INTO machine_maintenance_masters (workshop_machine_id, asset_code, machine_tool, category, make, model, location, maintenance_frequency, frequency_days, last_maintenance, next_due, serviced_by, provider_type, `condition`, maintenance_status, transaction_type, completed_at, remark, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'vendor', 'Running', 'Completed', 'Vendor Maintenance Completed', NOW(), ?, NOW(), NOW())",
                id, m.get("asset_code"), m.get("machine_tool"), m.get("category"), m.get("make"), m.get("model"),
                m.get("location"), m.get("maintenance_frequency"), freqDays, today, nextDue,
                str(body.getOrDefault("serviced_by", "Vendor")), str(body.get("remark"))
        );
        return getWorkshopMachine(id);
    }

    @DeleteMapping("/workshop-machines/{id}")
    public Map<String, Object> deleteWorkshopMachine(@PathVariable Long id) {
        permissionService.require("WorkshopMachine-delete");
        jdbc.update("DELETE FROM workshop_machines WHERE id=?", id);
        return Map.of("message", "Workshop machine deleted.");
    }

    @GetMapping("/machine-maintenance-records")
    public Map<String, Object> listMachineMaintenanceRecords(@RequestParam(required = false) String search) {
        permissionService.require("MachineMaintenanceRecord-index");
        String sql = "SELECT * FROM machine_maintenance_masters WHERE 1=1"
                + (search != null && !search.isBlank() ? " AND (asset_code LIKE ? OR machine_tool LIKE ? OR transaction_type LIKE ?)" : "")
                + " ORDER BY id DESC";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%", "%" + search.trim() + "%", "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        return Map.of("data", data);
    }

    @GetMapping("/machine-maintenance-records/{id}")
    public Map<String, Object> getMachineMaintenanceRecord(@PathVariable Long id) {
        permissionService.require("MachineMaintenanceRecord-index");
        return jdbc.queryForList("SELECT * FROM machine_maintenance_masters WHERE id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Record not found."));
    }

    // ===================== LABOUR TASK MASTER =====================

    @GetMapping("/labour-task-masters")
    public Map<String, Object> listLabourTasks(@RequestParam(required = false) String task_type,
                                               @RequestParam(required = false) String search) {
        permissionService.require("LabourTaskMaster-index");
        StringBuilder sql = new StringBuilder("SELECT * FROM labour_task_masters WHERE deleted_at IS NULL");
        List<Object> params = new ArrayList<>();
        if (task_type != null && !task_type.isBlank()) {
            sql.append(" AND task_type = ?");
            params.add(task_type);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (labour_code LIKE ? OR task LIKE ? OR skill_required LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        sql.append(" ORDER BY id DESC");
        List<Map<String, Object>> list = jdbc.queryForList(sql.toString(), params.toArray());
        for (Map<String, Object> row : list) {
            Long id = ((Number) row.get("id")).longValue();
            List<Long> mIds = jdbc.queryForList("SELECT workshop_machine_id FROM labour_task_master_machine WHERE labour_task_master_id = ?", Long.class, id);
            row.put("machine_ids", mIds);
        }
        return Map.of("data", list);
    }

    @PostMapping("/labour-task-masters")
    @Transactional
    public Map<String, Object> createLabourTask(@RequestBody Map<String, Object> body) {
        permissionService.require("LabourTaskMaster-create");
        String taskType = str(body.getOrDefault("task_type", "job_card"));
        String prefix = "machine_maintenance".equals(taskType) ? "MMT-TSK-" : "JC-LAB-";
        String code = str(body.get("labour_code"));
        if (code.isEmpty()) code = numberSeriesService.nextSimpleCode("labour_task_masters", "labour_code", prefix, 5);
        String task = reqStr(body, "task", "Task name is required.");

        String finalCode = code;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO labour_task_masters (labour_code, task_type, task, skill_required, standard_hours, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, finalCode);
            ps.setString(2, taskType);
            ps.setString(3, task);
            ps.setString(4, str(body.get("skill_required")));
            ps.setBigDecimal(5, dec(body.get("standard_hours"), BigDecimal.ONE));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        syncTaskMachines(id, body.get("machine_ids"));
        return jdbc.queryForMap("SELECT * FROM labour_task_masters WHERE id = ?", id);
    }

    @PutMapping("/labour-task-masters/{id}")
    @Transactional
    public Map<String, Object> updateLabourTask(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("LabourTaskMaster-edit");
        jdbc.update(
                "UPDATE labour_task_masters SET task=?, skill_required=?, standard_hours=?, task_type=?, updated_at=NOW() WHERE id=?",
                reqStr(body, "task", "Task name is required."), str(body.get("skill_required")),
                dec(body.get("standard_hours"), BigDecimal.ONE), str(body.getOrDefault("task_type", "job_card")), id
        );
        if (body.containsKey("machine_ids")) {
            syncTaskMachines(id, body.get("machine_ids"));
        }
        return jdbc.queryForMap("SELECT * FROM labour_task_masters WHERE id = ?", id);
    }

    @PostMapping("/labour-task-masters/{id}/activate")
    public Map<String, Object> activateLabourTask(@PathVariable Long id) {
        permissionService.requireAny("LabourTaskMaster-activate", "LabourTaskMaster-action");
        jdbc.update("UPDATE labour_task_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Labour task activated.");
    }

    @PostMapping("/labour-task-masters/{id}/inactivate")
    public Map<String, Object> inactivateLabourTask(@PathVariable Long id) {
        permissionService.requireAny("LabourTaskMaster-inactivate", "LabourTaskMaster-action");
        jdbc.update("UPDATE labour_task_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Labour task inactivated.");
    }

    @DeleteMapping("/labour-task-masters/{id}")
    public Map<String, Object> deleteLabourTask(@PathVariable Long id) {
        permissionService.require("LabourTaskMaster-delete");
        jdbc.update("UPDATE labour_task_masters SET deleted_at=NOW() WHERE id=?", id);
        return Map.of("message", "Labour task deleted.");
    }

    private void syncTaskMachines(Long taskId, Object machineIdsObj) {
        jdbc.update("DELETE FROM labour_task_master_machine WHERE labour_task_master_id = ?", taskId);
        if (machineIdsObj instanceof List<?> list) {
            for (Object m : list) {
                Long mid = Long.parseLong(String.valueOf(m));
                jdbc.update("INSERT INTO labour_task_master_machine (labour_task_master_id, workshop_machine_id, created_at, updated_at) VALUES (?, ?, NOW(), NOW())",
                        taskId, mid);
            }
        }
    }

    // ===================== CHECKLIST MASTER & CODES =====================

    @GetMapping("/checklist-masters/lookups")
    public Map<String, Object> checklistLookups() {
        return Map.of(
                "codes", jdbc.queryForList("SELECT * FROM checklist_codes ORDER BY checklist_code ASC"),
                "groups", jdbc.queryForList("SELECT id, point_group FROM checklist_point_group_masters WHERE status='active' ORDER BY point_group"),
                "methods", jdbc.queryForList("SELECT id, point_method FROM checklist_point_method_masters WHERE status='active' ORDER BY point_method"),
                "pointCodes", jdbc.queryForList("SELECT id, point_code FROM checklist_point_code_masters WHERE status='active' ORDER BY point_code")
        );
    }

    @GetMapping("/checklist-masters")
    public Map<String, Object> listChecklists(@RequestParam(required = false) String type,
                                              @RequestParam(required = false) String search) {
        permissionService.require("ChecklistMaster-index");
        StringBuilder sql = new StringBuilder(
                "SELECT cm.*, cc.type AS checklist_type FROM checklist_masters cm " +
                        "LEFT JOIN checklist_codes cc ON cc.checklist_code = cm.checklist_code " +
                        "WHERE cm.deleted_at IS NULL"
        );
        List<Object> params = new ArrayList<>();
        if (type != null && !type.isBlank()) {
            sql.append(" AND cc.type = ?");
            params.add(type);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (cm.checklist_code LIKE ? OR cm.`group` LIKE ? OR cm.check_point LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        sql.append(" ORDER BY cm.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @PostMapping("/checklist-codes")
    public Map<String, Object> createChecklistCode(@RequestBody Map<String, Object> body) {
        permissionService.requireAny("ChecklistMaster-create", "ChecklistMaster-edit");
        String code = reqStr(body, "checklist_code", "Checklist code is required.");
        String type = str(body.getOrDefault("type", "PM"));
        jdbc.update("INSERT INTO checklist_codes (checklist_code, type, remark, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())",
                code, type, str(body.get("remark")));
        return Map.of("message", "Checklist code created.", "checklist_code", code);
    }

    @PostMapping("/checklist-masters")
    @Transactional
    public Map<String, Object> createChecklist(@RequestBody Map<String, Object> body) {
        permissionService.require("ChecklistMaster-create");
        String type = str(body.getOrDefault("type", "PM"));
        String code = str(body.get("checklist_code"));
        if (code.isEmpty()) {
            String prefix = switch (type.toUpperCase()) {
                case "BREAKDOWN" -> "CHK-BD-";
                case "TYRE" -> "CHK-TY-";
                case "ACCIDENT" -> "CHK-AC-";
                case "QC" -> "CHK-QC-";
                default -> "CHK-PM-";
            };
            code = numberSeriesService.nextSimpleCode("checklist_codes", "checklist_code", prefix, 4);
            jdbc.update("INSERT IGNORE INTO checklist_codes (checklist_code, type, remark, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())",
                    code, type, str(body.get("remark")));
        }

        if (body.get("items") instanceof List<?> itemList && !itemList.isEmpty()) {
            for (Object o : itemList) {
                if (!(o instanceof Map<?, ?> row)) continue;
                String cp = str(row.get("check_point"));
                if (cp.isEmpty()) continue;
                jdbc.update(
                        "INSERT INTO checklist_masters (checklist_code, `group`, check_point, method, standard_spec, remark, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                        code, str(row.get("group")), cp, str(row.get("method")), str(row.get("standard_spec")), str(row.get("remark"))
                );
            }
            return Map.of("message", "Checklist items created.", "checklist_code", code);
        }

        String cp = reqStr(body, "check_point", "Check point is required.");
        jdbc.update(
                "INSERT INTO checklist_masters (checklist_code, `group`, check_point, method, standard_spec, remark, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                code, str(body.get("group")), cp, str(body.get("method")), str(body.get("standard_spec")), str(body.get("remark"))
        );
        return Map.of("message", "Checklist item created.", "checklist_code", code);
    }

    @PutMapping("/checklist-masters/{id}")
    public Map<String, Object> updateChecklist(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("ChecklistMaster-edit");
        jdbc.update(
                "UPDATE checklist_masters SET checklist_code=?, `group`=?, check_point=?, method=?, standard_spec=?, remark=?, updated_at=NOW() WHERE id=?",
                reqStr(body, "checklist_code", "Checklist code is required."), str(body.get("group")),
                reqStr(body, "check_point", "Check point is required."), str(body.get("method")),
                str(body.get("standard_spec")), str(body.get("remark")), id
        );
        return Map.of("message", "Checklist item updated.");
    }

    @PostMapping("/checklist-masters/{id}/activate")
    public Map<String, Object> activateChecklist(@PathVariable Long id) {
        permissionService.requireAny("ChecklistMaster-activate", "ChecklistMaster-action");
        jdbc.update("UPDATE checklist_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Checklist activated.");
    }

    @PostMapping("/checklist-masters/{id}/inactivate")
    public Map<String, Object> inactivateChecklist(@PathVariable Long id) {
        permissionService.requireAny("ChecklistMaster-inactivate", "ChecklistMaster-action");
        jdbc.update("UPDATE checklist_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Checklist inactivated.");
    }

    @DeleteMapping("/checklist-masters/{id}")
    public Map<String, Object> deleteChecklist(@PathVariable Long id) {
        permissionService.require("ChecklistMaster-delete");
        jdbc.update("UPDATE checklist_masters SET deleted_at=NOW() WHERE id=?", id);
        return Map.of("message", "Checklist deleted.");
    }

    // ===================== COST MASTER =====================

    @GetMapping("/cost-masters")
    public Map<String, Object> listCostMasters() {
        permissionService.require("CostMaster-index");
        List<Map<String, Object>> labourCosts = jdbc.queryForList(
                "SELECT ltm.id AS labour_task_master_id, ltm.labour_code, ltm.task_type, ltm.task, ltm.skill_required, ltm.standard_hours, cm.id AS cost_master_id, COALESCE(cm.cost, 0) AS cost " +
                        "FROM labour_task_masters ltm LEFT JOIN cost_masters cm ON cm.labour_task_master_id = ltm.id WHERE ltm.deleted_at IS NULL ORDER BY ltm.labour_code"
        );
        List<Map<String, Object>> checklistCosts = jdbc.queryForList(
                "SELECT ch.id AS checklist_master_id, ch.checklist_code, ch.`group`, ch.check_point, ch.method, ccm.id AS checklist_cost_id, COALESCE(ccm.cost, 0) AS cost " +
                        "FROM checklist_masters ch LEFT JOIN checklist_cost_masters ccm ON ccm.checklist_master_id = ch.id WHERE ch.deleted_at IS NULL ORDER BY ch.checklist_code, ch.id"
        );
        return Map.of("labourCosts", labourCosts, "checklistCosts", checklistCosts);
    }

    @PutMapping("/cost-masters/{labourTaskMasterId}")
    public Map<String, Object> updateLabourCost(@PathVariable Long labourTaskMasterId, @RequestBody Map<String, Object> body) {
        permissionService.require("CostMaster-edit");
        BigDecimal cost = dec(body.get("cost"), BigDecimal.ZERO);
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM cost_masters WHERE labour_task_master_id = ?", Integer.class, labourTaskMasterId);
        if (count != null && count > 0) {
            jdbc.update("UPDATE cost_masters SET cost=?, updated_at=NOW() WHERE labour_task_master_id=?", cost, labourTaskMasterId);
        } else {
            jdbc.update("INSERT INTO cost_masters (labour_task_master_id, cost, created_at, updated_at) VALUES (?, ?, NOW(), NOW())", labourTaskMasterId, cost);
        }
        return Map.of("message", "Labour cost updated.");
    }

    @PutMapping("/cost-masters/checklist/{checklistMasterId}")
    public Map<String, Object> updateChecklistCost(@PathVariable Long checklistMasterId, @RequestBody Map<String, Object> body) {
        permissionService.require("CostMaster-edit");
        BigDecimal cost = dec(body.get("cost"), BigDecimal.ZERO);
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM checklist_cost_masters WHERE checklist_master_id = ?", Integer.class, checklistMasterId);
        if (count != null && count > 0) {
            jdbc.update("UPDATE checklist_cost_masters SET cost=?, updated_at=NOW() WHERE checklist_master_id=?", cost, checklistMasterId);
        } else {
            jdbc.update("INSERT INTO checklist_cost_masters (checklist_master_id, cost, created_at, updated_at) VALUES (?, ?, NOW(), NOW())", checklistMasterId, cost);
        }
        return Map.of("message", "Checklist cost updated.");
    }

    // ===================== SERVICE TYPE / PM LEVEL MASTER =====================

    @GetMapping("/pm-level-masters")
    public Map<String, Object> listPmLevels() {
        permissionService.requireAny("ServiceTypeMaster-index", "PmLevelMaster-index");
        List<Map<String, Object>> levels = jdbc.queryForList("SELECT * FROM pm_level_masters ORDER BY id ASC");
        for (Map<String, Object> lvl : levels) {
            Long id = ((Number) lvl.get("id")).longValue();
            lvl.put("checklist_ids", jdbc.queryForList("SELECT checklist_master_id FROM service_type_checklists WHERE pm_level_master_id = ?", Long.class, id));
            lvl.put("labour_codes", jdbc.queryForList("SELECT labour_code FROM service_type_tasks WHERE pm_level_master_id = ?", String.class, id));
        }
        return Map.of("data", levels);
    }

    @GetMapping("/pm-level-masters/export")
    public ResponseEntity<byte[]> exportPmLevels() {
        permissionService.requireAny("ServiceTypeMaster-index", "PmLevelMaster-index");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT pm_code, pm_name, service_type, every_nth_service, every_km, status FROM pm_level_masters ORDER BY id ASC");
        return exportService.toExcelFromMaps("service-types.xlsx", "Service Types",
                List.of("Code", "Name", "Service Type", "Every Nth Service", "Every KM", "Status"),
                List.of("pm_code", "pm_name", "service_type", "every_nth_service", "every_km", "status"), rows);
    }

    @PostMapping("/pm-level-masters")
    @Transactional
    public Map<String, Object> createPmLevel(@RequestBody Map<String, Object> body) {
        permissionService.requireAny("ServiceTypeMaster-create", "PmLevelMaster-create");
        String svcType = str(body.getOrDefault("service_type", "preventive"));
        String code = str(body.get("pm_code"));
        if (code.isEmpty()) {
            code = numberSeriesService.nextSimpleCode("pm_level_masters", "pm_code", "preventive".equals(svcType) ? "PM-" : "ST-", 2);
        }
        String name = str(body.get("pm_name"));
        if (name.isEmpty()) name = code;
        String finalCode = code;
        String finalName = name;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO pm_level_masters (pm_code, pm_name, service_type, every_nth_service, every_km, inherited_from_id, badge_color, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, finalCode);
            ps.setString(2, finalName);
            ps.setString(3, svcType);
            ps.setObject(4, numOrNull(body.get("every_nth_service")));
            ps.setObject(5, numOrNull(body.get("every_km")));
            ps.setObject(6, numOrNull(body.get("inherited_from_id")));
            ps.setString(7, str(body.getOrDefault("badge_color", "#0d6efd")));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        syncServiceTypeRelations(id, body);
        return jdbc.queryForMap("SELECT * FROM pm_level_masters WHERE id = ?", id);
    }

    @PutMapping("/pm-level-masters/{id}")
    @Transactional
    public Map<String, Object> updatePmLevel(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.requireAny("ServiceTypeMaster-edit", "PmLevelMaster-edit");
        jdbc.update(
                "UPDATE pm_level_masters SET pm_name=?, service_type=?, every_nth_service=?, every_km=?, inherited_from_id=?, badge_color=?, updated_at=NOW() WHERE id=?",
                reqStr(body, "pm_name", "Name is required."), str(body.getOrDefault("service_type", "preventive")),
                numOrNull(body.get("every_nth_service")), numOrNull(body.get("every_km")),
                numOrNull(body.get("inherited_from_id")), str(body.getOrDefault("badge_color", "#0d6efd")), id
        );
        syncServiceTypeRelations(id, body);
        return jdbc.queryForMap("SELECT * FROM pm_level_masters WHERE id = ?", id);
    }

    @PostMapping("/pm-level-masters/{id}/activate")
    public Map<String, Object> activatePmLevel(@PathVariable Long id) {
        permissionService.requireAny("ServiceTypeMaster-activate", "ServiceTypeMaster-action");
        jdbc.update("UPDATE pm_level_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Service type activated.");
    }

    @PostMapping("/pm-level-masters/{id}/inactivate")
    public Map<String, Object> inactivatePmLevel(@PathVariable Long id) {
        permissionService.requireAny("ServiceTypeMaster-inactivate", "ServiceTypeMaster-action");
        jdbc.update("UPDATE pm_level_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Service type inactivated.");
    }

    private void syncServiceTypeRelations(Long id, Map<String, Object> body) {
        if (body.get("checklist_ids") instanceof List<?> cids) {
            jdbc.update("DELETE FROM service_type_checklists WHERE pm_level_master_id = ?", id);
            for (Object c : cids) {
                jdbc.update("INSERT INTO service_type_checklists (pm_level_master_id, checklist_master_id, created_at, updated_at) VALUES (?, ?, NOW(), NOW())",
                        id, Long.parseLong(String.valueOf(c)));
            }
        }
        if (body.get("labour_codes") instanceof List<?> lcodes) {
            jdbc.update("DELETE FROM service_type_tasks WHERE pm_level_master_id = ?", id);
            for (Object lc : lcodes) {
                jdbc.update("INSERT INTO service_type_tasks (pm_level_master_id, labour_code, created_at, updated_at) VALUES (?, ?, NOW(), NOW())",
                        id, String.valueOf(lc));
            }
        }
    }

    // ===================== PM SCOPES, PLANS, PARTS KITS, MECHANIC PM WORK =====================

    @GetMapping("/pm-scope-masters")
    public Map<String, Object> listPmScopes() {
        return Map.of("data", jdbc.queryForList("SELECT * FROM preventive_maintenance_scope_masters ORDER BY id ASC"));
    }

    @GetMapping("/preventive-maintenance-plans")
    public Map<String, Object> listPmPlans() {
        List<Map<String, Object>> plans = jdbc.queryForList("SELECT * FROM preventive_maintenance_plans ORDER BY id DESC");
        for (Map<String, Object> p : plans) {
            Long id = ((Number) p.get("id")).longValue();
            p.put("scopes", jdbc.queryForList("SELECT * FROM preventive_maintenance_plan_scopes WHERE preventive_maintenance_plan_id = ?", id));
        }
        return Map.of("data", plans);
    }

    @PostMapping("/preventive-maintenance-plans")
    @Transactional
    public Map<String, Object> createPmPlan(@RequestBody Map<String, Object> body) {
        String modelsJson = toJsonArray(body.get("applicable_models"));
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO preventive_maintenance_plans (applicable_models, interval_km, interval_days, pm_b_every_nth_service, pm_c_every_nth_service, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, modelsJson);
            ps.setInt(2, intVal(body.get("interval_km"), 15000));
            ps.setInt(3, intVal(body.get("interval_days"), 90));
            ps.setInt(4, intVal(body.get("pm_b_every_nth_service"), 3));
            ps.setInt(5, intVal(body.get("pm_c_every_nth_service"), 6));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        syncPlanScopes(id, body);
        return Map.of("message", "PM plan created.", "id", id);
    }

    @PutMapping("/preventive-maintenance-plans/{id}")
    @Transactional
    public Map<String, Object> updatePmPlan(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        String modelsJson = toJsonArray(body.get("applicable_models"));
        jdbc.update(
                "UPDATE preventive_maintenance_plans SET applicable_models=?, interval_km=?, interval_days=?, pm_b_every_nth_service=?, pm_c_every_nth_service=?, updated_at=NOW() WHERE id=?",
                modelsJson, intVal(body.get("interval_km"), 15000), intVal(body.get("interval_days"), 90),
                intVal(body.get("pm_b_every_nth_service"), 3), intVal(body.get("pm_c_every_nth_service"), 6), id
        );
        syncPlanScopes(id, body);
        return Map.of("message", "PM plan updated.");
    }

    @DeleteMapping("/preventive-maintenance-plans/{id}")
    @Transactional
    public Map<String, Object> deletePmPlan(@PathVariable Long id) {
        jdbc.update("DELETE FROM preventive_maintenance_plan_scopes WHERE preventive_maintenance_plan_id = ?", id);
        jdbc.update("DELETE FROM preventive_maintenance_plans WHERE id = ?", id);
        return Map.of("message", "PM plan deleted.");
    }

    private void syncPlanScopes(Long planId, Map<String, Object> body) {
        for (Map.Entry<String, String> e : Map.of("PM-A", "pm_a_scope", "PM-B", "pm_b_scope", "PM-C", "pm_c_scope").entrySet()) {
            if (!body.containsKey(e.getValue())) continue;
            String idsJson = toJsonArray(body.get(e.getValue()));
            jdbc.update("DELETE FROM preventive_maintenance_plan_scopes WHERE preventive_maintenance_plan_id=? AND pm_type=?", planId, e.getKey());
            jdbc.update("INSERT INTO preventive_maintenance_plan_scopes (preventive_maintenance_plan_id, pm_type, scope_ids, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())",
                    planId, e.getKey(), idsJson);
        }
    }

    private String toJsonArray(Object val) {
        if (val instanceof String s) return s.startsWith("[") ? s : "[\"" + s.replace("\"", "") + "\"]";
        if (val instanceof List<?> list) {
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < list.size(); i++) {
                if (i > 0) sb.append(",");
                Object o = list.get(i);
                if (o instanceof Number) sb.append(o);
                else sb.append("\"").append(String.valueOf(o).replace("\"", "\\\"")).append("\"");
            }
            return sb.append("]").toString();
        }
        return "[]";
    }

    @GetMapping("/pm-parts-kit-masters")
    public Map<String, Object> listPmPartsKits(@RequestParam(required = false) String search) {
        permissionService.require("PmPartsKitMaster-index");
        String sql = "SELECT * FROM pm_parts_kit_masters WHERE 1=1"
                + (search != null && !search.isBlank() ? " AND (pm_plan LIKE ? OR model LIKE ? OR service_level LIKE ? OR item_name LIKE ?)" : "")
                + " ORDER BY id DESC";
        List<Map<String, Object>> data;
        if (search != null && !search.isBlank()) {
            String l = "%" + search.trim() + "%";
            data = jdbc.queryForList(sql, l, l, l, l);
        } else {
            data = jdbc.queryForList(sql);
        }
        return Map.of("data", data);
    }

    @PostMapping("/pm-parts-kit-masters")
    @Transactional
    public Map<String, Object> createPmPartsKit(@RequestBody Map<String, Object> body) {
        permissionService.require("PmPartsKitMaster-create");
        String level = reqStr(body, "service_level", "Service level is required.");
        String model = reqStr(body, "model", "Model is required.");
        String letter = level.replaceAll("(?i)^PM[-\\s]?", "").replaceAll("[^A-Za-z0-9]", "").toUpperCase();
        if (letter.isEmpty()) letter = "X";
        String planCode = str(body.get("pm_plan"));
        if (planCode.isEmpty()) {
            planCode = numberSeriesService.nextSimpleCode("pm_parts_kit_masters", "pm_plan", "PPK-" + letter + "-", 3);
        }
        if (body.get("items") instanceof List<?> itemList && !itemList.isEmpty()) {
            for (Object o : itemList) {
                if (!(o instanceof Map<?, ?> row)) continue;
                String itemName = str(row.get("item_name"));
                if (itemName.isEmpty()) continue;
                jdbc.update(
                        "INSERT INTO pm_parts_kit_masters (pm_plan, model, service_level, item_name, qty, uom, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                        planCode, model, level, itemName, dec(row.get("qty"), BigDecimal.ONE),
                        str(row.get("uom")).isEmpty() ? "Nos" : str(row.get("uom"))
                );
            }
            return Map.of("message", "PM parts kit created.", "pm_plan", planCode);
        }
        jdbc.update(
                "INSERT INTO pm_parts_kit_masters (pm_plan, model, service_level, item_name, qty, uom, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                planCode, model, level,
                reqStr(body, "item_name", "Item name is required."), dec(body.get("qty"), BigDecimal.ONE),
                str(body.getOrDefault("uom", "Nos"))
        );
        return Map.of("message", "PM parts kit created.", "pm_plan", planCode);
    }

    @PutMapping("/pm-parts-kit-masters/{id}")
    public Map<String, Object> updatePmPartsKit(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("PmPartsKitMaster-edit");
        jdbc.update(
                "UPDATE pm_parts_kit_masters SET model=?, service_level=?, item_name=?, qty=?, uom=?, updated_at=NOW() WHERE id=?",
                reqStr(body, "model", "Model is required."), reqStr(body, "service_level", "Service level is required."),
                reqStr(body, "item_name", "Item name is required."), dec(body.get("qty"), BigDecimal.ONE),
                str(body.getOrDefault("uom", "Nos")), id
        );
        return Map.of("message", "PM parts kit updated.");
    }

    @PostMapping("/pm-parts-kit-masters/{id}/activate")
    public Map<String, Object> activatePmKit(@PathVariable Long id) {
        permissionService.requireAny("PmPartsKitMaster-activate", "PmPartsKitMaster-action");
        jdbc.update("UPDATE pm_parts_kit_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "PM kit activated.");
    }

    @PostMapping("/pm-parts-kit-masters/{id}/inactivate")
    public Map<String, Object> inactivatePmKit(@PathVariable Long id) {
        permissionService.requireAny("PmPartsKitMaster-inactivate", "PmPartsKitMaster-action");
        jdbc.update("UPDATE pm_parts_kit_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "PM kit inactivated.");
    }

    @DeleteMapping("/pm-parts-kit-masters/{id}")
    public Map<String, Object> deletePmKit(@PathVariable Long id) {
        permissionService.require("PmPartsKitMaster-delete");
        jdbc.update("DELETE FROM pm_parts_kit_masters WHERE id=?", id);
        return Map.of("message", "PM kit deleted.");
    }

    @GetMapping("/mechanic-pm-work-masters")
    public Map<String, Object> listMechanicPmWork(@RequestParam(required = false) String month,
                                                  @RequestParam(required = false) String designation) {
        permissionService.require("MechanicPmWorkMaster-index");
        String targetMonth = (month == null || month.isBlank()) ? LocalDate.now().toString().substring(0, 7) : month;
        StringBuilder sql = new StringBuilder(
                "SELECT m.id, m.mechanic_id, m.name, m.designation, m.primary_skill, m.mobile, m.status, " +
                        "(SELECT COUNT(DISTINCT DATE(COALESCE(t.ended_at, t.started_at, t.created_at))) FROM job_card_tasks_mechanism t JOIN job_cards jc ON jc.id=t.job_card_id WHERE (t.lead_mechanic_id=m.id OR t.helper_mechanic_id=m.id) AND DATE_FORMAT(COALESCE(t.ended_at, t.started_at, t.created_at),'%Y-%m')=? AND jc.level='PM-A') AS pma_days, " +
                        "(SELECT COUNT(DISTINCT DATE(COALESCE(t.ended_at, t.started_at, t.created_at))) FROM job_card_tasks_mechanism t JOIN job_cards jc ON jc.id=t.job_card_id WHERE (t.lead_mechanic_id=m.id OR t.helper_mechanic_id=m.id) AND DATE_FORMAT(COALESCE(t.ended_at, t.started_at, t.created_at),'%Y-%m')=? AND jc.level='PM-B') AS pmb_days, " +
                        "(SELECT COUNT(DISTINCT DATE(COALESCE(t.ended_at, t.started_at, t.created_at))) FROM job_card_tasks_mechanism t JOIN job_cards jc ON jc.id=t.job_card_id WHERE (t.lead_mechanic_id=m.id OR t.helper_mechanic_id=m.id) AND DATE_FORMAT(COALESCE(t.ended_at, t.started_at, t.created_at),'%Y-%m')=? AND jc.level='PM-C') AS pmc_days, " +
                        "(SELECT COUNT(*) FROM job_card_tasks_mechanism t WHERE (t.lead_mechanic_id = m.id OR t.helper_mechanic_id = m.id) AND DATE_FORMAT(COALESCE(t.ended_at, t.started_at, t.created_at),'%Y-%m')=?) AS total_jc_tasks, " +
                        "(SELECT COUNT(*) FROM machine_work_order_tasks mt WHERE (mt.lead_mechanic_id = m.id OR mt.helper_mechanic_id = m.id) AND DATE_FORMAT(COALESCE(mt.ended_at, mt.started_at, mt.created_at),'%Y-%m')=?) AS total_mwo_tasks " +
                        "FROM mechanic_masters m WHERE 1=1"
        );
        List<Object> params = new ArrayList<>(List.of(targetMonth, targetMonth, targetMonth, targetMonth, targetMonth));
        if (designation != null && !designation.isBlank()) {
            sql.append(" AND m.designation = ?");
            params.add(designation);
        }
        sql.append(" ORDER BY m.name ASC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()), "month", targetMonth);
    }

    @GetMapping("/mechanic-pm-work-masters/{id}/transactions")
    public Map<String, Object> getMechanicPmWorkTransactions(@PathVariable Long id,
                                                             @RequestParam(required = false) String month) {
        permissionService.require("MechanicPmWorkMaster-index");
        String targetMonth = (month == null || month.isBlank()) ? LocalDate.now().toString().substring(0, 7) : month;
        List<Map<String, Object>> jcTasks = jdbc.queryForList(
                "SELECT t.*, jc.job_card_no, jc.truck_no, jc.level FROM job_card_tasks_mechanism t " +
                        "JOIN job_cards jc ON jc.id = t.job_card_id WHERE (t.lead_mechanic_id = ? OR t.helper_mechanic_id = ?) " +
                        "AND DATE_FORMAT(COALESCE(t.ended_at, t.started_at, t.created_at),'%Y-%m')=? ORDER BY t.id DESC",
                id, id, targetMonth
        );
        List<Map<String, Object>> mwoTasks = jdbc.queryForList(
                "SELECT mt.*, mwo.mwo_no, mwo.asset_code, mwo.machine_tool FROM machine_work_order_tasks mt " +
                        "JOIN machine_work_orders mwo ON mwo.id = mt.machine_work_order_id WHERE (mt.lead_mechanic_id = ? OR mt.helper_mechanic_id = ?) " +
                        "AND DATE_FORMAT(COALESCE(mt.ended_at, mt.started_at, mt.created_at),'%Y-%m')=? ORDER BY mt.id DESC",
                id, id, targetMonth
        );
        return Map.of("jcTasks", jcTasks, "mwoTasks", mwoTasks, "month", targetMonth);
    }

    private String reqStr(Map<String, Object> body, String key, String msg) {
        String v = str(body.get(key));
        if (v.isEmpty()) throw ApiException.unprocessable(key, msg);
        return v;
    }

    private String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }
    private String nullIfBlank(Object o) { String s = str(o); return s.isEmpty() ? null : s; }
    private Object numOrNull(Object o) {
        String s = str(o);
        if (s.isEmpty()) return null;
        try { return Long.parseLong(s); } catch (Exception e) { return null; }
    }
    private int intVal(Object o, int def) {
        String s = str(o);
        if (s.isEmpty()) return def;
        try { return Integer.parseInt(s); } catch (Exception e) { return def; }
    }
    private BigDecimal dec(Object o, BigDecimal def) {
        String s = str(o);
        if (s.isEmpty()) return def;
        try { return new BigDecimal(s); } catch (Exception e) { return def; }
    }
}
