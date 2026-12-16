package com.servicemanagement.controller;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.AuditLogService;
import com.servicemanagement.common.ExportService;
import com.servicemanagement.common.FileStorageService;
import com.servicemanagement.security.PermissionService;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminVehicleMasterController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final AuditLogService auditLogService;
    private final ExportService exportService;
    private final FileStorageService fileStorageService;

    public AdminVehicleMasterController(JdbcTemplate jdbc, PermissionService permissionService, AuditLogService auditLogService, ExportService exportService, FileStorageService fileStorageService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.auditLogService = auditLogService;
        this.exportService = exportService;
        this.fileStorageService = fileStorageService;
    }

    // ===================== CONNECTED VEHICLES =====================

    @GetMapping("/vehicles/filter-options")
    public Map<String, Object> vehicleFilterOptions() {
        permissionService.requireAny("VehicleMaster-index", "NonConnectedVehicleMaster-index");
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("makes", jdbc.queryForList("SELECT DISTINCT make FROM vehicle_masters WHERE make IS NOT NULL AND make <> '' ORDER BY make", String.class));
        res.put("models", jdbc.queryForList("SELECT DISTINCT vehicle_model FROM vehicle_masters WHERE vehicle_model IS NOT NULL AND vehicle_model <> '' ORDER BY vehicle_model", String.class));
        res.put("branches", jdbc.queryForList("SELECT DISTINCT branch FROM vehicle_masters WHERE branch IS NOT NULL AND branch <> '' ORDER BY branch", String.class));
        res.put("branchMasters", jdbc.queryForList("SELECT id, branch_name FROM branch_masters ORDER BY branch_name"));
        res.put("fleetOwners", jdbc.queryForList("SELECT id, fleet_owner_name FROM fleet_owner_masters WHERE status='active' ORDER BY fleet_owner_name"));
        res.put("applications", jdbc.queryForList("SELECT id, name FROM vehicle_applications ORDER BY name"));
        res.put("makeMasters", jdbc.queryForList("SELECT id, make_name FROM make_masters WHERE status='active' ORDER BY make_name"));
        res.put("modelMasters", jdbc.queryForList("SELECT mm.id, mm.make_id, mm.model_name, mk.make_name FROM model_masters mm LEFT JOIN make_masters mk ON mk.id = mm.make_id WHERE mm.status='active' ORDER BY mm.model_name"));
        res.put("states", jdbc.queryForList("SELECT DISTINCT state FROM city_state WHERE state IS NOT NULL AND state <> '' ORDER BY state", String.class));
        return res;
    }

    @GetMapping("/vehicles/geo/cities")
    public Map<String, Object> geoCities(@RequestParam(required = false) String state) {
        if (state == null || state.isBlank()) {
            return Map.of("data", jdbc.queryForList("SELECT DISTINCT city FROM city_state WHERE city IS NOT NULL AND city <> '' ORDER BY city", String.class));
        }
        return Map.of("data", jdbc.queryForList("SELECT DISTINCT city FROM city_state WHERE state = ? AND city IS NOT NULL AND city <> '' ORDER BY city", String.class, state));
    }

    @GetMapping("/vehicles")
    public Map<String, Object> listVehicles(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String make,
            @RequestParam(required = false) String vehicle_model,
            @RequestParam(required = false) String vehicle_type,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) String status) {
        permissionService.require("VehicleMaster-index");
        StringBuilder sql = new StringBuilder(
                "SELECT vm.*, fo.fleet_owner_name FROM vehicle_masters vm " +
                        "LEFT JOIN fleet_owner_masters fo ON fo.id = vm.fleet_owner_id WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (vm.reg_no LIKE ? OR vm.vin_no LIKE ? OR vm.vehicle_model LIKE ? OR vm.make LIKE ?)");
            String like = "%" + search.trim() + "%";
            params.addAll(List.of(like, like, like, like));
        }
        if (make != null && !make.isBlank()) { sql.append(" AND vm.make = ?"); params.add(make); }
        if (vehicle_model != null && !vehicle_model.isBlank()) { sql.append(" AND vm.vehicle_model = ?"); params.add(vehicle_model); }
        if (vehicle_type != null && !vehicle_type.isBlank()) { sql.append(" AND vm.vehicle_type = ?"); params.add(vehicle_type); }
        if (branch != null && !branch.isBlank()) { sql.append(" AND vm.branch = ?"); params.add(branch); }
        if (status != null && !status.isBlank()) { sql.append(" AND vm.admin_status = ?"); params.add(status); }
        sql.append(" ORDER BY vm.id DESC");
        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());
        Map<String, Object> summary = jdbc.queryForMap(
                "SELECT COUNT(*) AS total_vehicles, " +
                        "SUM(CASE WHEN admin_status IS NULL OR admin_status <> 'inactive' THEN 1 ELSE 0 END) AS active_count, " +
                        "SUM(CASE WHEN admin_status = 'inactive' THEN 1 ELSE 0 END) AS inactive_count, " +
                        "COALESCE(SUM(odometer_reading), 0) AS total_odometer FROM vehicle_masters");
        return Map.of("data", rows, "summary", summary);
    }

    @GetMapping("/vehicles/export")
    public ResponseEntity<byte[]> exportVehicles() {
        permissionService.require("VehicleMaster-index");
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, reg_no, vin_no, make, vehicle_model, branch, fuel_type, odometer_reading, admin_status FROM vehicle_masters ORDER BY id DESC"
        );
        return exportService.toExcelFromMaps("connected-vehicles.xlsx", "Connected Vehicles",
                List.of("ID", "Reg No", "VIN No", "Make", "Model", "Branch", "Fuel Type", "Odometer", "Status"),
                List.of("id", "reg_no", "vin_no", "make", "vehicle_model", "branch", "fuel_type", "odometer_reading", "admin_status"),
                rows);
    }

    @GetMapping("/vehicles/{id}")
    public Map<String, Object> getVehicle(@PathVariable Long id) {
        permissionService.requireAny("VehicleMaster-index", "VehicleMaster-edit");
        Map<String, Object> v = jdbc.queryForList(
                "SELECT vm.*, fo.fleet_owner_name FROM vehicle_masters vm LEFT JOIN fleet_owner_masters fo ON fo.id = vm.fleet_owner_id WHERE vm.id = ?",
                id
        ).stream().findFirst().orElseThrow(() -> ApiException.notFound("Vehicle not found."));
        List<Map<String, Object>> docs = jdbc.queryForList(
                "SELECT * FROM vehicle_documents WHERE vehicle_kind = 'connected' AND vehicle_id = ? ORDER BY id DESC", id
        );
        List<Map<String, Object>> odom = jdbc.queryForList(
                "SELECT * FROM vehicle_odometer_histories WHERE reg_no = ? ORDER BY id DESC LIMIT 20",
                v.get("reg_no")
        );
        v.put("documents", docs);
        v.put("odometer_histories", odom);
        return v;
    }

    @PostMapping("/vehicles")
    @Transactional
    public Map<String, Object> createVehicle(@RequestBody Map<String, Object> body) {
        permissionService.require("VehicleMaster-create");
        String regNo = reqStr(body, "reg_no", "Registration No is required.").toUpperCase();
        String vinNo = reqStr(body, "vin_no", "VIN No is required.").toUpperCase();
        checkVehicleDuplicates(regNo, vinNo, null, null);

        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO vehicle_masters (fleet_owner_id, make, vehicle_model, branch, vin_no, reg_no, registration_date, maker_year_month, purchase_date, purchase_time, engine_no, fuel_type, vehicle_application, vehicle_code, vehicle_type, communication_type, vehicle_lob, owner_name, tonnage, registration_address, state, district, city, specifications, laden_weight, unladen_weight, owned_outside, odometer_reading, fitness_number, fitness_valid_upto, fitness_date, puc_valid_upto, insurance_company, insurance_policy_number, insurance_valid_upto, amc_number, amc_expiry_date, amc_expiry_km, amc_type, dealer_name, invoice_date, invoice_number, permit, permit_number, permit_valid_upto, servicing_duration_months, servicing_remark, admin_status, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setObject(1, num(body.get("fleet_owner_id")));
            ps.setString(2, str(body.get("make")));
            ps.setString(3, str(body.get("vehicle_model")));
            ps.setString(4, str(body.get("branch")));
            ps.setString(5, vinNo);
            ps.setString(6, regNo);
            ps.setObject(7, nullBlank(body.get("registration_date")));
            ps.setObject(8, nullBlank(body.get("maker_year_month")));
            ps.setObject(9, nullBlank(body.get("purchase_date")));
            ps.setObject(10, nullBlank(body.get("purchase_time")));
            ps.setString(11, str(body.get("engine_no")));
            ps.setString(12, str(body.get("fuel_type")));
            ps.setString(13, str(body.get("vehicle_application")));
            ps.setString(14, str(body.get("vehicle_code")));
            ps.setString(15, str(body.getOrDefault("vehicle_type", "Truck")));
            ps.setString(16, str(body.getOrDefault("communication_type", "Connected")));
            ps.setString(17, str(body.get("vehicle_lob")));
            ps.setString(18, str(body.get("owner_name")));
            ps.setString(19, str(body.get("tonnage")));
            ps.setString(20, str(body.get("registration_address")));
            ps.setString(21, str(body.get("state")));
            ps.setString(22, str(body.get("district")));
            ps.setString(23, str(body.get("city")));
            ps.setString(24, str(body.get("specifications")));
            ps.setString(25, str(body.get("laden_weight")));
            ps.setString(26, str(body.get("unladen_weight")));
            ps.setString(27, str(body.get("owned_outside")));
            ps.setObject(28, num(body.get("odometer_reading")));
            ps.setString(29, str(body.get("fitness_number")));
            ps.setObject(30, nullBlank(body.get("fitness_valid_upto")));
            ps.setObject(31, nullBlank(body.get("fitness_date")));
            ps.setObject(32, nullBlank(body.get("puc_valid_upto")));
            ps.setString(33, str(body.get("insurance_company")));
            ps.setString(34, str(body.get("insurance_policy_number")));
            ps.setObject(35, nullBlank(body.get("insurance_valid_upto")));
            ps.setString(36, str(body.get("amc_number")));
            ps.setObject(37, nullBlank(body.get("amc_expiry_date")));
            ps.setString(38, str(body.get("amc_expiry_km")));
            ps.setString(39, str(body.get("amc_type")));
            ps.setString(40, str(body.get("dealer_name")));
            ps.setObject(41, nullBlank(body.get("invoice_date")));
            ps.setString(42, str(body.get("invoice_number")));
            ps.setString(43, str(body.get("permit")));
            ps.setString(44, str(body.get("permit_number")));
            ps.setObject(45, nullBlank(body.get("permit_valid_upto")));
            ps.setObject(46, num(body.get("servicing_duration_months")));
            ps.setString(47, str(body.get("servicing_remark")));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        auditLogService.log("App\\Models\\VehicleMaster", id, "created", "Created connected vehicle " + regNo, null, body);
        return getVehicle(id);
    }

    @PutMapping("/vehicles/{id}")
    @Transactional
    public Map<String, Object> updateVehicle(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("VehicleMaster-edit");
        Map<String, Object> existing = getVehicle(id);
        String regNo = reqStr(body, "reg_no", "Registration No is required.").toUpperCase();
        String vinNo = reqStr(body, "vin_no", "VIN No is required.").toUpperCase();
        checkVehicleDuplicates(regNo, vinNo, id, null);

        jdbc.update(
                "UPDATE vehicle_masters SET fleet_owner_id=?, make=?, vehicle_model=?, branch=?, vin_no=?, reg_no=?, registration_date=?, maker_year_month=?, purchase_date=?, purchase_time=?, engine_no=?, fuel_type=?, vehicle_application=?, vehicle_code=?, vehicle_type=?, communication_type=?, vehicle_lob=?, owner_name=?, tonnage=?, registration_address=?, state=?, district=?, city=?, specifications=?, laden_weight=?, unladen_weight=?, owned_outside=?, odometer_reading=?, fitness_number=?, fitness_valid_upto=?, fitness_date=?, puc_valid_upto=?, insurance_company=?, insurance_policy_number=?, insurance_valid_upto=?, amc_number=?, amc_expiry_date=?, amc_expiry_km=?, amc_type=?, dealer_name=?, invoice_date=?, invoice_number=?, permit=?, permit_number=?, permit_valid_upto=?, servicing_duration_months=?, servicing_remark=?, updated_at=NOW() WHERE id=?",
                num(body.get("fleet_owner_id")), str(body.get("make")), str(body.get("vehicle_model")),
                str(body.get("branch")), vinNo, regNo, nullBlank(body.get("registration_date")),
                nullBlank(body.get("maker_year_month")), nullBlank(body.get("purchase_date")), nullBlank(body.get("purchase_time")),
                str(body.get("engine_no")), str(body.get("fuel_type")), str(body.get("vehicle_application")),
                str(body.get("vehicle_code")), str(body.getOrDefault("vehicle_type", "Truck")),
                str(body.getOrDefault("communication_type", "Connected")),
                str(body.get("vehicle_lob")), str(body.get("owner_name")), str(body.get("tonnage")),
                str(body.get("registration_address")), str(body.get("state")), str(body.get("district")), str(body.get("city")),
                str(body.get("specifications")), str(body.get("laden_weight")), str(body.get("unladen_weight")), str(body.get("owned_outside")),
                num(body.get("odometer_reading")), str(body.get("fitness_number")), nullBlank(body.get("fitness_valid_upto")), nullBlank(body.get("fitness_date")),
                nullBlank(body.get("puc_valid_upto")), str(body.get("insurance_company")), str(body.get("insurance_policy_number")),
                nullBlank(body.get("insurance_valid_upto")), str(body.get("amc_number")), nullBlank(body.get("amc_expiry_date")),
                str(body.get("amc_expiry_km")), str(body.get("amc_type")),
                str(body.get("dealer_name")), nullBlank(body.get("invoice_date")), str(body.get("invoice_number")),
                str(body.get("permit")), str(body.get("permit_number")), nullBlank(body.get("permit_valid_upto")),
                num(body.get("servicing_duration_months")), str(body.get("servicing_remark")), id
        );
        auditLogService.log("App\\Models\\VehicleMaster", id, "updated", "Updated connected vehicle " + regNo, existing, body);
        return getVehicle(id);
    }

    @PostMapping("/vehicles/{id}/activate")
    public Map<String, Object> activateVehicle(@PathVariable Long id) {
        permissionService.requireAny("VehicleMaster-activate", "VehicleMaster-action");
        jdbc.update("UPDATE vehicle_masters SET admin_status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Vehicle activated.");
    }

    @PostMapping("/vehicles/{id}/inactivate")
    public Map<String, Object> inactivateVehicle(@PathVariable Long id) {
        permissionService.requireAny("VehicleMaster-inactivate", "VehicleMaster-action");
        jdbc.update("UPDATE vehicle_masters SET admin_status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Vehicle inactivated.");
    }

    @PostMapping("/vehicles/{id}/scheduled-servicing")
    public Map<String, Object> updateVehicleServicing(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("VehicleMaster-edit");
        jdbc.update("UPDATE vehicle_masters SET servicing_duration_months=?, servicing_remark=?, updated_at=NOW() WHERE id=?",
                num(body.get("servicing_duration_months")), str(body.get("servicing_remark")), id);
        return Map.of("message", "Scheduled servicing updated.");
    }

    @DeleteMapping("/vehicles/{id}")
    public Map<String, Object> deleteVehicle(@PathVariable Long id) {
        permissionService.require("VehicleMaster-delete");
        jdbc.update("DELETE FROM vehicle_masters WHERE id=?", id);
        return Map.of("message", "Vehicle deleted.");
    }

    // ===================== NON-CONNECTED VEHICLES =====================

    @GetMapping("/non-connected-vehicles")
    public Map<String, Object> listNonConnectedVehicles(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status) {
        permissionService.require("NonConnectedVehicleMaster-index");
        StringBuilder sql = new StringBuilder(
                "SELECT ncv.*, fo.fleet_owner_name FROM non_connected_vehicles ncv " +
                        "LEFT JOIN fleet_owner_masters fo ON fo.id = ncv.fleet_owner_id WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (ncv.reg_no LIKE ? OR ncv.vin_no LIKE ? OR ncv.vehicle_model LIKE ? OR ncv.make LIKE ?)");
            String like = "%" + search.trim() + "%";
            params.addAll(List.of(like, like, like, like));
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND ncv.status = ?");
            params.add(status);
        }
        sql.append(" ORDER BY ncv.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/non-connected-vehicles/export")
    public ResponseEntity<byte[]> exportNonConnectedVehicles() {
        permissionService.require("NonConnectedVehicleMaster-index");
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, reg_no, vin_no, make, vehicle_model, branch, fuel_type, odometer_reading, status, is_subscribed FROM non_connected_vehicles ORDER BY id DESC"
        );
        return exportService.toExcelFromMaps("non-connected-vehicles.xlsx", "Non Connected Vehicles",
                List.of("ID", "Reg No", "VIN No", "Make", "Model", "Branch", "Fuel Type", "Odometer", "Status", "Subscribed"),
                List.of("id", "reg_no", "vin_no", "make", "vehicle_model", "branch", "fuel_type", "odometer_reading", "status", "is_subscribed"),
                rows);
    }

    @GetMapping("/non-connected-vehicles/{id}")
    public Map<String, Object> getNonConnectedVehicle(@PathVariable Long id) {
        permissionService.requireAny("NonConnectedVehicleMaster-index", "NonConnectedVehicleMaster-edit");
        Map<String, Object> v = jdbc.queryForList(
                "SELECT ncv.*, fo.fleet_owner_name FROM non_connected_vehicles ncv LEFT JOIN fleet_owner_masters fo ON fo.id = ncv.fleet_owner_id WHERE ncv.id = ?",
                id
        ).stream().findFirst().orElseThrow(() -> ApiException.notFound("Non-connected vehicle not found."));
        v.put("documents", jdbc.queryForList("SELECT * FROM vehicle_documents WHERE vehicle_kind = 'non_connected' AND vehicle_id = ? ORDER BY id DESC", id));
        return v;
    }

    @PostMapping("/non-connected-vehicles")
    @Transactional
    public Map<String, Object> createNonConnectedVehicle(@RequestBody Map<String, Object> body) {
        permissionService.require("NonConnectedVehicleMaster-create");
        String regNo = reqStr(body, "reg_no", "Registration No is required.").toUpperCase();
        String vinNo = reqStr(body, "vin_no", "VIN No is required.").toUpperCase();
        checkVehicleDuplicates(regNo, vinNo, null, null);

        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO non_connected_vehicles (fleet_owner_id, make, vehicle_model, branch, vin_no, reg_no, registration_date, maker_year_month, purchase_date, purchase_time, engine_no, fuel_type, vehicle_application, vehicle_code, vehicle_type, vehicle_category, vehicle_lob, owner_name, tonnage, registration_address, state, district, city, specifications, laden_weight, unladen_weight, axle_count, odometer_reading, fitness_number, fitness_valid_upto, fitness_date, puc_valid_upto, insurance_company, insurance_policy_number, insurance_valid_upto, amc_number, amc_expiry_date, amc_expiry_km, amc_type, dealer_name, invoice_date, invoice_number, permit, permit_number, permit_valid_upto, servicing_duration_months, servicing_remark, status, admin_status, remark, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 'active', ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setObject(1, num(body.get("fleet_owner_id")));
            ps.setString(2, str(body.get("make")));
            ps.setString(3, str(body.get("vehicle_model")));
            ps.setString(4, str(body.get("branch")));
            ps.setString(5, vinNo);
            ps.setString(6, regNo);
            ps.setObject(7, nullBlank(body.get("registration_date")));
            ps.setObject(8, nullBlank(body.get("maker_year_month")));
            ps.setObject(9, nullBlank(body.get("purchase_date")));
            ps.setObject(10, nullBlank(body.get("purchase_time")));
            ps.setString(11, str(body.get("engine_no")));
            ps.setString(12, str(body.get("fuel_type")));
            ps.setString(13, str(body.get("vehicle_application")));
            ps.setString(14, str(body.get("vehicle_code")));
            ps.setString(15, str(body.getOrDefault("vehicle_type", "Truck")));
            ps.setString(16, str(body.get("vehicle_category")));
            ps.setString(17, str(body.get("vehicle_lob")));
            ps.setString(18, str(body.get("owner_name")));
            ps.setString(19, str(body.get("tonnage")));
            ps.setString(20, str(body.get("registration_address")));
            ps.setString(21, str(body.get("state")));
            ps.setString(22, str(body.get("district")));
            ps.setString(23, str(body.get("city")));
            ps.setString(24, str(body.get("specifications")));
            ps.setString(25, str(body.get("laden_weight")));
            ps.setString(26, str(body.get("unladen_weight")));
            ps.setObject(27, num(body.get("axle_count")));
            ps.setObject(28, num(body.get("odometer_reading")));
            ps.setString(29, str(body.get("fitness_number")));
            ps.setObject(30, nullBlank(body.get("fitness_valid_upto")));
            ps.setObject(31, nullBlank(body.get("fitness_date")));
            ps.setObject(32, nullBlank(body.get("puc_valid_upto")));
            ps.setString(33, str(body.get("insurance_company")));
            ps.setString(34, str(body.get("insurance_policy_number")));
            ps.setObject(35, nullBlank(body.get("insurance_valid_upto")));
            ps.setString(36, str(body.get("amc_number")));
            ps.setObject(37, nullBlank(body.get("amc_expiry_date")));
            ps.setString(38, str(body.get("amc_expiry_km")));
            ps.setString(39, str(body.get("amc_type")));
            ps.setString(40, str(body.get("dealer_name")));
            ps.setObject(41, nullBlank(body.get("invoice_date")));
            ps.setString(42, str(body.get("invoice_number")));
            ps.setString(43, str(body.get("permit")));
            ps.setString(44, str(body.get("permit_number")));
            ps.setObject(45, nullBlank(body.get("permit_valid_upto")));
            ps.setObject(46, num(body.get("servicing_duration_months")));
            ps.setString(47, str(body.get("servicing_remark")));
            ps.setString(48, str(body.get("remark")));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        auditLogService.log("App\\Models\\NonConnectedVehicle", id, "created", "Created non-connected vehicle " + regNo, null, body);
        return getNonConnectedVehicle(id);
    }

    @PutMapping("/non-connected-vehicles/{id}")
    @Transactional
    public Map<String, Object> updateNonConnectedVehicle(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("NonConnectedVehicleMaster-edit");
        getNonConnectedVehicle(id);
        String regNo = reqStr(body, "reg_no", "Registration No is required.").toUpperCase();
        String vinNo = reqStr(body, "vin_no", "VIN No is required.").toUpperCase();
        checkVehicleDuplicates(regNo, vinNo, null, id);

        jdbc.update(
                "UPDATE non_connected_vehicles SET fleet_owner_id=?, make=?, vehicle_model=?, branch=?, vin_no=?, reg_no=?, registration_date=?, maker_year_month=?, purchase_date=?, purchase_time=?, engine_no=?, fuel_type=?, vehicle_application=?, vehicle_code=?, vehicle_type=?, vehicle_category=?, vehicle_lob=?, owner_name=?, tonnage=?, registration_address=?, state=?, district=?, city=?, specifications=?, laden_weight=?, unladen_weight=?, axle_count=?, odometer_reading=?, fitness_number=?, fitness_valid_upto=?, fitness_date=?, puc_valid_upto=?, insurance_company=?, insurance_policy_number=?, insurance_valid_upto=?, amc_number=?, amc_expiry_date=?, amc_expiry_km=?, amc_type=?, dealer_name=?, invoice_date=?, invoice_number=?, permit=?, permit_number=?, permit_valid_upto=?, servicing_duration_months=?, servicing_remark=?, remark=?, updated_at=NOW() WHERE id=?",
                num(body.get("fleet_owner_id")), str(body.get("make")), str(body.get("vehicle_model")),
                str(body.get("branch")), vinNo, regNo, nullBlank(body.get("registration_date")),
                nullBlank(body.get("maker_year_month")), nullBlank(body.get("purchase_date")), nullBlank(body.get("purchase_time")),
                str(body.get("engine_no")), str(body.get("fuel_type")), str(body.get("vehicle_application")),
                str(body.get("vehicle_code")), str(body.getOrDefault("vehicle_type", "Truck")),
                str(body.get("vehicle_category")), str(body.get("vehicle_lob")), str(body.get("owner_name")),
                str(body.get("tonnage")), str(body.get("registration_address")), str(body.get("state")), str(body.get("district")),
                str(body.get("city")), str(body.get("specifications")), str(body.get("laden_weight")), str(body.get("unladen_weight")),
                num(body.get("axle_count")), num(body.get("odometer_reading")),
                str(body.get("fitness_number")), nullBlank(body.get("fitness_valid_upto")), nullBlank(body.get("fitness_date")),
                nullBlank(body.get("puc_valid_upto")), str(body.get("insurance_company")), str(body.get("insurance_policy_number")),
                nullBlank(body.get("insurance_valid_upto")), str(body.get("amc_number")), nullBlank(body.get("amc_expiry_date")),
                str(body.get("amc_expiry_km")), str(body.get("amc_type")),
                str(body.get("dealer_name")), nullBlank(body.get("invoice_date")), str(body.get("invoice_number")),
                str(body.get("permit")), str(body.get("permit_number")), nullBlank(body.get("permit_valid_upto")),
                num(body.get("servicing_duration_months")), str(body.get("servicing_remark")), str(body.get("remark")), id
        );
        return getNonConnectedVehicle(id);
    }

    @PostMapping("/non-connected-vehicles/{id}/offboard")
    public Map<String, Object> offboardNonConnected(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.requireAny("NonConnectedVehicleMaster-edit", "NonConnectedVehicleMaster-action");
        jdbc.update(
                "UPDATE non_connected_vehicles SET offboard_date=?, offboard_reason=?, offboard_type=?, resale_value=?, resale_date=?, status='inactive', admin_status='inactive', updated_at=NOW() WHERE id=?",
                nullBlank(body.get("offboard_date")), str(body.get("offboard_reason")), str(body.get("offboard_type")),
                nullBlank(body.get("resale_value")), nullBlank(body.get("resale_date")), id);
        return Map.of("message", "Vehicle offboarded.");
    }

    @PostMapping("/non-connected-vehicles/{id}/activate")
    public Map<String, Object> activateNonConnected(@PathVariable Long id) {
        permissionService.requireAny("NonConnectedVehicleMaster-activate", "NonConnectedVehicleMaster-action");
        jdbc.update("UPDATE non_connected_vehicles SET status='active', admin_status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Non-connected vehicle activated.");
    }

    @PostMapping("/non-connected-vehicles/{id}/inactivate")
    public Map<String, Object> inactivateNonConnected(@PathVariable Long id) {
        permissionService.requireAny("NonConnectedVehicleMaster-inactivate", "NonConnectedVehicleMaster-action");
        jdbc.update("UPDATE non_connected_vehicles SET status='inactive', admin_status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Non-connected vehicle inactivated.");
    }

    @PostMapping("/non-connected-vehicles/{id}/subscribe")
    public Map<String, Object> subscribeNonConnected(@PathVariable Long id) {
        permissionService.require("NonConnectedVehicleMaster-subscribe");
        jdbc.update("UPDATE non_connected_vehicles SET is_subscribed=1, subscribed_at=NOW(), updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Vehicle subscribed successfully.");
    }

    @DeleteMapping("/non-connected-vehicles/{id}")
    public Map<String, Object> deleteNonConnected(@PathVariable Long id) {
        permissionService.require("NonConnectedVehicleMaster-delete");
        jdbc.update("DELETE FROM non_connected_vehicles WHERE id=?", id);
        return Map.of("message", "Non-connected vehicle deleted.");
    }

    @PostMapping("/vehicles/{type}/{id}/documents")
    public Map<String, Object> uploadVehicleDocument(
            @PathVariable String type, @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false, defaultValue = "") String remark) {
        String path = fileStorageService.store(file, "vehicle_documents");
        jdbc.update(
                "INSERT INTO vehicle_documents (vehicle_kind, vehicle_id, file_path, original_name, remark, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(), NOW())",
                type, id, path, file.getOriginalFilename(), remark
        );
        return Map.of("message", "Document uploaded.", "file_path", path);
    }

    @DeleteMapping("/vehicles/{type}/{id}/documents/{docId}")
    public Map<String, Object> deleteVehicleDocument(@PathVariable String type, @PathVariable Long id, @PathVariable Long docId) {
        jdbc.update("DELETE FROM vehicle_documents WHERE id = ? AND vehicle_kind = ? AND vehicle_id = ?", docId, type, id);
        return Map.of("message", "Document removed.");
    }

    // ===================== FLEET OWNERS & BRANCHES =====================

    @GetMapping("/fleet-owners")
    public Map<String, Object> listFleetOwners() {
        return Map.of("data", jdbc.queryForList("SELECT * FROM fleet_owner_masters ORDER BY fleet_owner_name ASC"));
    }

    @GetMapping("/branches")
    public Map<String, Object> listBranches() {
        return Map.of("data", jdbc.queryForList("SELECT b.*, fo.fleet_owner_name FROM branch_masters b LEFT JOIN fleet_owner_masters fo ON fo.id = b.fleet_owner_id ORDER BY b.branch_name ASC"));
    }

    private void checkVehicleDuplicates(String regNo, String vinNo, Long ignoreConnectedId, Long ignoreNonConnectedId) {
        if (!vinNo.isEmpty()) {
            Integer c1 = ignoreConnectedId != null
                    ? jdbc.queryForObject("SELECT COUNT(*) FROM vehicle_masters WHERE UPPER(TRIM(vin_no))=? AND id<>?", Integer.class, vinNo, ignoreConnectedId)
                    : jdbc.queryForObject("SELECT COUNT(*) FROM vehicle_masters WHERE UPPER(TRIM(vin_no))=?", Integer.class, vinNo);
            if (c1 != null && c1 > 0) throw ApiException.unprocessable("vin_no", "Vehicle with VIN/Chassis No (" + vinNo + ") already exists in Connected Vehicles!");
            Integer c2 = ignoreNonConnectedId != null
                    ? jdbc.queryForObject("SELECT COUNT(*) FROM non_connected_vehicles WHERE UPPER(TRIM(vin_no))=? AND COALESCE(is_subscribed,0)=0 AND id<>?", Integer.class, vinNo, ignoreNonConnectedId)
                    : jdbc.queryForObject("SELECT COUNT(*) FROM non_connected_vehicles WHERE UPPER(TRIM(vin_no))=? AND COALESCE(is_subscribed,0)=0", Integer.class, vinNo);
            if (c2 != null && c2 > 0) throw ApiException.unprocessable("vin_no", "Vehicle with VIN/Chassis No (" + vinNo + ") already exists in Non Connected Vehicles!");
        }
        if (!regNo.isEmpty() && !"N/A".equalsIgnoreCase(regNo)) {
            Integer c1 = ignoreConnectedId != null
                    ? jdbc.queryForObject("SELECT COUNT(*) FROM vehicle_masters WHERE UPPER(TRIM(reg_no))=? AND id<>?", Integer.class, regNo, ignoreConnectedId)
                    : jdbc.queryForObject("SELECT COUNT(*) FROM vehicle_masters WHERE UPPER(TRIM(reg_no))=?", Integer.class, regNo);
            if (c1 != null && c1 > 0) throw ApiException.unprocessable("reg_no", "Vehicle with Reg No (" + regNo + ") already exists in Connected Vehicles!");
            Integer c2 = ignoreNonConnectedId != null
                    ? jdbc.queryForObject("SELECT COUNT(*) FROM non_connected_vehicles WHERE UPPER(TRIM(reg_no))=? AND COALESCE(is_subscribed,0)=0 AND id<>?", Integer.class, regNo, ignoreNonConnectedId)
                    : jdbc.queryForObject("SELECT COUNT(*) FROM non_connected_vehicles WHERE UPPER(TRIM(reg_no))=? AND COALESCE(is_subscribed,0)=0", Integer.class, regNo);
            if (c2 != null && c2 > 0) throw ApiException.unprocessable("reg_no", "Vehicle with Reg No (" + regNo + ") already exists in Non Connected Vehicles!");
        }
    }

    private String reqStr(Map<String, Object> body, String key, String msg) {
        String v = str(body.get(key));
        if (v.isEmpty()) throw ApiException.unprocessable(key, msg);
        return v;
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private Object nullBlank(Object o) {
        if (o == null) return null;
        String s = String.valueOf(o).trim();
        return s.isEmpty() ? null : s;
    }

    private Object num(Object o) {
        if (o == null) return null;
        String s = String.valueOf(o).trim();
        if (s.isEmpty()) return null;
        try { return Long.parseLong(s); } catch (Exception e) {
            try { return Double.parseDouble(s); } catch (Exception e2) { return null; }
        }
    }
}
