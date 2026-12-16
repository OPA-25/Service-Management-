package com.servicemanagement.service;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.NumberSeriesService;
import com.servicemanagement.security.AdminUserDetails;
import com.servicemanagement.security.PermissionService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class JobCardDomainService {

    private final JdbcTemplate jdbc;
    private final StockLedgerService stockLedgerService;
    private final NumberSeriesService numberSeriesService;
    private final PermissionService permissionService;

    public JobCardDomainService(JdbcTemplate jdbc, StockLedgerService stockLedgerService, NumberSeriesService numberSeriesService, PermissionService permissionService) {
        this.jdbc = jdbc;
        this.stockLedgerService = stockLedgerService;
        this.numberSeriesService = numberSeriesService;
        this.permissionService = permissionService;
    }

    public Map<String, Object> calculatePmTracking(String truckNo, String vinNo, Long excludeJcId, BigDecimal odometerOverride) {
        String reg = truckNo != null ? truckNo.trim().toUpperCase() : "";
        String vin = vinNo != null ? vinNo.trim() : "";

        // Lookup vehicle master / non-connected for vin & odometer
        Map<String, Object> veh = null;
        if (!reg.isEmpty()) {
            veh = jdbc.queryForList("SELECT vin_no, odometer_reading FROM vehicle_masters WHERE reg_no=? LIMIT 1", reg)
                    .stream().findFirst().orElse(null);
            if (veh == null) {
                veh = jdbc.queryForList("SELECT vin_no, odometer_reading FROM non_connected_vehicles WHERE reg_no=? LIMIT 1", reg)
                        .stream().findFirst().orElse(null);
            }
        }
        if (vin.isEmpty() && veh != null && veh.get("vin_no") != null) {
            vin = String.valueOf(veh.get("vin_no"));
        }

        BigDecimal effectiveOdom = odometerOverride != null ? odometerOverride : BigDecimal.ZERO;
        if (effectiveOdom.compareTo(BigDecimal.ZERO) <= 0 && !reg.isEmpty()) {
            List<BigDecimal> h = jdbc.queryForList("SELECT new_odometer FROM vehicle_odometer_histories WHERE reg_no=? ORDER BY id DESC LIMIT 1", BigDecimal.class, reg);
            if (!h.isEmpty() && h.get(0) != null) effectiveOdom = h.get(0);
            else if (veh != null && veh.get("odometer_reading") != null) effectiveOdom = dec(veh.get("odometer_reading"), BigDecimal.ZERO);
        }

        List<Map<String, Object>> activeLevels = jdbc.queryForList(
                "SELECT id, pm_code, pm_name, every_nth_service, every_km FROM pm_level_masters WHERE status='active' ORDER BY every_nth_service ASC, id ASC"
        );
        Map<String, Integer> rankMap = new LinkedHashMap<>();
        int r = 1;
        for (Map<String, Object> l : activeLevels) {
            if (dec(l.get("every_nth_service"), BigDecimal.ZERO).intValue() > 0) {
                rankMap.put(Objects.toString(l.get("pm_code"), ""), r++);
            }
        }
        String lowestPm = rankMap.isEmpty() ? "PM-A" : rankMap.keySet().iterator().next();

        StringBuilder q = new StringBuilder("SELECT id, level FROM job_cards WHERE LOWER(job_type)='preventive' AND status IN ('Completed','Closed')");
        List<Object> params = new ArrayList<>();
        if (!reg.isEmpty() && !vin.isEmpty()) {
            q.append(" AND (truck_no = ? OR vin_no = ?)");
            params.add(reg);
            params.add(vin);
        } else if (!reg.isEmpty()) {
            q.append(" AND truck_no = ?");
            params.add(reg);
        } else if (!vin.isEmpty()) {
            q.append(" AND vin_no = ?");
            params.add(vin);
        }
        if (excludeJcId != null) {
            q.append(" AND id <> ?");
            params.add(excludeJcId);
        }
        q.append(" ORDER BY id ASC");
        List<Map<String, Object>> completed = (!reg.isEmpty() || !vin.isEmpty()) ? jdbc.queryForList(q.toString(), params.toArray()) : List.of();

        String pendingPm = null;
        for (int i = 0; i < completed.size(); i++) {
            int serviceNo = i + 1;
            String expected = duePmForService(serviceNo, activeLevels, lowestPm);
            int expRank = rankMap.getOrDefault(expected, 0);
            String done = Objects.toString(completed.get(i).get("level"), "").trim();
            int doneRank = rankMap.getOrDefault(done, 0);
            if (pendingPm != null && doneRank > 0 && doneRank >= rankMap.getOrDefault(pendingPm, 0)) {
                pendingPm = null;
            }
            if (expRank > 0 && doneRank < expRank) {
                if (pendingPm == null || expRank >= rankMap.getOrDefault(pendingPm, 0)) {
                    pendingPm = expected;
                }
            }
        }

        int currentServiceNo = completed.size() + 1;
        String duePm = duePmForService(currentServiceNo, activeLevels, lowestPm);

        boolean dismissed = false;
        try {
            List<Map<String, Object>> trk = jdbc.queryForList(
                    "SELECT warning_dismissed FROM vehicle_pm_trackings WHERE reg_no = ? LIMIT 1", reg
            );
            if (!trk.isEmpty() && Objects.equals(1, trk.get(0).get("warning_dismissed")) || (!trk.isEmpty() && Boolean.TRUE.equals(trk.get(0).get("warning_dismissed")))) {
                dismissed = true;
            }
        } catch (Exception ignored) {}

        boolean hasWarning = pendingPm != null && !dismissed;
        String warnMsg = hasWarning ? ("Pending " + pendingPm + " was skipped on an earlier service. Consider performing " + pendingPm + " now.") : "";

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("success", true);
        out.put("completed_services_count", completed.size());
        out.put("current_service_ordinal", ordinal(currentServiceNo));
        out.put("due_pm", duePm);
        out.put("effective_odometer", effectiveOdom.longValue());
        out.put("vin_no", vin.isEmpty() ? "-" : vin);
        out.put("pending_pm", pendingPm != null ? pendingPm : "");
        out.put("has_pending_warning", hasWarning);
        out.put("warning_message", warnMsg);
        out.put("warning_dismissed", dismissed);
        out.put("pm_ranks", rankMap);
        return out;
    }

    private String duePmForService(int serviceNo, List<Map<String, Object>> levels, String fallback) {
        String match = fallback;
        int bestNth = 0;
        for (Map<String, Object> l : levels) {
            int nth = dec(l.get("every_nth_service"), BigDecimal.ZERO).intValue();
            if (nth > 0 && serviceNo % nth == 0 && nth >= bestNth) {
                bestNth = nth;
                match = Objects.toString(l.get("pm_code"), fallback);
            }
        }
        return match;
    }

    private String ordinal(int n) {
        int mod100 = n % 100;
        if (mod100 >= 11 && mod100 <= 13) return n + "th";
        return switch (n % 10) {
            case 1 -> n + "st";
            case 2 -> n + "nd";
            case 3 -> n + "rd";
            default -> n + "th";
        };
    }

    public Map<String, Object> loadFullJobCard(Long id) {
        Map<String, Object> jc = jdbc.queryForList("SELECT * FROM job_cards WHERE id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Job Card not found."));

        String truckNo = Objects.toString(jc.get("truck_no"), "");
        Map<String, Object> previousJob = jdbc.queryForList(
                "SELECT id, job_card_no, time_in, job_type, status, level FROM job_cards WHERE truck_no = ? AND id <> ? ORDER BY id DESC LIMIT 1",
                truckNo, id
        ).stream().findFirst().orElse(null);

        List<Map<String, Object>> tasks = jdbc.queryForList(
                "SELECT t.*, wm.asset_code AS machine_code, wm.machine_tool AS machine_name " +
                        "FROM job_card_tasks_mechanism t " +
                        "LEFT JOIN workshop_machines wm ON wm.id = t.workshop_machine_id " +
                        "WHERE t.job_card_id = ? ORDER BY t.id ASC", id
        );
        for (Map<String, Object> t : tasks) {
            Long tid = ((Number) t.get("id")).longValue();
            List<Map<String, Object>> wds = jdbc.queryForList(
                    "SELECT * FROM job_card_task_work_details WHERE job_card_task_mechanism_id = ? ORDER BY id DESC LIMIT 1", tid
            );
            if (!wds.isEmpty()) {
                Map<String, Object> wd = new HashMap<>(wds.get(0));
                Long wdId = ((Number) wd.get("id")).longValue();
                wd.put("attachments", jdbc.queryForList("SELECT * FROM job_card_task_work_detail_attachments WHERE job_card_task_work_detail_id = ?", wdId));
                wd.put("old_parts", jdbc.queryForList("SELECT * FROM job_card_task_work_detail_old_parts WHERE job_card_task_work_detail_id = ?", wdId));
                t.put("work_detail", wd);
            }
        }

        Map<Long, BigDecimal> newStock = stockLedgerService.currentNewQtyMap();
        Map<Long, BigDecimal> usedStock = stockLedgerService.currentUsedQtyMap();
        List<Map<String, Object>> parts = jdbc.queryForList("SELECT * FROM job_card_parts WHERE job_card_id = ? ORDER BY id ASC", id);
        for (Map<String, Object> p : parts) {
            Object iidObj = p.get("item_id");
            if (iidObj instanceof Number n) {
                Long iid = n.longValue();
                p.put("in_stock", newStock.getOrDefault(iid, BigDecimal.ZERO));
                p.put("used_in_stock", usedStock.getOrDefault(iid, BigDecimal.ZERO));
            } else {
                p.put("in_stock", BigDecimal.ZERO);
                p.put("used_in_stock", BigDecimal.ZERO);
            }
            Long partId = ((Number) p.get("id")).longValue();
            BigDecimal returned = jdbc.queryForObject(
                    "SELECT COALESCE(SUM(pri.qty_accepted), 0) FROM part_return_items pri JOIN part_returns pr ON pr.id = pri.part_return_id " +
                            "WHERE pri.job_card_part_id = ? AND pr.status = 'Received'", BigDecimal.class, partId);
            BigDecimal pendingRet = jdbc.queryForObject(
                    "SELECT COALESCE(SUM(pri.qty_returned), 0) FROM part_return_items pri JOIN part_returns pr ON pr.id = pri.part_return_id " +
                            "WHERE pri.job_card_part_id = ? AND pr.status = 'Submitted'", BigDecimal.class, partId);
            BigDecimal qty = dec(p.get("qty"), BigDecimal.ZERO);
            BigDecimal ret = returned != null ? returned : BigDecimal.ZERO;
            BigDecimal pend = pendingRet != null ? pendingRet : BigDecimal.ZERO;
            p.put("returned", ret);
            p.put("pending_return", pend);
            p.put("returnable_quantity", qty.subtract(ret).subtract(pend).max(BigDecimal.ZERO));
            p.put("is_additional", p.get("kit_item_id") == null);
        }

        List<Map<String, Object>> checklists = jdbc.queryForList(
                "SELECT jci.id, jci.checklist_master_id, cm.checklist_code, cm.`group`, cm.check_point, cm.method, cm.standard_spec, " +
                        "COALESCE(jcc.status, '') AS qc_status, COALESCE(jcc.status, '') AS status, COALESCE(ccm.cost, 0) AS cost " +
                        "FROM job_card_checklist_items jci " +
                        "JOIN checklist_masters cm ON cm.id = jci.checklist_master_id " +
                        "LEFT JOIN job_card_checklist jcc ON jcc.job_card_id = jci.job_card_id AND jcc.checklist_master_id = jci.checklist_master_id " +
                        "LEFT JOIN checklist_cost_masters ccm ON ccm.checklist_master_id = cm.id " +
                        "WHERE jci.job_card_id = ? ORDER BY jci.id ASC", id
        );
        if (checklists.isEmpty()) {
            String level = Objects.toString(jc.get("level"), "");
            if (!level.isEmpty()) {
                checklists = jdbc.queryForList(
                        "SELECT NULL AS id, cm.id AS checklist_master_id, cm.checklist_code, cm.`group`, cm.check_point, cm.method, cm.standard_spec, " +
                                "COALESCE(jcc.status, '') AS qc_status, COALESCE(jcc.status, '') AS status, COALESCE(ccm.cost, 0) AS cost " +
                                "FROM service_type_checklists stc " +
                                "JOIN pm_level_masters plm ON plm.id = stc.pm_level_master_id " +
                                "JOIN checklist_masters cm ON cm.id = stc.checklist_master_id " +
                                "LEFT JOIN job_card_checklist jcc ON jcc.job_card_id = ? AND jcc.checklist_master_id = cm.id " +
                                "LEFT JOIN checklist_cost_masters ccm ON ccm.checklist_master_id = cm.id " +
                                "WHERE plm.pm_code = ? AND cm.deleted_at IS NULL ORDER BY cm.id ASC",
                        id, level
                );
            }
        }

        List<Map<String, Object>> qcChecklists = jdbc.queryForList(
                "SELECT cm.id AS checklist_master_id, cm.checklist_code, cm.`group`, cm.check_point, cm.method, cm.standard_spec, " +
                        "COALESCE(jcq.status, '') AS qc_status " +
                        "FROM checklist_masters cm " +
                        "LEFT JOIN job_card_qc_close jcq ON jcq.job_card_id = ? AND jcq.checklist_master_id = cm.id " +
                        "WHERE cm.status='active' AND cm.deleted_at IS NULL AND (cm.checklist_code = 'CHK-QC-FINAL' OR LOWER(cm.checklist_code) LIKE '%qc%') " +
                        "ORDER BY cm.`group`, cm.id ASC", id
        );

        List<Map<String, Object>> timelines = jdbc.queryForList("SELECT * FROM job_card_timelines WHERE job_card_id = ? ORDER BY id DESC", id);
        List<Map<String, Object>> attachments = jdbc.queryForList("SELECT * FROM job_card_attachments WHERE job_card_id = ? ORDER BY id DESC", id);
        List<Map<String, Object>> partRequests = jdbc.queryForList(
                "SELECT mpr.*, im.item_name, im.oem_part_no, im.uom, mm.name AS mechanic_name " +
                        "FROM mechanic_part_requests mpr " +
                        "LEFT JOIN item_masters im ON im.id = mpr.item_id " +
                        "LEFT JOIN mechanic_masters mm ON mm.id = mpr.mechanic_id " +
                        "WHERE mpr.job_card_id = ? ORDER BY mpr.id DESC", id
        );

        // Totals + Summary P&L calculation
        boolean isRejected = "Rejected".equalsIgnoreCase(Objects.toString(jc.get("status"), ""));
        BigDecimal partsCost = BigDecimal.ZERO;
        BigDecimal partsSubtotal = BigDecimal.ZERO;
        BigDecimal partsGst = BigDecimal.ZERO;
        Map<String, BigDecimal[]> gstGroup = new LinkedHashMap<>();

        for (Map<String, Object> p : parts) {
            if ("Issued".equalsIgnoreCase(Objects.toString(p.get("status"), ""))) {
                BigDecimal q = dec(p.get("qty"), BigDecimal.ZERO);
                BigDecimal ret = dec(p.get("returned"), BigDecimal.ZERO);
                BigDecimal netQ = q.subtract(ret).max(BigDecimal.ZERO);
                BigDecimal ratio = q.compareTo(BigDecimal.ZERO) > 0 ? netQ.divide(q, 6, RoundingMode.HALF_UP) : BigDecimal.ZERO;

                BigDecimal sv = dec(p.get("sale_value"), BigDecimal.ZERO).multiply(ratio).setScale(2, RoundingMode.HALF_UP);
                BigDecimal ga = dec(p.get("gst_amount"), BigDecimal.ZERO).multiply(ratio).setScale(2, RoundingMode.HALF_UP);
                BigDecimal cv = dec(p.get("value"), BigDecimal.ZERO).multiply(ratio).setScale(2, RoundingMode.HALF_UP);

                partsCost = partsCost.add(cv);
                if (!isRejected) {
                    partsSubtotal = partsSubtotal.add(sv);
                    partsGst = partsGst.add(ga);
                    String gpKey = dec(p.get("gst_pct"), BigDecimal.ZERO).stripTrailingZeros().toPlainString();
                    BigDecimal[] arr = gstGroup.computeIfAbsent(gpKey, k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
                    arr[0] = arr[0].add(sv);
                    arr[1] = arr[1].add(ga);
                }
            }
        }
        BigDecimal labourTotal = BigDecimal.ZERO;
        BigDecimal labourPayout = BigDecimal.ZERO;
        int tasksDone = 0;
        BigDecimal completedHrs = BigDecimal.ZERO;
        BigDecimal bookedHrs = BigDecimal.ZERO;
        for (Map<String, Object> t : tasks) {
            labourTotal = labourTotal.add(dec(t.get("task_amount"), BigDecimal.ZERO));
            labourPayout = labourPayout.add(dec(t.get("lead_amount"), BigDecimal.ZERO)).add(dec(t.get("helper_amount"), BigDecimal.ZERO));
            if ("Completed".equalsIgnoreCase(Objects.toString(t.get("status"), ""))) tasksDone++;
            completedHrs = completedHrs.add(dec(t.get("actual_hrs"), BigDecimal.ZERO));
            bookedHrs = bookedHrs.add(dec(t.get("std_hrs"), BigDecimal.ZERO));
        }
        BigDecimal checklistTotal = BigDecimal.ZERO;
        int chkDone = 0;
        for (Map<String, Object> c : checklists) {
            checklistTotal = checklistTotal.add(dec(c.get("cost"), BigDecimal.ZERO));
            String cs = Objects.toString(c.get("qc_status"), "").toLowerCase();
            if (cs.equals("ok") || cs.equals("notok") || cs.equals("na") || cs.equals("pass") || cs.equals("fail")) chkDone++;
        }

        List<Map<String, Object>> shareRows = jdbc.queryForList("SELECT mechanic_share_pct, lead_share_pct, helper_share_pct FROM company_settings ORDER BY id ASC LIMIT 1");
        Map<String, Object> sharePct = shareRows.isEmpty()
                ? Map.of("mechanic", 45, "lead", 30, "helper", 15)
                : Map.of(
                        "mechanic", dec(shareRows.get(0).get("mechanic_share_pct"), new BigDecimal("45")),
                        "lead", dec(shareRows.get(0).get("lead_share_pct"), new BigDecimal("30")),
                        "helper", dec(shareRows.get(0).get("helper_share_pct"), new BigDecimal("15"))
                );

        List<Map<String, Object>> gstBreakup = new ArrayList<>();
        for (Map.Entry<String, BigDecimal[]> e : gstGroup.entrySet()) {
            gstBreakup.add(Map.of("gst_pct", e.getKey(), "taxable", e.getValue()[0].setScale(2, RoundingMode.HALF_UP), "gst_amount", e.getValue()[1].setScale(2, RoundingMode.HALF_UP)));
        }

        BigDecimal partsProfit = partsSubtotal.subtract(partsCost).setScale(2, RoundingMode.HALF_UP);
        BigDecimal netTaskIncome = labourTotal.subtract(labourPayout).setScale(2, RoundingMode.HALF_UP);
        BigDecimal grandTotal = partsSubtotal.add(partsGst).add(labourTotal).add(checklistTotal).setScale(2, RoundingMode.HALF_UP);
        BigDecimal jcProfit = partsProfit.add(netTaskIncome).setScale(2, RoundingMode.HALF_UP);

        Map<String, Object> totals = new LinkedHashMap<>();
        totals.put("parts_cost", partsCost.setScale(2, RoundingMode.HALF_UP));
        totals.put("parts_subtotal", partsSubtotal.setScale(2, RoundingMode.HALF_UP));
        totals.put("parts_gst", partsGst.setScale(2, RoundingMode.HALF_UP));
        totals.put("parts_total", partsSubtotal.add(partsGst).setScale(2, RoundingMode.HALF_UP));
        totals.put("parts_profit", partsProfit);
        totals.put("labour_total", labourTotal.setScale(2, RoundingMode.HALF_UP));
        totals.put("labour_payout", labourPayout.setScale(2, RoundingMode.HALF_UP));
        totals.put("net_task_income", netTaskIncome);
        totals.put("checklist_total", checklistTotal.setScale(2, RoundingMode.HALF_UP));
        totals.put("grand_total", grandTotal);
        totals.put("jc_profit", jcProfit);
        totals.put("gst_breakup", gstBreakup);

        Map<String, Object> completionSummary = Map.of(
                "tasks_done", tasksDone,
                "tasks_total", tasks.size(),
                "completed_hours", completedHrs.setScale(2, RoundingMode.HALF_UP),
                "booked_hours", bookedHrs.setScale(2, RoundingMode.HALF_UP),
                "checklist_done", chkDone,
                "checklist_total", checklists.size(),
                "parts_issued_lines", parts.stream().filter(p -> "Issued".equalsIgnoreCase(Objects.toString(p.get("status"), ""))).count()
        );

        Map<String, Object> res = new LinkedHashMap<>(jc);
        res.put("tasks", tasks);
        res.put("parts", parts);
        res.put("checklists", checklists);
        res.put("qc_checklists", qcChecklists);
        res.put("timelines", timelines);
        res.put("attachments", attachments);
        res.put("part_requests", partRequests);
        res.put("totals", totals);
        res.put("completion_summary", completionSummary);
        res.put("company_share_pct", sharePct);
        res.put("previous_job", previousJob);
        res.put("pm_tracking", calculatePmTracking(truckNo, Objects.toString(jc.get("vin_no"), ""), id, null));
        return res;
    }

    @Transactional
    public void ensureMechanicAvailable(Long mechanicId, Long excludeTaskId, String excludeType) {
        if (mechanicId == null) return;
        List<Map<String, Object>> busyJc = jdbc.queryForList(
                "SELECT t.id, t.complaint_task, jc.job_card_no FROM job_card_tasks_mechanism t " +
                        "JOIN job_cards jc ON jc.id = t.job_card_id " +
                        "WHERE (t.lead_mechanic_id = ? OR t.helper_mechanic_id = ?) " +
                        "AND t.status = 'In Progress' AND jc.status IN ('In Progress') " +
                        ("jc".equals(excludeType) && excludeTaskId != null ? "AND t.id <> ?" : ""),
                ("jc".equals(excludeType) && excludeTaskId != null)
                        ? new Object[]{mechanicId, mechanicId, excludeTaskId}
                        : new Object[]{mechanicId, mechanicId}
        );
        if (!busyJc.isEmpty()) {
            throw ApiException.unprocessable("mechanic", "Mechanic is currently active on Job Card "
                    + busyJc.get(0).get("job_card_no") + " (" + busyJc.get(0).get("complaint_task") + ").");
        }
    }

    public void priceTask(Long taskId) {
        Map<String, Object> task = jdbc.queryForMap("SELECT * FROM job_card_tasks_mechanism WHERE id = ?", taskId);
        String labourCode = Objects.toString(task.get("labour_code"), "");
        BigDecimal taskAmount = BigDecimal.ZERO;
        if (!labourCode.isEmpty()) {
            List<BigDecimal> costs = jdbc.queryForList(
                    "SELECT cm.cost FROM cost_masters cm JOIN labour_task_masters ltm ON ltm.id = cm.labour_task_master_id WHERE ltm.labour_code = ? LIMIT 1",
                    BigDecimal.class, labourCode
            );
            if (!costs.isEmpty() && costs.get(0) != null) {
                taskAmount = costs.get(0);
            }
        }
        List<Map<String, Object>> cs = jdbc.queryForList("SELECT mechanic_share_pct, lead_share_pct, helper_share_pct FROM company_settings ORDER BY id ASC LIMIT 1");
        BigDecimal mechPct = cs.isEmpty() ? new BigDecimal("45") : dec(cs.get(0).get("mechanic_share_pct"), new BigDecimal("45"));
        BigDecimal leadPct = cs.isEmpty() ? new BigDecimal("30") : dec(cs.get(0).get("lead_share_pct"), new BigDecimal("30"));
        BigDecimal helpPct = cs.isEmpty() ? new BigDecimal("15") : dec(cs.get(0).get("helper_share_pct"), new BigDecimal("15"));

        boolean hasLead = task.get("lead_mechanic_id") != null || (task.get("lead_mechanic") != null && !String.valueOf(task.get("lead_mechanic")).isBlank());
        boolean hasHelper = task.get("helper_mechanic_id") != null || (task.get("helper_mechanic") != null && !String.valueOf(task.get("helper_mechanic")).isBlank());

        BigDecimal leadAmt = BigDecimal.ZERO;
        BigDecimal helperAmt = BigDecimal.ZERO;
        if (hasLead && hasHelper) {
            leadAmt = taskAmount.multiply(leadPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            helperAmt = taskAmount.multiply(helpPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        } else if (hasLead) {
            leadAmt = taskAmount.multiply(mechPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        }

        jdbc.update("UPDATE job_card_tasks_mechanism SET task_amount=?, lead_amount=?, helper_amount=?, priced_at=NOW(), updated_at=NOW() WHERE id=?",
                taskAmount, leadAmt, helperAmt, taskId);
    }

    @Transactional
    public Map<String, Object> startTaskTimer(Long jobCardId, Long taskId, String source) {
        Map<String, Object> task = jdbc.queryForList("SELECT * FROM job_card_tasks_mechanism WHERE id = ? AND job_card_id = ?", taskId, jobCardId)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Task not found."));
        Long leadId = task.get("lead_mechanic_id") instanceof Number n ? n.longValue() : null;
        Long helperId = task.get("helper_mechanic_id") instanceof Number n ? n.longValue() : null;
        ensureMechanicAvailable(leadId, taskId, "jc");
        ensureMechanicAvailable(helperId, taskId, "jc");

        jdbc.update("UPDATE job_card_tasks_mechanism SET status='In Progress', started_at=COALESCE(started_at, NOW()), updated_at=NOW() WHERE id=?", taskId);
        if (leadId != null) {
            jdbc.update("INSERT INTO task_timer_logs (task_type, task_id, place_type, place_id, mechanic_id, mechanic_name, role, started_at, source, created_at, updated_at) VALUES ('job_card', ?, 'job_card', ?, ?, ?, 'lead', NOW(), ?, NOW(), NOW())",
                    taskId, jobCardId, leadId, task.get("lead_mechanic"), source);
        }
        if (helperId != null) {
            jdbc.update("INSERT INTO task_timer_logs (task_type, task_id, place_type, place_id, mechanic_id, mechanic_name, role, started_at, source, created_at, updated_at) VALUES ('job_card', ?, 'job_card', ?, ?, ?, 'helper', NOW(), ?, NOW(), NOW())",
                    taskId, jobCardId, helperId, task.get("helper_mechanic"), source);
        }
        return jdbc.queryForMap("SELECT * FROM job_card_tasks_mechanism WHERE id = ?", taskId);
    }

    @Transactional
    public Map<String, Object> stopTaskTimer(Long jobCardId, Long taskId, boolean completeTask, String holdReason) {
        Map<String, Object> task = jdbc.queryForList("SELECT * FROM job_card_tasks_mechanism WHERE id = ? AND job_card_id = ?", taskId, jobCardId)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Task not found."));

        // Close open timer logs & compute elapsed hours
        List<Map<String, Object>> openLogs = jdbc.queryForList(
                "SELECT id, started_at FROM task_timer_logs WHERE task_type='job_card' AND task_id=? AND ended_at IS NULL", taskId
        );
        LocalDateTime now = LocalDateTime.now();
        double addedSeconds = 0.0;
        if (!openLogs.isEmpty()) {
            for (Map<String, Object> log : openLogs) {
                Object stObj = log.get("started_at");
                if (stObj instanceof Timestamp ts) {
                    addedSeconds = Math.max(addedSeconds, Duration.between(ts.toLocalDateTime(), now).getSeconds());
                }
            }
            jdbc.update("UPDATE task_timer_logs SET ended_at=NOW(), updated_at=NOW() WHERE task_type='job_card' AND task_id=? AND ended_at IS NULL", taskId);
        } else if (task.get("started_at") instanceof Timestamp ts) {
            addedSeconds = Math.max(0, Duration.between(ts.toLocalDateTime(), now).getSeconds());
        }

        BigDecimal prevHrs = dec(task.get("actual_hrs"), BigDecimal.ZERO);
        BigDecimal addedHrs = BigDecimal.valueOf(addedSeconds / 3600.0).setScale(4, RoundingMode.HALF_UP);
        BigDecimal totalHrs = prevHrs.add(addedHrs).setScale(4, RoundingMode.HALF_UP);

        String newStatus = completeTask ? "Completed" : "On Hold";
        jdbc.update("UPDATE job_card_tasks_mechanism SET status=?, actual_hrs=?, ended_at=CASE WHEN ? THEN NOW() ELSE ended_at END, hold_reason=COALESCE(?, hold_reason), updated_at=NOW() WHERE id=?",
                newStatus, totalHrs, completeTask, holdReason, taskId);
        priceTask(taskId);
        return jdbc.queryForMap("SELECT * FROM job_card_tasks_mechanism WHERE id = ?", taskId);
    }

    @Transactional
    public void priceJobCardPart(Long partId) {
        Map<String, Object> part = jdbc.queryForMap("SELECT * FROM job_card_parts WHERE id = ?", partId);
        Long itemId = part.get("item_id") instanceof Number n ? n.longValue() : null;
        Map<String, Object> item = null;
        if (itemId != null) {
            List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM item_masters WHERE id = ?", itemId);
            if (!rows.isEmpty()) item = rows.get(0);
        }
        BigDecimal stdRate = item != null ? dec(item.get("std_purchase_rate"), BigDecimal.ZERO) : BigDecimal.ZERO;
        BigDecimal marginPct = part.get("margin_pct") != null ? dec(part.get("margin_pct"), new BigDecimal("20"))
                : (item != null ? dec(item.get("margin_pct"), new BigDecimal("20")) : new BigDecimal("20"));
        BigDecimal gstPct = part.get("gst_pct") != null ? dec(part.get("gst_pct"), BigDecimal.ZERO)
                : (item != null ? dec(item.get("gst_percentage"), BigDecimal.ZERO) : BigDecimal.ZERO);

        BigDecimal qty = dec(part.get("qty"), BigDecimal.ZERO);
        BigDecimal saleRate = part.get("sale_rate") != null && "Issued".equalsIgnoreCase(Objects.toString(part.get("status"), ""))
                ? dec(part.get("sale_rate"), BigDecimal.ZERO)
                : stdRate.multiply(BigDecimal.ONE.add(marginPct.divide(new BigDecimal("100"), 6, RoundingMode.HALF_UP))).setScale(2, RoundingMode.HALF_UP);
        BigDecimal saleValue = saleRate.multiply(qty).setScale(2, RoundingMode.HALF_UP);
        BigDecimal gstAmount = saleValue.multiply(gstPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal baseValue = stdRate.multiply(qty).setScale(2, RoundingMode.HALF_UP);

        jdbc.update("UPDATE job_card_parts SET value=COALESCE(value, ?), sale_rate=?, margin_pct=?, gst_pct=?, sale_value=?, gst_amount=?, updated_at=NOW() WHERE id=?",
                baseValue, saleRate, marginPct, gstPct, saleValue, gstAmount, partId);
    }

    @Transactional
    public void issueJobCardPart(Long jobCardId, Long partId, String stockType, Long scrapMasterId) {
        Map<String, Object> part = jdbc.queryForList("SELECT * FROM job_card_parts WHERE id = ? AND job_card_id = ?", partId, jobCardId)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Job Card part not found."));
        BigDecimal qty = dec(part.get("qty"), BigDecimal.ZERO);
        if ("used".equalsIgnoreCase(stockType)) {
            issueJobCardPartSplit(jobCardId, partId, BigDecimal.ZERO, qty, scrapMasterId);
        } else {
            issueJobCardPartSplit(jobCardId, partId, qty, BigDecimal.ZERO, scrapMasterId);
        }
    }

    @Transactional
    public void issueJobCardPartSplit(Long jobCardId, Long partId, BigDecimal newQty, BigDecimal usedQty, Long scrapMasterId) {
        Map<String, Object> jc = jdbc.queryForMap("SELECT job_card_no FROM job_cards WHERE id = ?", jobCardId);
        Map<String, Object> part = jdbc.queryForList("SELECT * FROM job_card_parts WHERE id = ? AND job_card_id = ?", partId, jobCardId)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Job Card part not found."));
        if ("Issued".equalsIgnoreCase(Objects.toString(part.get("status"), ""))) {
            throw ApiException.badRequest("Part is already issued.");
        }
        Long itemId = part.get("item_id") instanceof Number n ? n.longValue() : null;
        if (itemId == null) throw ApiException.badRequest("Part is not linked to an Item Master record.");
        BigDecimal totalQty = dec(part.get("qty"), BigDecimal.ZERO);
        BigDecimal nq = newQty != null ? newQty.max(BigDecimal.ZERO) : BigDecimal.ZERO;
        BigDecimal uq = usedQty != null ? usedQty.max(BigDecimal.ZERO) : BigDecimal.ZERO;
        if (nq.add(uq).compareTo(BigDecimal.ZERO) <= 0) {
            nq = totalQty;
        }
        AdminUserDetails user = permissionService.currentUser();
        Long uid = user != null ? user.getId() : null;
        String uname = user != null ? user.getName() : "Admin";
        String jcNo = Objects.toString(jc.get("job_card_no"), "");

        if (nq.compareTo(BigDecimal.ZERO) > 0) {
            stockLedgerService.recordTransaction(
                    "job_card", jobCardId, jcNo, "Job Card Issue", LocalDate.now(), itemId,
                    "deduct", nq, "new", null, "Issued to Job Card " + jcNo, uid, 1, 1
            );
        }
        if (uq.compareTo(BigDecimal.ZERO) > 0) {
            stockLedgerService.recordTransaction(
                    "job_card", jobCardId, jcNo, "Job Card Issue", LocalDate.now(), itemId,
                    "deduct", uq, "used", scrapMasterId, "Issued (Used) to Job Card " + jcNo, uid, 1, 1
            );
        }

        String partCondition = uq.compareTo(BigDecimal.ZERO) > 0 ? "used" : "new";
        jdbc.update("UPDATE job_card_parts SET status='Issued', part_condition=?, used_qty=?, used_stock_id=?, issued_by_name=?, issued_at=NOW(), updated_at=NOW() WHERE id=?",
                partCondition, uq, scrapMasterId, uname, partId);
        priceJobCardPart(partId);
        jdbc.update("INSERT INTO job_card_timelines (job_card_id, event_text, logged_at, created_at, updated_at) VALUES (?, ?, NOW(), NOW(), NOW())",
                jobCardId, "Issued " + nq.add(uq) + " x " + part.get("item_name") + " (new: " + nq + ", used: " + uq + ") by " + uname);
    }

    private BigDecimal dec(Object o, BigDecimal def) {
        if (o == null) return def;
        String s = String.valueOf(o).trim();
        if (s.isEmpty()) return def;
        try { return new BigDecimal(s); } catch (Exception e) { return def; }
    }
}
