package com.servicemanagement.controller;

import com.servicemanagement.security.AdminUserDetails;
import com.servicemanagement.security.PermissionService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminDashboardController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;

    public AdminDashboardController(JdbcTemplate jdbc, PermissionService permissionService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
    }

    private static final List<DateTimeFormatter> TEXT_DATE_FORMATS = List.of(
            DateTimeFormatter.ofPattern("dd-MMM-yy h:mm a", Locale.ENGLISH),
            DateTimeFormatter.ofPattern("dd-MMM-yy", Locale.ENGLISH),
            DateTimeFormatter.ofPattern("dd-MMM-yyyy", Locale.ENGLISH),
            DateTimeFormatter.ISO_LOCAL_DATE,
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
    );

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(
            @RequestParam(required = false) String period,
            @RequestParam(name = "from_date", required = false) String fromDateStr,
            @RequestParam(name = "to_date", required = false) String toDateStr) {
        permissionService.require("Dashboard-index");

        LocalDate today = LocalDate.now();
        String resolvedPeriod = period != null ? period : ((fromDateStr != null || toDateStr != null) ? "custom" : "");
        LocalDate fromDate = parseIsoDate(fromDateStr);
        LocalDate toDate = parseIsoDate(toDateStr);

        switch (resolvedPeriod) {
            case "today" -> { fromDate = today; toDate = today; }
            case "yesterday" -> { fromDate = today.minusDays(1); toDate = today.minusDays(1); }
            case "this_week" -> {
                fromDate = today.with(DayOfWeek.MONDAY);
                toDate = today.with(DayOfWeek.SUNDAY);
            }
            case "this_month" -> {
                fromDate = today.withDayOfMonth(1);
                toDate = today.withDayOfMonth(today.lengthOfMonth());
            }
            default -> {}
        }
        boolean isFiltered = fromDate != null || toDate != null;

        long totalUsers = count("SELECT COUNT(*) FROM users");
        long activeUsers = count("SELECT COUNT(*) FROM users WHERE status = 'active'");
        long totalBranches = count("SELECT COUNT(*) FROM branch_masters");
        long totalRoles = count("SELECT COUNT(*) FROM roles");

        List<String> inactiveRegs = new ArrayList<>();
        inactiveRegs.addAll(jdbc.queryForList("SELECT reg_no FROM vehicle_masters WHERE admin_status = 'inactive' AND reg_no IS NOT NULL", String.class));
        inactiveRegs.addAll(jdbc.queryForList("SELECT reg_no FROM non_connected_vehicles WHERE (status = 'inactive' OR admin_status = 'inactive') AND reg_no IS NOT NULL", String.class));
        Set<String> inactiveSet = new HashSet<>(inactiveRegs);

        List<Map<String, Object>> allPmRows = jdbc.queryForList(
                "SELECT * FROM pm_schedulers WHERE (service_type = 'preventive' OR service_type IS NULL) ORDER BY km_to_due ASC, id DESC"
        );

        List<Map<String, Object>> pmRows = new ArrayList<>();
        for (Map<String, Object> row : allPmRows) {
            String truckNo = Objects.toString(row.get("truck_no"), "");
            if (inactiveSet.contains(truckNo)) continue;
            LocalDate nextDue = parseTextDate(Objects.toString(row.get("next_due_date"), null));
            Integer daysToDue = nextDue != null ? (int) ChronoUnit.DAYS.between(today, nextDue) : null;
            row.put("days_to_due", daysToDue);
            if (isFiltered) {
                if (!inRange(nextDue, fromDate, toDate)) continue;
            }
            pmRows.add(row);
        }

        long totalVehicles = pmRows.size();
        long pmOverdue = pmRows.stream().filter(r -> "Overdue".equalsIgnoreCase(Objects.toString(r.get("status"), ""))).count();
        long pmDueSoon = pmRows.stream().filter(r -> "Due Soon".equalsIgnoreCase(Objects.toString(r.get("status"), ""))).count();
        long pmOk = pmRows.stream().filter(r -> "OK".equalsIgnoreCase(Objects.toString(r.get("status"), ""))).count();

        long inWorkshop;
        if (isFiltered) {
            List<Map<String, Object>> jcs = jdbc.queryForList("SELECT truck_no, time_in, created_at FROM job_cards WHERE COALESCE(status, '') <> 'Rejected'");
            Set<String> trucks = new HashSet<>();
            for (Map<String, Object> jc : jcs) {
                LocalDate d = parseTextDate(Objects.toString(jc.get("time_in"), null));
                if (d == null && jc.get("created_at") != null) {
                    d = parseTextDate(String.valueOf(jc.get("created_at")));
                }
                if (inRange(d, fromDate, toDate)) {
                    trucks.add(Objects.toString(jc.get("truck_no"), ""));
                }
            }
            inWorkshop = trucks.size();
        } else {
            inWorkshop = count("SELECT COUNT(DISTINCT truck_no) FROM job_cards WHERE status IN ('In Progress', 'On Hold', 'Completed')");
        }
        long onRoad = Math.max(totalVehicles - inWorkshop, 0);

        StringBuilder mSql = new StringBuilder("SELECT * FROM workshop_machines WHERE 1=1");
        List<Object> mParams = new ArrayList<>();
        if (fromDate != null) {
            mSql.append(" AND DATE(next_due) >= ?");
            mParams.add(fromDate.toString());
        }
        if (toDate != null) {
            mSql.append(" AND DATE(next_due) <= ?");
            mParams.add(toDate.toString());
        }
        List<Map<String, Object>> machines = jdbc.queryForList(mSql.toString(), mParams.toArray());
        long workshopMachines = machines.size();
        long machinesOverdue = 0;
        long machinesDueThisWeek = 0;
        List<Map<String, Object>> machineAlerts = new ArrayList<>();
        for (Map<String, Object> m : machines) {
            LocalDate nd = parseTextDate(Objects.toString(m.get("next_due"), null));
            if (nd != null) {
                long d = ChronoUnit.DAYS.between(today, nd);
                m.put("days_to_due", d);
                if (d < 0) machinesOverdue++;
                else if (d >= 1 && d <= 7) machinesDueThisWeek++;
                machineAlerts.add(m);
            }
        }
        machineAlerts.sort(Comparator.comparing(m -> Objects.toString(m.get("next_due"), "9999-12-31")));
        if (machineAlerts.size() > 6) machineAlerts = machineAlerts.subList(0, 6);

        List<Map<String, Object>> activePlans = jdbc.queryForList("SELECT * FROM preventive_maintenance_plans WHERE status = 'active' ORDER BY id ASC");
        Double avgIntervalKm = activePlans.stream()
                .map(p -> p.get("interval_km"))
                .filter(Objects::nonNull)
                .mapToDouble(v -> ((Number) v).doubleValue())
                .average().orElse(0.0);

        long openJobCards = count("SELECT COUNT(*) FROM job_cards WHERE status IN ('In Progress', 'On Hold', 'Completed')");
        long openMwos = count("SELECT COUNT(*) FROM machine_work_orders WHERE status IN ('Approved', 'In Progress', 'On Hold', 'Sent to QC')");
        long pendingPartRequests = count("SELECT COUNT(*) FROM job_card_parts WHERE status IN ('Requested', 'Pending')");
        long pendingServiceBookings = count("SELECT COUNT(*) FROM service_bookings WHERE status IN ('Pending', 'Approved')");

        List<Map<String, Object>> recentJobCards = jdbc.queryForList(
                "SELECT id, job_card_no, truck_no, job_type, level, status, time_in FROM job_cards ORDER BY id DESC LIMIT 6"
        );

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("totalUsers", totalUsers);
        res.put("activeUsers", activeUsers);
        res.put("totalBranches", totalBranches);
        res.put("totalRoles", totalRoles);
        res.put("totalVehicles", totalVehicles);
        res.put("pmOverdue", pmOverdue);
        res.put("pmDueSoon", pmDueSoon);
        res.put("pmOk", pmOk);
        res.put("inWorkshop", inWorkshop);
        res.put("onRoad", onRoad);
        res.put("workshopMachines", workshopMachines);
        res.put("machinesOverdue", machinesOverdue);
        res.put("machinesDueThisWeek", machinesDueThisWeek);
        res.put("openJobCards", openJobCards);
        res.put("openMwos", openMwos);
        res.put("pendingPartRequests", pendingPartRequests);
        res.put("pendingServiceBookings", pendingServiceBookings);
        res.put("activePlans", activePlans);
        res.put("avgIntervalKm", Math.round(avgIntervalKm));
        res.put("vehiclePmRows", pmRows.size() > 10 ? pmRows.subList(0, 10) : pmRows);
        res.put("machineAlerts", machineAlerts);
        res.put("recentJobCards", recentJobCards);
        res.put("fromDate", fromDate != null ? fromDate.toString() : null);
        res.put("toDate", toDate != null ? toDate.toString() : null);
        res.put("isFiltered", isFiltered);
        res.put("datePeriod", resolvedPeriod);
        return res;
    }

    @GetMapping("/global-search")
    public Map<String, Object> globalSearch(@RequestParam(defaultValue = "") String q) {
        String query = q.trim();
        if (query.length() < 2) {
            return Map.of("success", true, "query", query, "groups", List.of(), "total", 0);
        }
        String like = "%" + query + "%";
        List<Map<String, Object>> groups = new ArrayList<>();
        int total = 0;

        AdminUserDetails user = permissionService.currentUser();
        boolean isAdmin = user != null && user.isAdmin();

        if (isAdmin || permissionService.canAny("JobCard-index", "JobCard-edit")) {
            List<Map<String, Object>> jcs = jdbc.queryForList(
                    "SELECT id, job_card_no, truck_no, status, created_at FROM job_cards WHERE job_card_no LIKE ? OR truck_no LIKE ? ORDER BY id DESC LIMIT 5",
                    like, like
            );
            if (!jcs.isEmpty()) {
                List<Map<String, Object>> items = jcs.stream().map(jc -> Map.<String, Object>of(
                        "id", jc.get("id"),
                        "title", Objects.toString(jc.get("job_card_no"), ""),
                        "subtitle", "Truck: " + Objects.toString(jc.get("truck_no"), ""),
                        "badge", Objects.toString(jc.get("status"), "In Progress"),
                        "route", "/job-cards/" + jc.get("id") + "/edit"
                )).toList();
                groups.add(Map.of("category", "Job Cards", "items", items));
                total += items.size();
            }
        }

        if (isAdmin || permissionService.canAny("VehicleMaster-index", "VehicleMaster-edit")) {
            List<Map<String, Object>> vs = jdbc.queryForList(
                    "SELECT id, reg_no, make, vehicle_model, admin_status FROM vehicle_masters WHERE reg_no LIKE ? OR vin_no LIKE ? OR vehicle_model LIKE ? LIMIT 5",
                    like, like, like
            );
            if (!vs.isEmpty()) {
                List<Map<String, Object>> items = vs.stream().map(v -> Map.<String, Object>of(
                        "id", v.get("id"),
                        "title", Objects.toString(v.get("reg_no"), ""),
                        "subtitle", (Objects.toString(v.get("make"), "") + " " + Objects.toString(v.get("vehicle_model"), "")).trim(),
                        "badge", Objects.toString(v.get("admin_status"), "active"),
                        "route", "/vehicles/" + v.get("id")
                )).toList();
                groups.add(Map.of("category", "Connected Vehicles", "items", items));
                total += items.size();
            }
        }

        if (isAdmin || permissionService.canAny("ItemMaster-index", "CurrentStock-index")) {
            List<Map<String, Object>> its = jdbc.queryForList(
                    "SELECT id, item_name, oem_part_no, brand, category FROM item_masters WHERE item_name LIKE ? OR oem_part_no LIKE ? OR brand LIKE ? LIMIT 5",
                    like, like, like
            );
            if (!its.isEmpty()) {
                List<Map<String, Object>> items = its.stream().map(it -> Map.<String, Object>of(
                        "id", it.get("id"),
                        "title", Objects.toString(it.get("item_name"), ""),
                        "subtitle", "Part No: " + Objects.toString(it.get("oem_part_no"), "-") + " • " + Objects.toString(it.get("brand"), ""),
                        "badge", Objects.toString(it.get("category"), "Item"),
                        "route", "/item-masters/" + it.get("id")
                )).toList();
                groups.add(Map.of("category", "Items & Spare Parts", "items", items));
                total += items.size();
            }
        }

        if (isAdmin || permissionService.canAny("MachineWorkOrder-index", "MachineWorkOrder-edit")) {
            List<Map<String, Object>> mwos = jdbc.queryForList(
                    "SELECT id, mwo_no, asset_code, machine_tool, status FROM machine_work_orders WHERE mwo_no LIKE ? OR asset_code LIKE ? OR machine_tool LIKE ? ORDER BY id DESC LIMIT 5",
                    like, like, like
            );
            if (!mwos.isEmpty()) {
                List<Map<String, Object>> items = mwos.stream().map(m -> Map.<String, Object>of(
                        "id", m.get("id"),
                        "title", Objects.toString(m.get("mwo_no"), ""),
                        "subtitle", Objects.toString(m.get("asset_code"), "") + " - " + Objects.toString(m.get("machine_tool"), ""),
                        "badge", Objects.toString(m.get("status"), "Draft"),
                        "route", "/machine-work-orders/" + m.get("id")
                )).toList();
                groups.add(Map.of("category", "Machine Work Orders", "items", items));
                total += items.size();
            }
        }

        return Map.of("success", true, "query", query, "groups", groups, "total", total);
    }

    private long count(String sql) {
        Long val = jdbc.queryForObject(sql, Long.class);
        return val != null ? val : 0L;
    }

    private LocalDate parseIsoDate(String s) {
        if (s == null || s.isBlank()) return null;
        try { return LocalDate.parse(s.trim().substring(0, 10)); } catch (Exception e) { return null; }
    }

    private LocalDate parseTextDate(String s) {
        if (s == null || s.isBlank()) return null;
        String t = s.trim();
        for (DateTimeFormatter fmt : TEXT_DATE_FORMATS) {
            try { return LocalDate.parse(t, fmt); } catch (Exception ignored) {}
        }
        try { return LocalDateTime.parse(t.replace(" ", "T")).toLocalDate(); } catch (Exception ignored) {}
        try { return LocalDate.parse(t.substring(0, Math.min(10, t.length()))); } catch (Exception ignored) {}
        return null;
    }

    private boolean inRange(LocalDate d, LocalDate from, LocalDate to) {
        if (d == null) return false;
        if (from != null && d.isBefore(from)) return false;
        if (to != null && d.isAfter(to)) return false;
        return true;
    }
}
