package com.servicemanagement.controller;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.FileStorageService;
import com.servicemanagement.common.NumberSeriesService;
import com.servicemanagement.security.ApiTokenAuthFilter;
import com.servicemanagement.service.JobCardDomainService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api")
public class MechanicAndPublicApiController {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final JobCardDomainService jobCardService;
    private final FileStorageService fileStorageService;
    private final NumberSeriesService numberSeriesService;

    public MechanicAndPublicApiController(JdbcTemplate jdbc, PasswordEncoder passwordEncoder, JobCardDomainService jobCardService, FileStorageService fileStorageService, NumberSeriesService numberSeriesService) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.jobCardService = jobCardService;
        this.fileStorageService = fileStorageService;
        this.numberSeriesService = numberSeriesService;
    }

    // ===================== NORMAL API (/api/login, /api/logout, /api/profile, /api/vehicles) =====================

    @PostMapping("/login")
    public Map<String, Object> normalLogin(@RequestBody Map<String, Object> body) {
        String email = str(body.get("email"));
        String password = str(body.get("password"));
        List<Map<String, Object>> users = jdbc.queryForList("SELECT * FROM users WHERE email = ? LIMIT 1", email);
        if (users.isEmpty() || !passwordEncoder.matches(password, String.valueOf(users.get(0).get("password")))) {
            throw ApiException.unprocessable("email", "Invalid credentials.");
        }
        Map<String, Object> u = users.get(0);
        String plainToken = UUID.randomUUID().toString() + UUID.randomUUID();
        jdbc.update("INSERT INTO api_access_tokens (user_id, user_type, token, created_at, updated_at) VALUES (?, 'App\\\\Models\\\\User', ?, NOW(), NOW())",
                u.get("id"), ApiTokenAuthFilter.sha256(plainToken));
        return Map.of("token", plainToken, "user", Map.of("id", u.get("id"), "name", u.get("name"), "email", u.get("email")));
    }

    @PostMapping("/logout")
    public Map<String, Object> normalLogout(@RequestAttribute("apiTokenId") Long tokenId) {
        jdbc.update("DELETE FROM api_access_tokens WHERE id = ?", tokenId);
        return Map.of("message", "Logged out.");
    }

    @GetMapping("/profile")
    public Map<String, Object> normalProfile(@RequestAttribute("apiUser") Map<String, Object> user) {
        return Map.of("user", user);
    }

    @GetMapping("/vehicles")
    public Map<String, Object> normalVehicles(@RequestAttribute("apiUser") Map<String, Object> user) {
        Object foId = user.get("fleet_owner_id");
        List<Map<String, Object>> list = foId != null
                ? jdbc.queryForList("SELECT * FROM vehicle_masters WHERE fleet_owner_id = ?", foId)
                : jdbc.queryForList("SELECT * FROM vehicle_masters");
        return Map.of("vehicles", list);
    }

    // ===================== MECHANIC AUTH & PROFILE =====================

    @PostMapping("/mechanic/login")
    public Map<String, Object> mechanicLogin(@RequestBody Map<String, Object> body) {
        String loginType = str(body.getOrDefault("login_type", "password"));
        String mobile = str(body.get("mobile"));
        if (!mobile.matches("^[0-9]{10}$")) {
            throw ApiException.unprocessable("mobile", "Valid 10-digit mobile number is required.");
        }
        Map<String, Object> mech = jdbc.queryForList("SELECT * FROM mechanic_masters WHERE mobile = ? LIMIT 1", mobile)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Mobile number is not registered."));
        if (!"active".equalsIgnoreCase(Objects.toString(mech.get("status"), ""))) {
            throw ApiException.forbidden("Your mechanic account is inactive.");
        }

        String otp = null;
        if ("password".equalsIgnoreCase(loginType)) {
            String pw = str(body.get("password"));
            String hash = Objects.toString(mech.get("password"), "");
            if (pw.isEmpty() || hash.isEmpty() || !passwordEncoder.matches(pw, hash)) {
                throw ApiException.unprocessable("password", "Invalid password.");
            }
        } else {
            otp = String.format("%04d", 1000 + new SecureRandom().nextInt(9000));
        }

        String plainToken = UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        jdbc.update("INSERT INTO api_access_tokens (user_id, user_type, token, created_at, updated_at) VALUES (?, 'App\\\\Models\\\\MechanicMaster', ?, NOW(), NOW())",
                mech.get("id"), ApiTokenAuthFilter.sha256(plainToken));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("message", "Login successful.");
        res.put("token", plainToken);
        if (otp != null) res.put("otp", otp);
        Map<String, Object> mechDto = new LinkedHashMap<>();
        mechDto.put("id", mech.get("id"));
        mechDto.put("mechanic_id", Objects.toString(mech.get("mechanic_id"), ""));
        mechDto.put("name", Objects.toString(mech.get("name"), ""));
        mechDto.put("mobile", Objects.toString(mech.get("mobile"), ""));
        mechDto.put("designation", Objects.toString(mech.get("designation"), ""));
        mechDto.put("primary_skill", Objects.toString(mech.get("primary_skill"), ""));
        res.put("mechanic", mechDto);
        return res;
    }

    @PostMapping("/mechanic/login/verify")
    public Map<String, Object> mechanicVerifyOtp(@RequestBody Map<String, Object> body) {
        return mechanicLogin(Map.of("login_type", "otp", "mobile", str(body.get("mobile"))));
    }

    @PostMapping("/mechanic/logout")
    public Map<String, Object> mechanicLogout(@RequestAttribute("apiTokenId") Long tokenId) {
        jdbc.update("DELETE FROM api_access_tokens WHERE id = ?", tokenId);
        return Map.of("message", "Logged out successfully.");
    }

    @PostMapping("/mechanic/change-password")
    public Map<String, Object> changeMechanicPassword(@RequestAttribute("mechanicId") Long mechId,
                                                      @RequestBody Map<String, Object> body) {
        String newPw = str(body.get("new_password"));
        if (newPw.length() < 6) throw ApiException.unprocessable("new_password", "Password must be at least 6 characters.");
        jdbc.update("UPDATE mechanic_masters SET password=?, updated_at=NOW() WHERE id=?", passwordEncoder.encode(newPw), mechId);
        return Map.of("message", "Password updated successfully.");
    }

    @GetMapping("/mechanic/profile")
    public Map<String, Object> mechanicProfile(@RequestAttribute("mechanic") Map<String, Object> mech) {
        return Map.of("data", mech);
    }

    // ===================== MECHANIC JOBS (JC + MWO) =====================

    @GetMapping("/mechanic/jobs")
    public Map<String, Object> mechanicJobs(@RequestAttribute("mechanicId") Long mechId,
                                            @RequestAttribute("mechanic") Map<String, Object> mech) {
        String name = Objects.toString(mech.get("name"), "");
        List<Map<String, Object>> jcList = jdbc.queryForList(
                "SELECT DISTINCT jc.*, 'job_card' AS source_type FROM job_cards jc " +
                        "JOIN job_card_tasks_mechanism t ON t.job_card_id = jc.id " +
                        "WHERE t.lead_mechanic_id = ? OR t.helper_mechanic_id = ? OR t.lead_mechanic = ? OR t.helper_mechanic = ? " +
                        "ORDER BY jc.id DESC",
                mechId, mechId, name, name
        );
        List<Map<String, Object>> mwoList = jdbc.queryForList(
                "SELECT DISTINCT mwo.*, 'machine_work_order' AS source_type FROM machine_work_orders mwo " +
                        "JOIN machine_work_order_tasks mt ON mt.machine_work_order_id = mwo.id " +
                        "WHERE mt.lead_mechanic_id = ? OR mt.helper_mechanic_id = ? OR mt.lead_mechanic = ? OR mt.helper_mechanic = ? " +
                        "ORDER BY mwo.id DESC",
                mechId, mechId, name, name
        );
        List<Map<String, Object>> combined = new ArrayList<>();
        combined.addAll(jcList);
        combined.addAll(mwoList);
        return Map.of("data", combined);
    }

    @GetMapping("/mechanic/jobs/{jobCardId}")
    public Map<String, Object> mechanicJobDetail(@PathVariable Long jobCardId) {
        return Map.of("data", jobCardService.loadFullJobCard(jobCardId));
    }

    @PatchMapping("/mechanic/jobs/{jobCardId}/status")
    public Map<String, Object> updateMechanicJobStatus(@PathVariable Long jobCardId, @RequestBody Map<String, Object> body) {
        String status = str(body.get("status"));
        String remark = str(body.get("status_remark"));
        jdbc.update("UPDATE job_cards SET status=?, status_remark=?, status_date=NOW(), updated_at=NOW() WHERE id=?", status, remark, jobCardId);
        return Map.of("message", "Job status updated.", "data", jobCardService.loadFullJobCard(jobCardId));
    }

    @PostMapping("/mechanic/jobs/{jobCardId}/tasks/{taskId}/start")
    public Map<String, Object> mechStartTask(@PathVariable Long jobCardId, @PathVariable Long taskId) {
        return Map.of("data", jobCardService.startTaskTimer(jobCardId, taskId, "mobile"));
    }

    @PostMapping("/mechanic/jobs/{jobCardId}/tasks/{taskId}/stop")
    public Map<String, Object> mechStopTask(@PathVariable Long jobCardId, @PathVariable Long taskId,
                                            @RequestBody(required = false) Map<String, Object> body) {
        return Map.of("data", jobCardService.stopTaskTimer(jobCardId, taskId, false, body != null ? str(body.get("hold_reason")) : null));
    }

    @PostMapping("/mechanic/jobs/{jobCardId}/tasks/{taskId}/end")
    public Map<String, Object> mechEndTask(@PathVariable Long jobCardId, @PathVariable Long taskId) {
        return Map.of("data", jobCardService.stopTaskTimer(jobCardId, taskId, true, null));
    }

    @PostMapping("/mechanic/jobs/{jobCardId}/tasks/{taskId}/work-detail")
    @Transactional
    public Map<String, Object> saveMechWorkDetail(@PathVariable Long jobCardId, @PathVariable Long taskId,
                                                  @RequestParam Map<String, String> params,
                                                  @RequestParam(name = "attachments", required = false) List<MultipartFile> files) {
        jdbc.update(
                "INSERT INTO job_card_task_work_details (job_card_id, job_card_task_mechanism_id, work_done, odometer_out, remark, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(), NOW())",
                jobCardId, taskId, params.getOrDefault("work_done", ""), params.get("odometer_out"), params.getOrDefault("remark", "")
        );
        Long wdId = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
        if (files != null) {
            for (MultipartFile f : files) {
                if (!f.isEmpty()) {
                    String path = fileStorageService.store(f, "job_card_work_details");
                    jdbc.update("INSERT INTO job_card_task_work_detail_attachments (job_card_task_work_detail_id, file_path, original_name, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())",
                            wdId, path, f.getOriginalFilename());
                }
            }
        }
        return Map.of("message", "Work detail saved.", "data", jobCardService.loadFullJobCard(jobCardId));
    }

    @PostMapping("/mechanic/jobs/{jobCardId}/tasks/{taskId}/request-qc")
    public Map<String, Object> requestQc(@PathVariable Long jobCardId, @PathVariable Long taskId) {
        jdbc.update("UPDATE job_card_tasks_mechanism SET status='Completed', ended_at=COALESCE(ended_at, NOW()), updated_at=NOW() WHERE id=? AND job_card_id=?", taskId, jobCardId);
        jdbc.update("INSERT INTO job_card_timelines (job_card_id, event_text, logged_at, created_at, updated_at) VALUES (?, ?, NOW(), NOW(), NOW())",
                jobCardId, "Quality Check requested for task #" + taskId);
        return Map.of("message", "QC requested successfully.");
    }

    @GetMapping("/mechanic/items")
    public Map<String, Object> mechanicItems(@RequestParam(required = false) String search) {
        String sql = "SELECT id, item_id, item_name, oem_part_no, uom, category, brand FROM item_masters WHERE status='active'" +
                (search != null && !search.isBlank() ? " AND (item_name LIKE ? OR oem_part_no LIKE ?)" : "") + " ORDER BY item_name LIMIT 100";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%", "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        return Map.of("data", data);
    }

    @PostMapping("/mechanic/jobs/{jobCardId}/parts-mobile/request")
    public Map<String, Object> mechanicRequestPart(@PathVariable Long jobCardId,
                                                   @RequestAttribute("mechanicId") Long mechId,
                                                   @RequestAttribute("mechanic") Map<String, Object> mech,
                                                   @RequestBody Map<String, Object> body) {
        Long itemId = Long.parseLong(String.valueOf(body.get("item_id")));
        BigDecimal qty = new BigDecimal(String.valueOf(body.getOrDefault("quantity", "1")));
        Map<String, Object> item = jdbc.queryForMap("SELECT * FROM item_masters WHERE id=?", itemId);
        String reqNo = numberSeriesService.nextNumber("mechanic_part_requests", "request_no", "PRQ", LocalDate.now(), 4);
        jdbc.update("INSERT INTO mechanic_part_requests (request_no, job_card_id, mechanic_id, item_id, quantity, reason, status, requested_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'Pending', NOW(), NOW(), NOW())",
                reqNo, jobCardId, mechId, itemId, qty, str(body.get("reason")));
        jdbc.update("INSERT INTO job_card_parts (job_card_id, item_id, item_name, oem_part_no, qty, uom, status, requested_by_type, requested_by_id, requested_by_name, requested_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'Requested', 'mechanic', ?, ?, NOW(), NOW(), NOW())",
                jobCardId, itemId, item.get("item_name"), item.get("oem_part_no"), qty, item.get("uom"), mechId, mech.get("name"));
        return Map.of("message", "Part request submitted.", "request_no", reqNo);
    }

    @GetMapping("/mechanic/trucks")
    public Map<String, Object> mechanicTrucks(@RequestAttribute("mechanicId") Long mechId,
                                              @RequestParam(required = false) String search) {
        String sql = "SELECT DISTINCT jc.truck_no, jc.make_model FROM job_cards jc JOIN job_card_tasks_mechanism t ON t.job_card_id = jc.id " +
                "WHERE (t.lead_mechanic_id=? OR t.helper_mechanic_id=?)" +
                (search != null && !search.isBlank() ? " AND jc.truck_no LIKE ?" : "") + " ORDER BY jc.truck_no";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, mechId, mechId, "%" + search.trim() + "%")
                : jdbc.queryForList(sql, mechId, mechId);
        return Map.of("data", data);
    }

    @GetMapping("/mechanic/trucks/{truckNo}/history")
    public Map<String, Object> mechanicTruckHistory(@RequestAttribute("mechanicId") Long mechId,
                                                    @PathVariable String truckNo) {
        List<Map<String, Object>> list = jdbc.queryForList(
                "SELECT DISTINCT jc.* FROM job_cards jc JOIN job_card_tasks_mechanism t ON t.job_card_id = jc.id " +
                        "WHERE jc.truck_no = ? AND (t.lead_mechanic_id=? OR t.helper_mechanic_id=?) ORDER BY jc.id DESC",
                truckNo, mechId, mechId
        );
        return Map.of("data", list);
    }

    @GetMapping("/mechanic/summary")
    public Map<String, Object> mechanicSummary(@RequestAttribute("mechanicId") Long mechId) {
        return Map.of("data", jdbc.queryForMap(
                "SELECT COUNT(*) AS total_tasks, SUM(CASE WHEN status='Completed' THEN 1 ELSE 0 END) AS completed_tasks, COALESCE(SUM(actual_hrs), 0) AS total_hrs " +
                        "FROM job_card_tasks_mechanism WHERE lead_mechanic_id=? OR helper_mechanic_id=?",
                mechId, mechId
        ));
    }

    @GetMapping("/mechanic/earnings")
    public Map<String, Object> mechanicEarnings(@RequestAttribute("mechanicId") Long mechId) {
        BigDecimal jcEarned = jdbc.queryForObject(
                "SELECT COALESCE(SUM(CASE WHEN lead_mechanic_id=? THEN COALESCE(lead_amount,0) ELSE 0 END) + SUM(CASE WHEN helper_mechanic_id=? THEN COALESCE(helper_amount,0) ELSE 0 END), 0) " +
                        "FROM job_card_tasks_mechanism",
                BigDecimal.class, mechId, mechId
        );
        BigDecimal mwoEarned = jdbc.queryForObject(
                "SELECT COALESCE(SUM(CASE WHEN lead_mechanic_id=? THEN COALESCE(lead_amount,0) ELSE 0 END) + SUM(CASE WHEN helper_mechanic_id=? THEN COALESCE(helper_amount,0) ELSE 0 END), 0) " +
                        "FROM machine_work_order_tasks",
                BigDecimal.class, mechId, mechId
        );
        return Map.of("jc_earned", jcEarned, "mwo_earned", mwoEarned, "total_earned", (jcEarned != null ? jcEarned : BigDecimal.ZERO).add(mwoEarned != null ? mwoEarned : BigDecimal.ZERO));
    }

    private String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }
}
