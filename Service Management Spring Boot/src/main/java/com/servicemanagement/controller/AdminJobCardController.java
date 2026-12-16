package com.servicemanagement.controller;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.AuditLogService;
import com.servicemanagement.common.ExportService;
import com.servicemanagement.common.FileStorageService;
import com.servicemanagement.common.NumberSeriesService;
import com.servicemanagement.security.AdminUserDetails;
import com.servicemanagement.security.PermissionService;
import com.servicemanagement.service.JobCardDomainService;
import com.servicemanagement.service.StockLedgerService;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminJobCardController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final AuditLogService auditLogService;
    private final NumberSeriesService numberSeriesService;
    private final FileStorageService fileStorageService;
    private final ExportService exportService;
    private final JobCardDomainService jobCardService;
    private final StockLedgerService stockLedgerService;

    public AdminJobCardController(JdbcTemplate jdbc, PermissionService permissionService, AuditLogService auditLogService, NumberSeriesService numberSeriesService, FileStorageService fileStorageService, ExportService exportService, JobCardDomainService jobCardService, StockLedgerService stockLedgerService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.auditLogService = auditLogService;
        this.numberSeriesService = numberSeriesService;
        this.fileStorageService = fileStorageService;
        this.exportService = exportService;
        this.jobCardService = jobCardService;
        this.stockLedgerService = stockLedgerService;
    }

    @GetMapping("/job-cards/lookups")
    public Map<String, Object> jobCardLookups() {
        permissionService.requireAny("JobCard-index", "JobCard-create", "JobCard-edit");
        List<Map<String, Object>> trucks = new ArrayList<>();
        trucks.addAll(jdbc.queryForList("SELECT reg_no, make, vehicle_model, 'Connected' AS vehicle_type, odometer_reading FROM vehicle_masters WHERE COALESCE(admin_status,'active')='active' ORDER BY reg_no"));
        trucks.addAll(jdbc.queryForList("SELECT reg_no, make, vehicle_model, 'Non-Connected' AS vehicle_type, odometer_reading FROM non_connected_vehicles WHERE COALESCE(status,'active')='active' ORDER BY reg_no"));

        Map<Long, BigDecimal> stockMap = stockLedgerService.currentNewQtyMap();
        List<Map<String, Object>> items = jdbc.queryForList("SELECT id, item_id, item_name, oem_part_no, uom, std_purchase_rate, margin_pct, gst_percentage, sale_price, replacement FROM item_masters WHERE status='active' ORDER BY item_name");
        for (Map<String, Object> it : items) {
            Long id = ((Number) it.get("id")).longValue();
            it.put("in_stock", stockMap.getOrDefault(id, BigDecimal.ZERO));
        }

        return Map.of(
                "trucks", trucks,
                "levels", jdbc.queryForList("SELECT * FROM pm_level_masters WHERE status='active' ORDER BY id"),
                "labourTasks", jdbc.queryForList("SELECT * FROM labour_task_masters WHERE status='active' AND task_type='job_card' AND deleted_at IS NULL ORDER BY labour_code"),
                "mechanics", jdbc.queryForList("SELECT id, mechanic_id, name, primary_skill, shift, status FROM mechanic_masters WHERE status='active' ORDER BY name"),
                "machines", jdbc.queryForList("SELECT id, asset_code, machine_tool, `condition` FROM workshop_machines ORDER BY asset_code"),
                "checklists", jdbc.queryForList("SELECT * FROM checklist_masters WHERE status='active' AND deleted_at IS NULL ORDER BY checklist_code, id"),
                "items", items
        );
    }

    @GetMapping("/job-cards/parts-kit")
    public Map<String, Object> partsKit(@RequestParam String level, @RequestParam(required = false) String make_model) {
        permissionService.requireAny("JobCard-index", "JobCard-create", "JobCard-edit");
        List<Map<String, Object>> kits = jdbc.queryForList(
                "SELECT pk.*, im.id AS master_item_id, im.oem_part_no, im.std_purchase_rate, im.sale_price, im.gst_percentage " +
                        "FROM pm_parts_kit_masters pk LEFT JOIN item_masters im ON im.item_name = pk.item_name " +
                        "WHERE pk.service_level = ? AND pk.status = 'active' ORDER BY pk.item_name",
                level
        );
        Map<Long, BigDecimal> stockMap = stockLedgerService.currentNewQtyMap();
        List<Map<String, Object>> matched = new ArrayList<>();
        String mm = make_model != null ? make_model.toLowerCase() : "";
        for (Map<String, Object> k : kits) {
            String km = Objects.toString(k.get("model"), "").toLowerCase();
            if (mm.isEmpty() || km.isEmpty() || mm.contains(km) || km.contains(mm)
                    || Arrays.stream(mm.split("\\s+")).anyMatch(w -> w.length() > 2 && km.contains(w))) {
                Object iid = k.get("master_item_id");
                k.put("in_stock", iid instanceof Number n ? stockMap.getOrDefault(n.longValue(), BigDecimal.ZERO) : BigDecimal.ZERO);
                matched.add(k);
            }
        }
        return Map.of("data", matched);
    }

    @GetMapping("/job-cards")
    public Map<String, Object> listJobCards(@RequestParam(required = false) String status,
                                            @RequestParam(required = false) String search) {
        permissionService.require("JobCard-index");
        StringBuilder sql = new StringBuilder(
                "SELECT jc.*, " +
                        "(SELECT COUNT(*) FROM job_card_tasks_mechanism t WHERE t.job_card_id = jc.id) AS tasks_count, " +
                        "(SELECT COUNT(*) FROM job_card_parts p WHERE p.job_card_id = jc.id) AS parts_count, " +
                        "(SELECT COUNT(*) FROM job_card_parts p WHERE p.job_card_id = jc.id AND p.status IN ('Requested','Pending')) AS pending_parts_count " +
                        "FROM job_cards jc WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank()) {
            sql.append(" AND jc.status = ?");
            params.add(status);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (jc.job_card_no LIKE ? OR jc.truck_no LIKE ? OR jc.make_model LIKE ? OR jc.level LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l));
        }
        sql.append(" ORDER BY jc.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/job-cards/{id}")
    public Map<String, Object> getJobCard(@PathVariable Long id) {
        permissionService.requireAny("JobCard-index", "JobCard-edit");
        return jobCardService.loadFullJobCard(id);
    }

    @PostMapping("/job-cards")
    @Transactional
    public Map<String, Object> createJobCard(@RequestBody Map<String, Object> body) {
        permissionService.require("JobCard-create");
        String truckNo = reqStr(body, "truck_no", "Truck number is required.").toUpperCase();
        String level = str(body.getOrDefault("level", "PM-A"));
        String jobType = str(body.getOrDefault("job_type", "preventive"));
        String jcNo = numberSeriesService.nextNumber("job_cards", "job_card_no", "JC", LocalDate.now(), 4);
        String timeIn = str(body.get("time_in"));
        if (timeIn.isEmpty()) {
            timeIn = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd-MMM-yy hh:mm a", Locale.ENGLISH));
        }

        String finalTimeIn = timeIn;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO job_cards (job_card_no, service_booking_id, truck_no, vin_no, make_model, vehicle_type, level, job_type, status, time_in, odometer_in, driver_name, bay, supervisor, remarks, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'In Progress', ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, jcNo);
            ps.setObject(2, numOrNull(body.get("service_booking_id")));
            ps.setString(3, truckNo);
            ps.setString(4, str(body.get("vin_no")));
            ps.setString(5, str(body.get("make_model")));
            ps.setString(6, str(body.getOrDefault("vehicle_type", "Connected")));
            ps.setString(7, level);
            ps.setString(8, jobType);
            ps.setString(9, finalTimeIn);
            ps.setObject(10, numOrNull(body.get("odometer_in")));
            ps.setString(11, str(body.get("driver_name")));
            ps.setString(12, str(body.get("bay")));
            ps.setString(13, str(body.get("supervisor")));
            ps.setString(14, str(body.get("remarks")));
            return ps;
        }, kh);
        Long jcId = kh.getKey().longValue();

        jdbc.update("INSERT INTO job_card_timelines (job_card_id, event_text, logged_at, created_at, updated_at) VALUES (?, ?, NOW(), NOW(), NOW())",
                jcId, "Job Card " + jcNo + " opened for " + truckNo);

        // Save initial tasks if provided, else seed from Service Type
        if (body.get("tasks") instanceof List<?> tasks && !tasks.isEmpty()) {
            saveTasksList(jcId, tasks);
        } else {
            seedLevelDefaults(jcId, level);
        }

        if (body.get("parts") instanceof List<?> parts && !parts.isEmpty()) {
            savePartsList(jcId, parts);
        }

        auditLogService.log("App\\Models\\JobCard", jcId, "created", "Created Job Card " + jcNo, null, body);
        return jobCardService.loadFullJobCard(jcId);
    }

    @PutMapping("/job-cards/{id}")
    @Transactional
    public Map<String, Object> updateJobCard(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("JobCard-edit");
        jdbc.queryForList("SELECT id FROM job_cards WHERE id = ?", id).stream().findFirst()
                .orElseThrow(() -> ApiException.notFound("Job Card not found."));

        jdbc.update(
                "UPDATE job_cards SET truck_no=COALESCE(?, truck_no), make_model=COALESCE(?, make_model), level=COALESCE(?, level), job_type=COALESCE(?, job_type), odometer_in=COALESCE(?, odometer_in), odometer_out=COALESCE(?, odometer_out), driver_name=?, bay=?, supervisor=?, work_done=?, remarks=?, updated_at=NOW() WHERE id=?",
                nullBlank(body.get("truck_no")), nullBlank(body.get("make_model")), nullBlank(body.get("level")),
                nullBlank(body.get("job_type")), numOrNull(body.get("odometer_in")), numOrNull(body.get("odometer_out")),
                str(body.get("driver_name")), str(body.get("bay")), str(body.get("supervisor")),
                str(body.get("work_done")), str(body.get("remarks")), id
        );
        if (body.get("tasks") instanceof List<?> tasks) {
            for (Object obj : tasks) {
                if (obj instanceof Map<?, ?> tm) {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> tMap = (Map<String, Object>) tm;
                    if (tMap.get("id") != null) {
                        updateTaskInternal(id, Long.parseLong(String.valueOf(tMap.get("id"))), tMap);
                    } else {
                        insertTaskInternal(id, tMap);
                    }
                }
            }
        }
        return jobCardService.loadFullJobCard(id);
    }

    @PostMapping("/job-cards/{id}/tasks")
    @Transactional
    public Map<String, Object> addTask(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("JobCard-edit");
        Long tid = insertTaskInternal(id, body);
        return jdbc.queryForMap("SELECT * FROM job_card_tasks_mechanism WHERE id = ?", tid);
    }

    @DeleteMapping("/job-cards/{jobCardId}/tasks/{taskId}")
    public Map<String, Object> deleteTask(@PathVariable Long jobCardId, @PathVariable Long taskId) {
        permissionService.require("JobCard-edit");
        jdbc.update("DELETE FROM job_card_tasks_mechanism WHERE id = ? AND job_card_id = ?", taskId, jobCardId);
        return Map.of("message", "Task removed.");
    }

    @PostMapping("/job-cards/{jobCardId}/tasks/{taskId}/start")
    public Map<String, Object> startTask(@PathVariable Long jobCardId, @PathVariable Long taskId) {
        permissionService.require("JobCard-edit");
        return jobCardService.startTaskTimer(jobCardId, taskId, "web");
    }

    @PostMapping("/job-cards/{jobCardId}/tasks/{taskId}/stop")
    public Map<String, Object> stopTask(@PathVariable Long jobCardId, @PathVariable Long taskId,
                                        @RequestBody(required = false) Map<String, Object> body) {
        permissionService.require("JobCard-edit");
        String reason = body != null ? str(body.get("hold_reason")) : null;
        return jobCardService.stopTaskTimer(jobCardId, taskId, false, reason);
    }

    @PostMapping("/job-cards/{jobCardId}/tasks/{taskId}/end")
    public Map<String, Object> endTask(@PathVariable Long jobCardId, @PathVariable Long taskId) {
        permissionService.require("JobCard-edit");
        return jobCardService.stopTaskTimer(jobCardId, taskId, true, null);
    }

    @PostMapping("/job-cards/{jobCardId}/tasks/{taskId}/work-detail")
    @Transactional
    public Map<String, Object> saveWorkDetail(
            @PathVariable Long jobCardId,
            @PathVariable Long taskId,
            @RequestParam Map<String, String> params,
            @RequestParam(name = "attachments", required = false) List<MultipartFile> files) {
        permissionService.require("JobCard-edit");
        String workDone = params.getOrDefault("work_done", "");
        String remark = params.getOrDefault("remark", "");
        Object odomOut = numOrNull(params.get("odometer_out"));

        List<Map<String, Object>> existing = jdbc.queryForList(
                "SELECT id FROM job_card_task_work_details WHERE job_card_id=? AND job_card_task_mechanism_id=? LIMIT 1",
                jobCardId, taskId
        );
        Long wdId;
        if (existing.isEmpty()) {
            KeyHolder kh = new GeneratedKeyHolder();
            jdbc.update(con -> {
                PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO job_card_task_work_details (job_card_id, job_card_task_mechanism_id, work_done, odometer_out, remark, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(), NOW())",
                        Statement.RETURN_GENERATED_KEYS);
                ps.setLong(1, jobCardId);
                ps.setLong(2, taskId);
                ps.setString(3, workDone);
                ps.setObject(4, odomOut);
                ps.setString(5, remark);
                return ps;
            }, kh);
            wdId = kh.getKey().longValue();
        } else {
            wdId = ((Number) existing.get(0).get("id")).longValue();
            jdbc.update("UPDATE job_card_task_work_details SET work_done=?, odometer_out=?, remark=?, updated_at=NOW() WHERE id=?",
                    workDone, odomOut, remark, wdId);
        }

        if (files != null) {
            for (MultipartFile file : files) {
                if (!file.isEmpty()) {
                    String path = fileStorageService.store(file, "job_card_work_details");
                    jdbc.update("INSERT INTO job_card_task_work_detail_attachments (job_card_task_work_detail_id, file_path, original_name, remark, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())",
                            wdId, path, file.getOriginalFilename(), remark);
                }
            }
        }
        return jobCardService.loadFullJobCard(jobCardId);
    }

    @PostMapping("/job-cards/{id}/save-parts")
    @Transactional
    public Map<String, Object> saveParts(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("JobCard-edit");
        if (body.get("parts") instanceof List<?> parts) {
            savePartsList(id, parts);
        }
        return jobCardService.loadFullJobCard(id);
    }

    @PostMapping("/job-cards/{id}/issue-parts")
    @Transactional
    public Map<String, Object> issueParts(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("JobCard-edit");
        String stockType = str(body.getOrDefault("stock_type", "new"));
        Long scrapMasterId = numOrNull(body.get("scrap_master_id")) instanceof Number n ? n.longValue() : null;
        if (body.get("part_ids") instanceof List<?> pids) {
            for (Object p : pids) {
                jobCardService.issueJobCardPart(id, Long.parseLong(String.valueOf(p)), stockType, scrapMasterId);
            }
        } else if (body.get("part_id") != null) {
            jobCardService.issueJobCardPart(id, Long.parseLong(String.valueOf(body.get("part_id"))), stockType, scrapMasterId);
        }
        return jobCardService.loadFullJobCard(id);
    }

    @PostMapping("/job-cards/{id}/additional-parts")
    @Transactional
    public Map<String, Object> requestAdditionalParts(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("JobCard-edit");
        Long itemId = Long.parseLong(String.valueOf(body.get("item_id")));
        BigDecimal qty = new BigDecimal(String.valueOf(body.getOrDefault("qty", "1")));
        Map<String, Object> item = jdbc.queryForMap("SELECT * FROM item_masters WHERE id = ?", itemId);
        AdminUserDetails user = permissionService.currentUser();

        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO job_card_parts (job_card_id, item_id, item_name, oem_part_no, qty, uom, status, requested_by_type, requested_by_id, requested_by_name, requested_at, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, 'Requested', 'admin', ?, ?, NOW(), NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, id);
            ps.setLong(2, itemId);
            ps.setString(3, Objects.toString(item.get("item_name"), ""));
            ps.setString(4, Objects.toString(item.get("oem_part_no"), ""));
            ps.setBigDecimal(5, qty);
            ps.setString(6, Objects.toString(item.get("uom"), "Nos"));
            ps.setObject(7, user != null ? user.getId() : null);
            ps.setString(8, user != null ? user.getName() : "Admin");
            return ps;
        }, kh);
        jobCardService.priceJobCardPart(kh.getKey().longValue());
        return jobCardService.loadFullJobCard(id);
    }

    @PostMapping("/job-cards/{id}/quality-check")
    @Transactional
    public Map<String, Object> qualityCheck(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("JobCard-edit");
        if (body.get("items") instanceof List<?> items) {
            for (Object obj : items) {
                if (obj instanceof Map<?, ?> m) {
                    Long cid = Long.parseLong(String.valueOf(m.get("checklist_master_id")));
                    String status = String.valueOf(m.get("status"));
                    Integer exists = jdbc.queryForObject(
                            "SELECT COUNT(*) FROM job_card_qc_close WHERE job_card_id=? AND checklist_master_id=?",
                            Integer.class, id, cid
                    );
                    if (exists != null && exists > 0) {
                        jdbc.update("UPDATE job_card_qc_close SET status=?, marked_at=NOW(), updated_at=NOW() WHERE job_card_id=? AND checklist_master_id=?",
                                status, id, cid);
                    } else {
                        jdbc.update("INSERT INTO job_card_qc_close (job_card_id, checklist_master_id, status, marked_at, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW(), NOW())",
                                id, cid, status);
                    }
                }
            }
        }
        String result = str(body.getOrDefault("qc_result", "Pass"));
        if ("Pass".equalsIgnoreCase(result)) {
            jdbc.update("UPDATE job_cards SET status='Completed', status_date=NOW(), updated_at=NOW() WHERE id=?", id);
            jdbc.update("INSERT INTO job_card_timelines (job_card_id, event_text, logged_at, created_at, updated_at) VALUES (?, 'Final Quality Check Passed', NOW(), NOW(), NOW())", id);
        } else {
            jdbc.update("UPDATE job_cards SET status='In Progress', status_remark=?, updated_at=NOW() WHERE id=?",
                    str(body.get("remark")), id);
            jdbc.update("INSERT INTO job_card_timelines (job_card_id, event_text, logged_at, created_at, updated_at) VALUES (?, ?, NOW(), NOW(), NOW())",
                    id, "Quality Check Failed: " + str(body.get("remark")));
        }
        return jobCardService.loadFullJobCard(id);
    }

    @PostMapping("/job-cards/{id}/change-status")
    @Transactional
    public Map<String, Object> changeStatus(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.requireAny("JobCard-edit", "JobCard-action");
        String status = reqStr(body, "status", "Status is required.");
        String remark = str(body.get("status_remark"));
        jdbc.update("UPDATE job_cards SET status=?, status_remark=?, status_date=NOW(), odometer_out=COALESCE(?, odometer_out), updated_at=NOW() WHERE id=?",
                status, remark, numOrNull(body.get("odometer_out")), id);
        jdbc.update("INSERT INTO job_card_timelines (job_card_id, event_text, logged_at, created_at, updated_at) VALUES (?, ?, NOW(), NOW(), NOW())",
                id, "Status changed to " + status + (remark.isEmpty() ? "" : " (" + remark + ")"));
        return jobCardService.loadFullJobCard(id);
    }

    @PostMapping("/job-cards/{id}/attachments")
    public Map<String, Object> uploadAttachment(@PathVariable Long id,
                                                @RequestParam("file") MultipartFile file,
                                                @RequestParam(required = false) String remark) {
        permissionService.require("JobCard-edit");
        String path = fileStorageService.store(file, "job_card_attachments");
        jdbc.update("INSERT INTO job_card_attachments (job_card_id, file_path, original_name, remark, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())",
                id, path, file.getOriginalFilename(), remark);
        return jobCardService.loadFullJobCard(id);
    }

    @DeleteMapping("/job-cards/{id}/attachments/{attachmentId}")
    public Map<String, Object> deleteAttachment(@PathVariable Long id, @PathVariable Long attachmentId) {
        permissionService.require("JobCard-edit");
        List<String> paths = jdbc.queryForList("SELECT file_path FROM job_card_attachments WHERE id=? AND job_card_id=?", String.class, attachmentId, id);
        if (!paths.isEmpty()) fileStorageService.deleteIfExists(paths.get(0));
        jdbc.update("DELETE FROM job_card_attachments WHERE id=? AND job_card_id=?", attachmentId, id);
        return jobCardService.loadFullJobCard(id);
    }

    @GetMapping("/job-cards/{id}/download-bill")
    public ResponseEntity<byte[]> downloadBill(@PathVariable Long id) {
        permissionService.require("JobCard-index");
        Map<String, Object> jc = jobCardService.loadFullJobCard(id);
        Map<String, Object> company = jdbc.queryForList("SELECT name FROM company_settings ORDER BY id ASC LIMIT 1")
                .stream().findFirst().orElse(Map.of("name", "Service Management System"));

        Map<String, String> meta = new LinkedHashMap<>();
        meta.put("Job Card No", Objects.toString(jc.get("job_card_no"), ""));
        meta.put("Truck Reg No", Objects.toString(jc.get("truck_no"), ""));
        meta.put("Make / Model", Objects.toString(jc.get("make_model"), ""));
        meta.put("Service Level", Objects.toString(jc.get("level"), ""));
        meta.put("Time In", Objects.toString(jc.get("time_in"), ""));
        meta.put("Status", Objects.toString(jc.get("status"), ""));

        List<List<String>> rows = new ArrayList<>();
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> parts = (List<Map<String, Object>>) jc.get("parts");
        for (Map<String, Object> p : parts) {
            if ("Issued".equalsIgnoreCase(Objects.toString(p.get("status"), ""))) {
                rows.add(List.of("Part: " + p.get("item_name"), String.valueOf(p.get("qty")),
                        String.valueOf(p.get("sale_rate")), String.valueOf(p.get("gst_amount")),
                        String.valueOf(p.get("sale_value"))));
            }
        }
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> tasks = (List<Map<String, Object>>) jc.get("tasks");
        for (Map<String, Object> t : tasks) {
            rows.add(List.of("Labour: " + t.get("complaint_task"), String.valueOf(t.getOrDefault("actual_hrs", t.get("std_hrs"))),
                    "-", "0.00", String.valueOf(t.getOrDefault("task_amount", "0.00"))));
        }

        @SuppressWarnings("unchecked")
        Map<String, Object> tots = (Map<String, Object>) jc.get("totals");
        Map<String, String> totals = new LinkedHashMap<>();
        totals.put("Parts Total (incl. GST)", "INR " + tots.get("parts_total"));
        totals.put("Labour Total", "INR " + tots.get("labour_total"));
        totals.put("Checklist Total", "INR " + tots.get("checklist_total"));
        totals.put("Grand Total", "INR " + tots.get("grand_total"));

        return exportService.toBillPdf("job-card-" + jc.get("job_card_no") + ".pdf",
                Objects.toString(company.get("name"), "Service Management System"),
                "Job Card Service Invoice", meta,
                List.of("Description", "Qty / Hrs", "Rate", "GST", "Amount (INR)"),
                rows, totals);
    }

    // ===================== MECHANIC WORK DETAILS & TIMER WATCH =====================

    @GetMapping("/mechanic-work-details")
    public Map<String, Object> listMechanicWorkDetails(@RequestParam(required = false) String search) {
        permissionService.require("MechanicWorkDetail-index");
        StringBuilder sql = new StringBuilder(
                "SELECT t.*, jc.job_card_no, jc.truck_no, jc.level, wd.work_done, wd.odometer_out " +
                        "FROM job_card_tasks_mechanism t " +
                        "JOIN job_cards jc ON jc.id = t.job_card_id " +
                        "LEFT JOIN job_card_task_work_details wd ON wd.job_card_task_mechanism_id = t.id " +
                        "WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (jc.job_card_no LIKE ? OR jc.truck_no LIKE ? OR t.complaint_task LIKE ? OR t.lead_mechanic LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l));
        }
        sql.append(" ORDER BY t.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/mechanic-work-details/export")
    public ResponseEntity<byte[]> exportMechanicWorkDetails() {
        permissionService.require("MechanicWorkDetail-index");
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT jc.job_card_no, jc.truck_no, t.complaint_task, t.lead_mechanic, t.helper_mechanic, t.std_hrs, t.actual_hrs, t.status, t.task_amount " +
                        "FROM job_card_tasks_mechanism t JOIN job_cards jc ON jc.id = t.job_card_id ORDER BY t.id DESC"
        );
        return exportService.toExcelFromMaps("mechanic-work-details.xlsx", "Mechanic Work Details",
                List.of("Job Card", "Truck", "Task", "Lead Mechanic", "Helper", "Std Hrs", "Actual Hrs", "Status", "Task Amount"),
                List.of("job_card_no", "truck_no", "complaint_task", "lead_mechanic", "helper_mechanic", "std_hrs", "actual_hrs", "status", "task_amount"),
                rows);
    }

    @GetMapping("/mechanic-availability")
    public Map<String, Object> mechanicAvailability() {
        List<Map<String, Object>> mechanics = jdbc.queryForList("SELECT id, mechanic_id, name, primary_skill, shift FROM mechanic_masters WHERE status='active' ORDER BY name");
        for (Map<String, Object> m : mechanics) {
            Long mid = ((Number) m.get("id")).longValue();
            List<Map<String, Object>> activeJc = jdbc.queryForList(
                    "SELECT t.id, t.complaint_task, t.started_at, jc.job_card_no, jc.truck_no FROM job_card_tasks_mechanism t " +
                            "JOIN job_cards jc ON jc.id = t.job_card_id WHERE (t.lead_mechanic_id=? OR t.helper_mechanic_id=?) AND t.status='In Progress'",
                    mid, mid
            );
            List<Map<String, Object>> activeMwo = jdbc.queryForList(
                    "SELECT mt.id, mt.task_name, mt.started_at, mwo.mwo_no, mwo.asset_code FROM machine_work_order_tasks mt " +
                            "JOIN machine_work_orders mwo ON mwo.id = mt.machine_work_order_id WHERE (mt.lead_mechanic_id=? OR mt.helper_mechanic_id=?) AND mt.status='In Progress'",
                    mid, mid
            );
            m.put("available", activeJc.isEmpty() && activeMwo.isEmpty());
            m.put("active_jc_tasks", activeJc);
            m.put("active_mwo_tasks", activeMwo);
        }
        return Map.of("data", mechanics);
    }

    @GetMapping("/mechanic-timer-watch")
    public Map<String, Object> mechanicTimerWatch() {
        List<Map<String, Object>> jcTimers = jdbc.queryForList(
                "SELECT t.id, t.job_card_id, jc.job_card_no, jc.truck_no, t.complaint_task, t.lead_mechanic, t.helper_mechanic, t.started_at, t.actual_hrs, t.status " +
                        "FROM job_card_tasks_mechanism t JOIN job_cards jc ON jc.id = t.job_card_id WHERE t.status = 'In Progress' ORDER BY t.started_at ASC"
        );
        List<Map<String, Object>> mwoTimers = jdbc.queryForList(
                "SELECT mt.id, mt.machine_work_order_id, mwo.mwo_no, mwo.asset_code, mt.task_name, mt.lead_mechanic, mt.helper_mechanic, mt.started_at, mt.actual_hrs, mt.status " +
                        "FROM machine_work_order_tasks mt JOIN machine_work_orders mwo ON mwo.id = mt.machine_work_order_id WHERE mt.status = 'In Progress' ORDER BY mt.started_at ASC"
        );
        return Map.of("jcTimers", jcTimers, "mwoTimers", mwoTimers);
    }

    @PostMapping("/job-cards/tasks/{taskId}/force-stop")
    public Map<String, Object> forceStopJcTask(@PathVariable Long taskId) {
        Map<String, Object> t = jdbc.queryForMap("SELECT job_card_id FROM job_card_tasks_mechanism WHERE id = ?", taskId);
        return jobCardService.stopTaskTimer(((Number) t.get("job_card_id")).longValue(), taskId, false, "Force stopped by Admin");
    }

    private Long insertTaskInternal(Long jobCardId, Map<String, Object> t) {
        Long leadId = numOrNull(t.get("lead_mechanic_id")) instanceof Number n ? n.longValue() : null;
        Long helperId = numOrNull(t.get("helper_mechanic_id")) instanceof Number n ? n.longValue() : null;
        String leadName = str(t.get("lead_mechanic"));
        String helperName = str(t.get("helper_mechanic"));
        if (leadId != null && leadName.isEmpty()) {
            leadName = jdbc.queryForList("SELECT name FROM mechanic_masters WHERE id=?", String.class, leadId).stream().findFirst().orElse("");
        }
        if (helperId != null && helperName.isEmpty()) {
            helperName = jdbc.queryForList("SELECT name FROM mechanic_masters WHERE id=?", String.class, helperId).stream().findFirst().orElse("");
        }

        String finalLeadName = leadName;
        String finalHelperName = helperName;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO job_card_tasks_mechanism (job_card_id, complaint_task, labour_code, std_hrs, lead_mechanic_id, lead_mechanic, helper_mechanic_id, helper_mechanic, workshop_machine_id, status, is_additional, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, jobCardId);
            ps.setString(2, reqStr(t, "complaint_task", "Task description is required."));
            ps.setString(3, str(t.get("labour_code")));
            ps.setBigDecimal(4, dec(t.get("std_hrs"), BigDecimal.ONE));
            ps.setObject(5, leadId);
            ps.setString(6, finalLeadName);
            ps.setObject(7, helperId);
            ps.setString(8, finalHelperName);
            ps.setObject(9, numOrNull(t.get("workshop_machine_id")));
            ps.setString(10, str(t.getOrDefault("status", "Pending")));
            ps.setInt(11, Boolean.parseBoolean(String.valueOf(t.getOrDefault("is_additional", "false"))) ? 1 : 0);
            return ps;
        }, kh);
        Long tid = kh.getKey().longValue();
        jobCardService.priceTask(tid);
        return tid;
    }

    private void updateTaskInternal(Long jobCardId, Long taskId, Map<String, Object> t) {
        Long leadId = numOrNull(t.get("lead_mechanic_id")) instanceof Number n ? n.longValue() : null;
        Long helperId = numOrNull(t.get("helper_mechanic_id")) instanceof Number n ? n.longValue() : null;
        String leadName = str(t.get("lead_mechanic"));
        String helperName = str(t.get("helper_mechanic"));
        if (leadId != null && leadName.isEmpty()) {
            leadName = jdbc.queryForList("SELECT name FROM mechanic_masters WHERE id=?", String.class, leadId).stream().findFirst().orElse("");
        }
        if (helperId != null && helperName.isEmpty()) {
            helperName = jdbc.queryForList("SELECT name FROM mechanic_masters WHERE id=?", String.class, helperId).stream().findFirst().orElse("");
        }
        jdbc.update(
                "UPDATE job_card_tasks_mechanism SET complaint_task=?, labour_code=?, std_hrs=?, lead_mechanic_id=?, lead_mechanic=?, helper_mechanic_id=?, helper_mechanic=?, workshop_machine_id=?, updated_at=NOW() WHERE id=? AND job_card_id=?",
                reqStr(t, "complaint_task", "Task is required."), str(t.get("labour_code")), dec(t.get("std_hrs"), BigDecimal.ONE),
                leadId, leadName, helperId, helperName, numOrNull(t.get("workshop_machine_id")), taskId, jobCardId
        );
        jobCardService.priceTask(taskId);
    }

    private void saveTasksList(Long jcId, List<?> tasks) {
        for (Object obj : tasks) {
            if (obj instanceof Map<?, ?> tm) {
                @SuppressWarnings("unchecked")
                Map<String, Object> tMap = (Map<String, Object>) tm;
                insertTaskInternal(jcId, tMap);
            }
        }
    }

    private void savePartsList(Long jcId, List<?> parts) {
        for (Object obj : parts) {
            if (obj instanceof Map<?, ?> pm) {
                @SuppressWarnings("unchecked")
                Map<String, Object> p = (Map<String, Object>) pm;
                if (p.get("id") != null) {
                    Long pid = Long.parseLong(String.valueOf(p.get("id")));
                    jdbc.update("UPDATE job_card_parts SET qty=?, updated_at=NOW() WHERE id=? AND job_card_id=? AND status IN ('Pending','Requested')",
                            dec(p.get("qty"), BigDecimal.ONE), pid, jcId);
                    jobCardService.priceJobCardPart(pid);
                } else {
                    Long itemId = Long.parseLong(String.valueOf(p.get("item_id")));
                    Map<String, Object> im = jdbc.queryForMap("SELECT * FROM item_masters WHERE id = ?", itemId);
                    KeyHolder kh = new GeneratedKeyHolder();
                    jdbc.update(con -> {
                        PreparedStatement ps = con.prepareStatement(
                                "INSERT INTO job_card_parts (job_card_id, item_id, item_name, oem_part_no, qty, uom, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'Pending', NOW(), NOW())",
                                Statement.RETURN_GENERATED_KEYS);
                        ps.setLong(1, jcId);
                        ps.setLong(2, itemId);
                        ps.setString(3, Objects.toString(im.get("item_name"), ""));
                        ps.setString(4, Objects.toString(im.get("oem_part_no"), ""));
                        ps.setBigDecimal(5, dec(p.get("qty"), BigDecimal.ONE));
                        ps.setString(6, Objects.toString(im.get("uom"), "Nos"));
                        return ps;
                    }, kh);
                    jobCardService.priceJobCardPart(kh.getKey().longValue());
                }
            }
        }
    }

    private void seedLevelDefaults(Long jcId, String levelCode) {
        List<Map<String, Object>> lvls = jdbc.queryForList("SELECT id FROM pm_level_masters WHERE pm_code = ? LIMIT 1", levelCode);
        if (lvls.isEmpty()) return;
        Long lvlId = ((Number) lvls.get(0).get("id")).longValue();
        for (Long cid : jdbc.queryForList("SELECT checklist_master_id FROM service_type_checklists WHERE pm_level_master_id = ?", Long.class, lvlId)) {
            jdbc.update("INSERT INTO job_card_checklist_items (job_card_id, checklist_master_id, created_at, updated_at) VALUES (?, ?, NOW(), NOW())", jcId, cid);
        }
        for (String lc : jdbc.queryForList("SELECT labour_code FROM service_type_tasks WHERE pm_level_master_id = ?", String.class, lvlId)) {
            List<Map<String, Object>> lt = jdbc.queryForList("SELECT task, standard_hours FROM labour_task_masters WHERE labour_code=? AND deleted_at IS NULL LIMIT 1", lc);
            if (!lt.isEmpty()) {
                KeyHolder kh = new GeneratedKeyHolder();
                jdbc.update(con -> {
                    PreparedStatement ps = con.prepareStatement(
                            "INSERT INTO job_card_tasks_mechanism (job_card_id, complaint_task, labour_code, std_hrs, status, is_additional, created_at, updated_at) VALUES (?, ?, ?, ?, 'Pending', 0, NOW(), NOW())",
                            Statement.RETURN_GENERATED_KEYS);
                    ps.setLong(1, jcId);
                    ps.setString(2, Objects.toString(lt.get(0).get("task"), ""));
                    ps.setString(3, lc);
                    ps.setBigDecimal(4, dec(lt.get(0).get("standard_hours"), BigDecimal.ONE));
                    return ps;
                }, kh);
                jobCardService.priceTask(kh.getKey().longValue());
            }
        }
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
