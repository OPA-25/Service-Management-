package com.servicemanagement.controller;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.AuditLogService;
import com.servicemanagement.common.NumberSeriesService;
import com.servicemanagement.security.PermissionService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminPmAndBookingController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final AuditLogService auditLogService;
    private final NumberSeriesService numberSeriesService;

    public AdminPmAndBookingController(JdbcTemplate jdbc, PermissionService permissionService, AuditLogService auditLogService, NumberSeriesService numberSeriesService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.auditLogService = auditLogService;
        this.numberSeriesService = numberSeriesService;
    }

    // ===================== PM SCHEDULER =====================

    @GetMapping("/pm-schedulers")
    public Map<String, Object> listPmSchedulers(@RequestParam(required = false) String status,
                                                @RequestParam(required = false) String status_filter,
                                                @RequestParam(required = false) String service_type,
                                                @RequestParam(required = false) String service_type_filter,
                                                @RequestParam(required = false) String level_filter,
                                                @RequestParam(required = false) String availability_filter,
                                                @RequestParam(required = false) String vehicle_type_filter,
                                                @RequestParam(required = false) String search) {
        permissionService.require("PmScheduler-index");
        String st = str(status_filter).isEmpty() ? str(status) : str(status_filter);
        String stype = str(service_type_filter).isEmpty() ? str(service_type) : str(service_type_filter);

        StringBuilder sql = new StringBuilder("SELECT * FROM pm_schedulers WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (!st.isEmpty()) {
            sql.append(" AND status = ?");
            params.add(st);
        }
        if (!stype.isEmpty()) {
            sql.append(" AND LOWER(service_type) = ?");
            params.add(stype.toLowerCase());
        }
        if (level_filter != null && !level_filter.isBlank()) {
            sql.append(" AND level = ?");
            params.add(level_filter.trim());
        }
        if (availability_filter != null && !availability_filter.isBlank()) {
            sql.append(" AND availability = ?");
            params.add(availability_filter.trim());
        }
        if (vehicle_type_filter != null && !vehicle_type_filter.isBlank()) {
            sql.append(" AND vehicle_type = ?");
            params.add(vehicle_type_filter.trim());
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (truck_no LIKE ? OR make_model LIKE ? OR level LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        sql.append(" ORDER BY id DESC");
        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());
        // Add split make / model and compute km_to_due dynamically
        for (Map<String, Object> r : rows) {
            String mm = Objects.toString(r.get("make_model"), "");
            String[] parts = mm.split("\\s+", 2);
            r.put("make_name", parts.length > 0 ? parts[0] : "-");
            r.put("model_name", parts.length > 1 ? parts[1] : mm);
            if (r.get("next_due_km") instanceof Number nd && r.get("odometer") instanceof Number od) {
                r.put("km_to_due", nd.intValue() - od.intValue());
            }
        }
        List<Map<String, Object>> allRows = jdbc.queryForList("SELECT status, availability FROM pm_schedulers");
        long overdue = allRows.stream().filter(x -> "Overdue".equalsIgnoreCase(Objects.toString(x.get("status"), ""))).count();
        long dueSoon = allRows.stream().filter(x -> "Due Soon".equalsIgnoreCase(Objects.toString(x.get("status"), ""))).count();
        long okCount = allRows.stream().filter(x -> "OK".equalsIgnoreCase(Objects.toString(x.get("status"), ""))).count();
        long availCount = allRows.stream().filter(x -> Objects.toString(x.get("availability"), "").toLowerCase().contains("available")
                || Objects.toString(x.get("availability"), "").toLowerCase().contains("idle")).count();

        List<Map<String, Object>> levels = jdbc.queryForList("SELECT * FROM pm_level_masters WHERE status='active' ORDER BY every_nth_service, id");
        List<Map<String, Object>> trucks = getAllActiveTrucks();
        List<String> filterLevels = jdbc.queryForList("SELECT DISTINCT level FROM pm_schedulers WHERE level IS NOT NULL AND level <> '' ORDER BY level", String.class);
        List<String> filterAvail = jdbc.queryForList("SELECT DISTINCT availability FROM pm_schedulers WHERE availability IS NOT NULL AND availability <> '' ORDER BY availability", String.class);

        Map<String, Object> summary = Map.of(
                "total", allRows.size(),
                "overdue", overdue,
                "due_soon", dueSoon,
                "ok", okCount,
                "available", availCount
        );
        return Map.of(
                "data", rows,
                "summary", summary,
                "levels", levels,
                "trucks", trucks,
                "filterLevels", filterLevels,
                "filterAvailabilities", filterAvail
        );
    }

    @GetMapping("/pm-schedulers/latest-odometer")
    public Map<String, Object> latestOdometer(@RequestParam String truck_no) {
        permissionService.require("PmScheduler-index");
        String truck = truck_no.trim().toUpperCase();
        Integer odom = resolveLatestOdometer(truck);
        return Map.of("success", true, "truck_no", truck, "odometer", odom);
    }

    @GetMapping("/pm-schedulers/due-suggestion")
    public Map<String, Object> dueSuggestion(@RequestParam String truck_no,
                                             @RequestParam(required = false) String make_model,
                                             @RequestParam(required = false) String level) {
        permissionService.require("PmScheduler-index");
        String truck = truck_no.trim().toUpperCase();
        int currentOdom = resolveLatestOdometer(truck);

        // Determine upcoming PM level from completed Preventive Job Cards
        Integer completedCount = jdbc.queryForObject(
                "SELECT COUNT(*) FROM job_cards WHERE truck_no = ? AND LOWER(job_type) = 'preventive' AND status IN ('Completed','Closed')",
                Integer.class, truck
        );
        int nextServiceNo = (completedCount != null ? completedCount : 0) + 1;
        List<Map<String, Object>> activeLevels = jdbc.queryForList(
                "SELECT * FROM pm_level_masters WHERE status='active' AND COALESCE(every_nth_service, 0) > 0 ORDER BY every_nth_service DESC"
        );
        String upcomingLevel = "PM-A";
        for (Map<String, Object> lvl : activeLevels) {
            int nth = ((Number) lvl.get("every_nth_service")).intValue();
            if (nth > 0 && nextServiceNo % nth == 0) {
                upcomingLevel = Objects.toString(lvl.get("pm_code"), "PM-A");
                break;
            }
        }
        String resolvedLevel = (level != null && !level.isBlank()) ? level.trim() : upcomingLevel;
        int intervalKm = 15000;
        List<Map<String, Object>> lvlRows = jdbc.queryForList("SELECT every_km FROM pm_level_masters WHERE pm_code = ? LIMIT 1", resolvedLevel);
        if (!lvlRows.isEmpty() && lvlRows.get(0).get("every_km") != null) {
            int ek = ((Number) lvlRows.get(0).get("every_km")).intValue();
            if (ek > 0) intervalKm = ek;
        }
        int nextDueKm = currentOdom + intervalKm;
        LocalDate nextDueDate = LocalDate.now().plusDays(90);
        return Map.of(
                "success", true,
                "truck_no", truck,
                "level", resolvedLevel,
                "upcoming_level", upcomingLevel,
                "current_odometer", currentOdom,
                "interval_km", intervalKm,
                "next_due_km", nextDueKm,
                "next_due_date", nextDueDate.toString(),
                "hint", "Current odometer " + currentOdom + " km + " + resolvedLevel + " (" + intervalKm + " km) = " + nextDueKm + " km"
        );
    }

    @PostMapping("/pm-schedulers")
    @Transactional
    public Map<String, Object> createPmScheduler(@RequestBody Map<String, Object> body) {
        permissionService.require("PmScheduler-create");
        String truckNo = reqStr(body, "truck_no", "Truck number is required.").toUpperCase();
        String serviceType = str(body.getOrDefault("service_type", "preventive")).toLowerCase();
        String level = str(body.get("level"));
        if (level.isEmpty()) {
            level = switch (serviceType) {
                case "breakdown" -> "Breakdown";
                case "accident" -> "Accident";
                case "tyre" -> "Tyre";
                case "qc" -> "QC";
                default -> "PM-A";
            };
        }

        int odom = intVal(body.get("odometer"), resolveLatestOdometer(truckNo));
        int nextDueKm = intVal(body.get("next_due_km"), odom + 15000);
        int kmToDue = nextDueKm - odom;
        String status = str(body.get("status"));
        if (status.isEmpty()) {
            status = kmToDue <= 0 ? "Overdue" : (kmToDue <= 1000 ? "Due Soon" : "OK");
        }
        String makeModel = str(body.get("make_model"));
        String vehicleType = str(body.getOrDefault("vehicle_type", "Connected"));
        if (makeModel.isEmpty()) {
            Map<String, Object> info = lookupTruckInfo(truckNo);
            makeModel = Objects.toString(info.get("make_model"), "");
            vehicleType = Objects.toString(info.get("vehicle_type"), vehicleType);
        }

        String nextDueDate = str(body.getOrDefault("next_due_date", LocalDate.now().plusDays(90).format(DateTimeFormatter.ofPattern("dd-MMM-yy", Locale.ENGLISH))));
        String finalLevel = level;
        String finalMakeModel = makeModel;
        String finalVehicleType = vehicleType;
        String finalStatus = status;

        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO pm_schedulers (truck_no, make_model, vehicle_type, service_type, variant, deployment, odometer, last_pm_date, last_pm_km, next_due_km, next_due_date, km_to_due, level, status, availability, remarks, selected, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, truckNo);
            ps.setString(2, finalMakeModel);
            ps.setString(3, finalVehicleType);
            ps.setString(4, serviceType);
            ps.setString(5, str(body.get("variant")));
            ps.setString(6, str(body.getOrDefault("deployment", "Fixed Contract")));
            ps.setInt(7, odom);
            ps.setString(8, str(body.get("last_pm_date")));
            ps.setString(9, str(body.get("last_pm_km")));
            ps.setInt(10, nextDueKm);
            ps.setString(11, nextDueDate);
            ps.setInt(12, kmToDue);
            ps.setString(13, finalLevel);
            ps.setString(14, finalStatus);
            ps.setString(15, str(body.getOrDefault("availability", "Idle at yard")));
            ps.setString(16, str(body.get("remarks")));
            return ps;
        }, kh);
        Long schedId = kh.getKey().longValue();

        // Also create a service booking if requested
        if (Boolean.parseBoolean(String.valueOf(body.getOrDefault("create_booking", "true")))) {
            jdbc.update(
                    "INSERT INTO service_bookings (pm_scheduler_id, truck_no, make_model, vehicle_type, deployment, odometer, level, service_type, next_due_km, next_due_date, status, remarks, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, NOW(), NOW())",
                    schedId, truckNo, finalMakeModel, finalVehicleType,
                    str(body.getOrDefault("deployment", "Fixed Contract")), odom, finalLevel, serviceType,
                    nextDueKm, nextDueDate, str(body.get("remarks"))
            );
        }
        return jdbc.queryForMap("SELECT * FROM pm_schedulers WHERE id = ?", schedId);
    }

    @PostMapping("/pm-schedulers/{id}/cancel-request")
    public Map<String, Object> cancelPmRequest(@PathVariable Long id) {
        permissionService.requireAny("PmScheduler-edit", "PmScheduler-action");
        jdbc.update("UPDATE pm_schedulers SET status='Cancelled', closed_at=NOW(), updated_at=NOW() WHERE id=?", id);
        jdbc.update("UPDATE service_bookings SET status='Cancelled', updated_at=NOW() WHERE pm_scheduler_id=? AND status IN ('Pending','On Hold')", id);
        return Map.of("message", "PM request cancelled.");
    }

    // ===================== BOOK SERVICE =====================

    @GetMapping("/book-services")
    public Map<String, Object> listServiceBookings(@RequestParam(required = false) String status,
                                                   @RequestParam(required = false) String status_filter,
                                                   @RequestParam(required = false) String level_filter,
                                                   @RequestParam(required = false) String vehicle_type_filter,
                                                   @RequestParam(required = false) String date_from,
                                                   @RequestParam(required = false) String date_to,
                                                   @RequestParam(required = false) String search) {
        permissionService.require("BookService-index");
        String st = str(status_filter).isEmpty() ? str(status) : str(status_filter);
        StringBuilder sql = new StringBuilder(
                "SELECT sb.*, jc.job_card_no FROM service_bookings sb LEFT JOIN job_cards jc ON jc.id = sb.job_card_id WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (!st.isEmpty()) {
            sql.append(" AND sb.status = ?");
            params.add(st);
        }
        if (level_filter != null && !level_filter.isBlank()) {
            sql.append(" AND sb.level = ?");
            params.add(level_filter.trim());
        }
        if (vehicle_type_filter != null && !vehicle_type_filter.isBlank()) {
            sql.append(" AND sb.vehicle_type = ?");
            params.add(vehicle_type_filter.trim());
        }
        if (date_from != null && !date_from.isBlank()) {
            sql.append(" AND DATE(sb.created_at) >= ?");
            params.add(date_from.trim());
        }
        if (date_to != null && !date_to.isBlank()) {
            sql.append(" AND DATE(sb.created_at) <= ?");
            params.add(date_to.trim());
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (sb.truck_no LIKE ? OR sb.make_model LIKE ? OR sb.level LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        sql.append(" ORDER BY sb.id DESC");
        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), params.toArray());
        for (Map<String, Object> r : rows) {
            String mm = Objects.toString(r.get("make_model"), "");
            String[] parts = mm.split("\\s+", 2);
            r.put("make_name", parts.length > 0 ? parts[0] : "-");
            r.put("model_name", parts.length > 1 ? parts[1] : mm);
        }
        List<Map<String, Object>> allBookings = jdbc.queryForList("SELECT status, job_card_id FROM service_bookings");
        Map<String, Object> summary = Map.of(
                "total", allBookings.size(),
                "pending", allBookings.stream().filter(b -> "Pending".equalsIgnoreCase(Objects.toString(b.get("status"), ""))).count(),
                "approved", allBookings.stream().filter(b -> "Approved".equalsIgnoreCase(Objects.toString(b.get("status"), ""))).count(),
                "rejected", allBookings.stream().filter(b -> "Rejected".equalsIgnoreCase(Objects.toString(b.get("status"), ""))).count(),
                "with_job_cards", allBookings.stream().filter(b -> b.get("job_card_id") != null).count()
        );
        return Map.of(
                "data", rows,
                "summary", summary,
                "trucks", getAllActiveTrucks(),
                "levels", jdbc.queryForList("SELECT * FROM pm_level_masters WHERE status='active' ORDER BY id")
        );
    }

    @PostMapping("/book-services")
    @Transactional
    public Map<String, Object> createServiceBooking(@RequestBody Map<String, Object> body) {
        permissionService.require("BookService-create");
        if (body.get("trucks") instanceof List<?> trucksList && !trucksList.isEmpty()) {
            List<String> duplicates = new ArrayList<>();
            List<Map<String, Object>> created = new ArrayList<>();
            for (Object itemObj : trucksList) {
                if (!(itemObj instanceof Map<?, ?> tm)) continue;
                @SuppressWarnings("unchecked")
                Map<String, Object> tMap = (Map<String, Object>) tm;
                String truckNo = reqStr(tMap, "truck_no", "Truck number is required.").toUpperCase();
                Integer openCnt = jdbc.queryForObject(
                        "SELECT COUNT(*) FROM service_bookings WHERE truck_no = ? AND status IN ('Pending','Approved','On Hold') AND job_card_id IS NULL",
                        Integer.class, truckNo
                );
                if (openCnt != null && openCnt > 0) {
                    duplicates.add(truckNo);
                    continue;
                }
                created.add(insertSingleBooking(tMap));
            }
            return Map.of("created", created, "duplicates", duplicates);
        }
        return insertSingleBooking(body);
    }

    private Map<String, Object> insertSingleBooking(Map<String, Object> body) {
        String truckNo = reqStr(body, "truck_no", "Truck number is required.").toUpperCase();
        Map<String, Object> info = lookupTruckInfo(truckNo);
        String serviceType = str(body.getOrDefault("service_type", "preventive")).toLowerCase();
        String level = str(body.get("level"));
        if (level.isEmpty()) level = "preventive".equals(serviceType) ? "PM-A" : capitalize(serviceType);
        int odom = intVal(body.get("odometer"), resolveLatestOdometer(truckNo));

        KeyHolder kh = new GeneratedKeyHolder();
        String finalLevel = level;
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO service_bookings (pm_scheduler_id, truck_no, make_model, vehicle_type, deployment, odometer, level, service_type, next_due_km, next_due_date, status, remarks, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setObject(1, intOrNull(body.get("pm_scheduler_id")));
            ps.setString(2, truckNo);
            ps.setString(3, str(body.getOrDefault("make_model", info.getOrDefault("make_model", ""))));
            ps.setString(4, str(body.getOrDefault("vehicle_type", info.getOrDefault("vehicle_type", "Connected"))));
            ps.setString(5, str(body.getOrDefault("deployment", "Fixed Contract")));
            ps.setInt(6, odom);
            ps.setString(7, finalLevel);
            ps.setString(8, serviceType);
            ps.setObject(9, intOrNull(body.get("next_due_km")));
            ps.setString(10, str(body.get("next_due_date")));
            ps.setString(11, str(body.get("remarks")));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        auditLogService.log("App\\Models\\ServiceBooking", id, "created", "Created service booking for " + truckNo, null, body);
        return jdbc.queryForMap("SELECT * FROM service_bookings WHERE id = ?", id);
    }

    @PostMapping("/book-services/{id}/approve")
    public Map<String, Object> approveBooking(@PathVariable Long id) {
        permissionService.requireAny("BookService-action", "BookService-edit");
        jdbc.update("UPDATE service_bookings SET status='Approved', approved_at=NOW(), updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Service booking approved.");
    }

    @PostMapping("/book-services/{id}/reject")
    public Map<String, Object> rejectBooking(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        permissionService.requireAny("BookService-action", "BookService-edit");
        String reason = body != null ? str(body.get("rejection_reason")) : "Rejected";
        jdbc.update("UPDATE service_bookings SET status='Rejected', rejection_reason=?, rejected_at=NOW(), updated_at=NOW() WHERE id=?", reason, id);
        return Map.of("message", "Service booking rejected.");
    }

    @PostMapping("/book-services/{id}/hold")
    public Map<String, Object> holdBooking(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        permissionService.requireAny("BookService-action", "BookService-edit");
        String reason = body != null ? str(body.get("deferred_reason")) : "";
        jdbc.update("UPDATE service_bookings SET status='On Hold', deferred_reason=?, updated_at=NOW() WHERE id=?", reason, id);
        return Map.of("message", "Service booking placed on hold.");
    }

    @PostMapping("/book-services/{id}/resume")
    public Map<String, Object> resumeBooking(@PathVariable Long id) {
        permissionService.requireAny("BookService-action", "BookService-edit");
        jdbc.update("UPDATE service_bookings SET status='Approved', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Service booking resumed.");
    }

    @PostMapping("/book-services/{id}/reschedule")
    public Map<String, Object> rescheduleBooking(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.requireAny("BookService-action", "BookService-edit");
        Map<String, Object> sb = jdbc.queryForMap("SELECT * FROM service_bookings WHERE id = ?", id);
        String newDate = reqStr(body, "next_due_date", "New due date is required.");
        jdbc.update("UPDATE service_bookings SET rescheduled_from=?, next_due_date=?, status='Approved', updated_at=NOW() WHERE id=?",
                sb.get("next_due_date"), newDate, id);
        return Map.of("message", "Service booking rescheduled.");
    }

    @PostMapping("/book-services/{id}/create-job-card")
    @Transactional
    public Map<String, Object> createJobCardFromBooking(@PathVariable Long id) {
        permissionService.require("JobCard-create");
        Map<String, Object> sb = jdbc.queryForList("SELECT * FROM service_bookings WHERE id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Service booking not found."));
        if (sb.get("job_card_id") != null) {
            return Map.of("job_card_id", sb.get("job_card_id"), "message", "Job Card already exists for this booking.");
        }
        String jcNo = numberSeriesService.nextNumber("job_cards", "job_card_no", "JC", LocalDate.now(), 4);
        String timeIn = java.time.LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd-MMM-yy hh:mm a", Locale.ENGLISH));
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO job_cards (job_card_no, service_booking_id, truck_no, make_model, vehicle_type, level, job_type, status, time_in, odometer_in, remarks, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, 'In Progress', ?, ?, ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, jcNo);
            ps.setLong(2, id);
            ps.setString(3, Objects.toString(sb.get("truck_no"), ""));
            ps.setString(4, Objects.toString(sb.get("make_model"), ""));
            ps.setString(5, Objects.toString(sb.get("vehicle_type"), "Connected"));
            ps.setString(6, Objects.toString(sb.get("level"), "PM-A"));
            ps.setString(7, Objects.toString(sb.get("service_type"), "preventive"));
            ps.setString(8, timeIn);
            ps.setObject(9, sb.get("odometer"));
            ps.setString(10, Objects.toString(sb.get("remarks"), ""));
            return ps;
        }, kh);
        Long jcId = kh.getKey().longValue();

        jdbc.update("UPDATE service_bookings SET job_card_id=?, status='Job Card Created', updated_at=NOW() WHERE id=?", jcId, id);
        jdbc.update("INSERT INTO job_card_timelines (job_card_id, event_text, logged_at, created_at, updated_at) VALUES (?, ?, NOW(), NOW(), NOW())",
                jcId, "Job Card " + jcNo + " created from Service Booking #" + id);

        // Seed default checklists & tasks for the level
        seedDefaultsForJobCard(jcId, Objects.toString(sb.get("level"), "PM-A"));

        return Map.of("job_card_id", jcId, "job_card_no", jcNo, "message", "Job Card created.");
    }

    // ===================== VEHICLE SERVICE HISTORY =====================

    @GetMapping("/vehicle-service-history")
    public Map<String, Object> vehicleServiceHistory(@RequestParam(required = false) String truck_no,
                                                     @RequestParam(required = false) String job_type,
                                                     @RequestParam(required = false) String status) {
        permissionService.require("VehicleServiceHistory-index");
        StringBuilder sql = new StringBuilder(
                "SELECT jc.*, " +
                        "(SELECT COALESCE(SUM(sale_value + COALESCE(gst_amount, 0)), 0) FROM job_card_parts WHERE job_card_id = jc.id AND status = 'Issued') AS parts_total, " +
                        "(SELECT COALESCE(SUM(task_amount), 0) FROM job_card_tasks_mechanism WHERE job_card_id = jc.id) AS labour_total, " +
                        "(SELECT COUNT(*) FROM job_card_tasks_mechanism WHERE job_card_id = jc.id) AS tasks_count, " +
                        "(SELECT COUNT(*) FROM job_card_tasks_mechanism WHERE job_card_id = jc.id AND status = 'Completed') AS tasks_done " +
                        "FROM job_cards jc WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (truck_no != null && !truck_no.isBlank()) {
            sql.append(" AND jc.truck_no LIKE ?");
            params.add("%" + truck_no.trim() + "%");
        }
        if (job_type != null && !job_type.isBlank()) {
            sql.append(" AND LOWER(jc.job_type) = ?");
            params.add(job_type.trim().toLowerCase());
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND jc.status = ?");
            params.add(status.trim());
        }
        sql.append(" ORDER BY jc.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()), "trucks", getAllActiveTrucks());
    }

    private void seedDefaultsForJobCard(Long jcId, String levelCode) {
        List<Map<String, Object>> levels = jdbc.queryForList("SELECT id FROM pm_level_masters WHERE pm_code = ? LIMIT 1", levelCode);
        if (levels.isEmpty()) return;
        Long levelId = ((Number) levels.get(0).get("id")).longValue();

        List<Long> chkIds = jdbc.queryForList("SELECT checklist_master_id FROM service_type_checklists WHERE pm_level_master_id = ?", Long.class, levelId);
        for (Long cid : chkIds) {
            jdbc.update("INSERT INTO job_card_checklist_items (job_card_id, checklist_master_id, created_at, updated_at) VALUES (?, ?, NOW(), NOW())", jcId, cid);
        }
        List<String> lcodes = jdbc.queryForList("SELECT labour_code FROM service_type_tasks WHERE pm_level_master_id = ?", String.class, levelId);
        for (String lc : lcodes) {
            List<Map<String, Object>> lt = jdbc.queryForList("SELECT task, standard_hours FROM labour_task_masters WHERE labour_code = ? AND deleted_at IS NULL LIMIT 1", lc);
            if (!lt.isEmpty()) {
                jdbc.update(
                        "INSERT INTO job_card_tasks_mechanism (job_card_id, complaint_task, labour_code, std_hrs, status, is_additional, created_at, updated_at) VALUES (?, ?, ?, ?, 'Pending', 0, NOW(), NOW())",
                        jcId, lt.get(0).get("task"), lc, lt.get(0).get("standard_hours")
                );
            }
        }
    }

    private List<Map<String, Object>> getAllActiveTrucks() {
        List<Map<String, Object>> list = new ArrayList<>();
        list.addAll(jdbc.queryForList("SELECT reg_no, vin_no, make, vehicle_model, 'Connected' AS vehicle_type, odometer_reading, purchase_date FROM vehicle_masters WHERE COALESCE(admin_status, 'active') = 'active' ORDER BY reg_no"));
        list.addAll(jdbc.queryForList("SELECT reg_no, vin_no, make, vehicle_model, 'Non-Connected' AS vehicle_type, odometer_reading, purchase_date FROM non_connected_vehicles WHERE COALESCE(status, 'active') = 'active' ORDER BY reg_no"));
        return list;
    }

    private Map<String, Object> lookupTruckInfo(String truckNo) {
        List<Map<String, Object>> v1 = jdbc.queryForList("SELECT make, vehicle_model, 'Connected' AS vehicle_type FROM vehicle_masters WHERE reg_no = ? LIMIT 1", truckNo);
        if (!v1.isEmpty()) {
            Map<String, Object> m = new HashMap<>(v1.get(0));
            m.put("make_model", (Objects.toString(m.get("make"), "") + " " + Objects.toString(m.get("vehicle_model"), "")).trim());
            return m;
        }
        List<Map<String, Object>> v2 = jdbc.queryForList("SELECT make, vehicle_model, 'Non-Connected' AS vehicle_type FROM non_connected_vehicles WHERE reg_no = ? LIMIT 1", truckNo);
        if (!v2.isEmpty()) {
            Map<String, Object> m = new HashMap<>(v2.get(0));
            m.put("make_model", (Objects.toString(m.get("make"), "") + " " + Objects.toString(m.get("vehicle_model"), "")).trim());
            return m;
        }
        return Map.of("make_model", "", "vehicle_type", "Connected");
    }

    private int resolveLatestOdometer(String truckNo) {
        List<Integer> hist = jdbc.queryForList("SELECT new_odometer FROM vehicle_odometer_histories WHERE reg_no = ? ORDER BY id DESC LIMIT 1", Integer.class, truckNo);
        if (!hist.isEmpty() && hist.get(0) != null) return hist.get(0);
        List<Integer> vm = jdbc.queryForList("SELECT odometer_reading FROM vehicle_masters WHERE reg_no = ? LIMIT 1", Integer.class, truckNo);
        if (!vm.isEmpty() && vm.get(0) != null) return vm.get(0);
        List<Integer> ncv = jdbc.queryForList("SELECT odometer_reading FROM non_connected_vehicles WHERE reg_no = ? LIMIT 1", Integer.class, truckNo);
        if (!ncv.isEmpty() && ncv.get(0) != null) return ncv.get(0);
        return 0;
    }

    private String reqStr(Map<String, Object> body, String key, String msg) {
        String v = str(body.get(key));
        if (v.isEmpty()) throw ApiException.unprocessable(key, msg);
        return v;
    }
    private String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }
    private String capitalize(String s) { return s.isEmpty() ? s : s.substring(0, 1).toUpperCase() + s.substring(1).toLowerCase(); }
    private int intVal(Object o, int def) {
        String s = str(o);
        if (s.isEmpty()) return def;
        try { return (int) Double.parseDouble(s); } catch (Exception e) { return def; }
    }
    private Integer intOrNull(Object o) {
        String s = str(o);
        if (s.isEmpty()) return null;
        try { return (int) Double.parseDouble(s); } catch (Exception e) { return null; }
    }
}
