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
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminProcurementController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final AuditLogService auditLogService;
    private final NumberSeriesService numberSeriesService;
    private final StockLedgerService stockLedgerService;
    private final ExportService exportService;

    public AdminProcurementController(JdbcTemplate jdbc, PermissionService permissionService, AuditLogService auditLogService, NumberSeriesService numberSeriesService, StockLedgerService stockLedgerService, ExportService exportService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.auditLogService = auditLogService;
        this.numberSeriesService = numberSeriesService;
        this.stockLedgerService = stockLedgerService;
        this.exportService = exportService;
    }

    @GetMapping("/procurement/lookups")
    public Map<String, Object> procurementLookups() {
        return Map.of(
                "vendors", jdbc.queryForList("SELECT id, vendor_id, vendor_name, state, gstin, credit_days FROM vendor_masters WHERE status='active' ORDER BY vendor_name"),
                "items", jdbc.queryForList("SELECT id, item_id, item_name, category, brand, uom, hsn_code, gst_percentage, std_purchase_rate FROM item_masters WHERE status='active' ORDER BY item_name"),
                "company", jdbc.queryForList("SELECT name, address, delivery_address, state, gst_no, term_condition FROM company_settings ORDER BY id ASC LIMIT 1").stream().findFirst().orElse(Map.of())
        );
    }

    // ===================== PURCHASE ORDERS =====================

    @GetMapping("/purchase-orders/next-number")
    public Map<String, Object> nextPoNumber() {
        return Map.of("po_number", numberSeriesService.nextNumber("purchase_orders", "po_number", "PO", LocalDate.now(), 4));
    }

    @GetMapping("/purchase-orders")
    public Map<String, Object> listPurchaseOrders(@RequestParam(required = false) String status,
                                                  @RequestParam(required = false) String search) {
        permissionService.require("PurchaseOrder-index");
        StringBuilder sql = new StringBuilder(
                "SELECT po.*, vm.vendor_name FROM purchase_orders po LEFT JOIN vendor_masters vm ON vm.id = po.vendor_id WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank()) {
            sql.append(" AND po.status = ?");
            params.add(status);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (po.po_number LIKE ? OR vm.vendor_name LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l));
        }
        sql.append(" ORDER BY po.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/purchase-orders/export")
    public ResponseEntity<byte[]> exportPurchaseOrders() {
        permissionService.require("PurchaseOrder-index");
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT po.po_number, po.po_date, vm.vendor_name, po.taxable_amount, po.tax_amount, po.total_amount, po.status FROM purchase_orders po LEFT JOIN vendor_masters vm ON vm.id = po.vendor_id ORDER BY po.id DESC"
        );
        return exportService.toExcelFromMaps("purchase-orders.xlsx", "Purchase Orders",
                List.of("PO Number", "PO Date", "Vendor", "Taxable", "Tax", "Total", "Status"),
                List.of("po_number", "po_date", "vendor_name", "taxable_amount", "tax_amount", "total_amount", "status"), rows);
    }

    @GetMapping("/purchase-orders/{id}")
    public Map<String, Object> getPurchaseOrder(@PathVariable Long id) {
        permissionService.require("PurchaseOrder-index");
        Map<String, Object> po = jdbc.queryForList(
                "SELECT po.*, vm.vendor_name, vm.gstin AS vendor_gstin, vm.state AS vendor_state FROM purchase_orders po LEFT JOIN vendor_masters vm ON vm.id = po.vendor_id WHERE po.id = ?", id
        ).stream().findFirst().orElseThrow(() -> ApiException.notFound("Purchase Order not found."));
        po.put("items", jdbc.queryForList(
                "SELECT poi.*, im.item_name, im.oem_part_no FROM purchase_order_items poi LEFT JOIN item_masters im ON im.id = poi.item_id WHERE poi.purchase_order_id = ? ORDER BY poi.id ASC", id
        ));
        return po;
    }

    @PostMapping("/purchase-orders")
    @Transactional
    public Map<String, Object> createPurchaseOrder(@RequestBody Map<String, Object> body) {
        permissionService.require("PurchaseOrder-create");
        Long vendorId = Long.parseLong(String.valueOf(body.get("vendor_id")));
        String poDate = str(body.getOrDefault("po_date", LocalDate.now().toString()));
        String poNumber = numberSeriesService.nextNumber("purchase_orders", "po_number", "PO", LocalDate.parse(poDate), 4);
        AdminUserDetails user = permissionService.currentUser();

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = body.get("items") instanceof List<?> l ? (List<Map<String, Object>>) l : List.of();
        if (items.isEmpty()) throw ApiException.unprocessable("items", "At least one item is required.");

        BigDecimal taxable = BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;
        for (Map<String, Object> it : items) {
            BigDecimal qty = dec(it.get("quantity"), BigDecimal.ZERO);
            BigDecimal rate = dec(it.get("rate"), BigDecimal.ZERO);
            BigDecimal gstPct = dec(it.get("gst_percent"), BigDecimal.ZERO);
            BigDecimal lineVal = qty.multiply(rate).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTax = lineVal.multiply(gstPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            taxable = taxable.add(lineVal);
            tax = tax.add(lineTax);
        }
        BigDecimal total = taxable.add(tax).setScale(2, RoundingMode.HALF_UP);

        BigDecimal finalTaxable = taxable;
        BigDecimal finalTax = tax;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO purchase_orders (po_number, vendor_id, po_date, status, taxable_amount, gst_type, gst_percent, tax_amount, total_amount, round_off, terms_conditions, remark, bill_to, ship_to, created_by, created_at, updated_at) " +
                            "VALUES (?, ?, ?, 'New', ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, poNumber);
            ps.setLong(2, vendorId);
            ps.setString(3, poDate);
            ps.setBigDecimal(4, finalTaxable);
            ps.setString(5, str(body.getOrDefault("gst_type", "CGST_SGST")));
            ps.setBigDecimal(6, dec(body.get("gst_percent"), BigDecimal.ZERO));
            ps.setBigDecimal(7, finalTax);
            ps.setBigDecimal(8, total);
            ps.setString(9, str(body.get("terms_conditions")));
            ps.setString(10, str(body.get("remark")));
            ps.setString(11, str(body.get("bill_to")));
            ps.setString(12, str(body.get("ship_to")));
            ps.setObject(13, user != null ? user.getId() : null);
            return ps;
        }, kh);
        Long poId = kh.getKey().longValue();

        for (Map<String, Object> it : items) {
            Long itemId = Long.parseLong(String.valueOf(it.get("item_id")));
            Map<String, Object> master = jdbc.queryForMap("SELECT category, brand, uom, hsn_code, gst_percentage FROM item_masters WHERE id = ?", itemId);
            BigDecimal qty = dec(it.get("quantity"), BigDecimal.ONE);
            BigDecimal rate = dec(it.get("rate"), BigDecimal.ZERO);
            BigDecimal gstPct = it.get("gst_percent") != null ? dec(it.get("gst_percent"), BigDecimal.ZERO) : dec(master.get("gst_percentage"), BigDecimal.ZERO);
            BigDecimal val = qty.multiply(rate).setScale(2, RoundingMode.HALF_UP);
            jdbc.update(
                    "INSERT INTO purchase_order_items (purchase_order_id, item_id, category, brand, uom, hsn_code, gst_percent, quantity, rate, total_value, remark, received_quantity, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NOW(), NOW())",
                    poId, itemId, strOr(it.get("category"), master.get("category")), strOr(it.get("brand"), master.get("brand")),
                    strOr(it.get("uom"), master.get("uom")), strOr(it.get("hsn_code"), master.get("hsn_code")),
                    gstPct, qty, rate, val, str(it.get("remark"))
            );
        }
        auditLogService.log("App\\Models\\PurchaseOrder", poId, "created", "Created PO " + poNumber, null, body);
        return getPurchaseOrder(poId);
    }

    @PostMapping("/purchase-orders/{id}/status")
    public Map<String, Object> changePoStatus(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.requireAny("PurchaseOrder-edit", "PurchaseOrder-action");
        String status = reqStr(body, "status", "Status is required.");
        String remark = str(body.get("status_remark"));
        AdminUserDetails user = permissionService.currentUser();
        jdbc.update("UPDATE purchase_orders SET status=?, status_remark=?, status_changed_at=NOW(), status_changed_by=?, updated_at=NOW() WHERE id=?",
                status, remark, user != null ? user.getId() : null, id);
        return getPurchaseOrder(id);
    }

    @GetMapping("/purchase-order-items")
    public Map<String, Object> listPurchaseOrderItems(@RequestParam(required = false) String search) {
        permissionService.require("PurchaseOrderItem-index");
        String sql = "SELECT poi.*, po.po_number, po.po_date, po.status AS po_status, vm.vendor_name, im.item_name, im.oem_part_no " +
                "FROM purchase_order_items poi " +
                "JOIN purchase_orders po ON po.id = poi.purchase_order_id " +
                "LEFT JOIN vendor_masters vm ON vm.id = po.vendor_id " +
                "LEFT JOIN item_masters im ON im.id = poi.item_id WHERE 1=1" +
                (search != null && !search.isBlank() ? " AND (po.po_number LIKE ? OR im.item_name LIKE ? OR vm.vendor_name LIKE ?)" : "") +
                " ORDER BY poi.id DESC";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%", "%" + search.trim() + "%", "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        return Map.of("data", data);
    }

    @GetMapping("/purchase-order-items/export")
    public ResponseEntity<byte[]> exportPoItems() {
        permissionService.require("PurchaseOrderItem-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) listPurchaseOrderItems(null).get("data");
        return exportService.toExcelFromMaps("purchase-order-items.xlsx", "PO Items",
                List.of("PO Number", "PO Date", "Vendor", "Item", "Qty", "Received Qty", "Rate", "Total"),
                List.of("po_number", "po_date", "vendor_name", "item_name", "quantity", "received_quantity", "rate", "total_value"), data);
    }

    // ===================== PURCHASE INVOICES =====================

    @GetMapping("/purchase-invoices/next-number")
    public Map<String, Object> nextInvoiceNumber() {
        return Map.of("system_invoice_no", numberSeriesService.nextNumber("purchase_invoices", "system_invoice_no", "PINV", LocalDate.now(), 4));
    }

    @GetMapping("/purchase-invoices")
    public Map<String, Object> listPurchaseInvoices(@RequestParam(required = false) String search) {
        permissionService.require("PurchaseInvoice-index");
        String sql = "SELECT pi.*, vm.vendor_name, po.po_number, " +
                "COALESCE((SELECT SUM(vp.amount) FROM vendor_payments vp WHERE vp.purchase_invoice_id = pi.id), 0) AS paid_amount " +
                "FROM purchase_invoices pi " +
                "LEFT JOIN vendor_masters vm ON vm.id = pi.vendor_id " +
                "LEFT JOIN purchase_orders po ON po.id = pi.purchase_order_id WHERE 1=1" +
                (search != null && !search.isBlank() ? " AND (pi.system_invoice_no LIKE ? OR pi.invoice_number LIKE ? OR vm.vendor_name LIKE ?)" : "") +
                " ORDER BY pi.id DESC";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%", "%" + search.trim() + "%", "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        return Map.of("data", data);
    }

    @GetMapping("/purchase-invoices/{id}")
    public Map<String, Object> getPurchaseInvoice(@PathVariable Long id) {
        permissionService.require("PurchaseInvoice-index");
        Map<String, Object> inv = jdbc.queryForList(
                "SELECT pi.*, vm.vendor_name, po.po_number FROM purchase_invoices pi LEFT JOIN vendor_masters vm ON vm.id = pi.vendor_id LEFT JOIN purchase_orders po ON po.id = pi.purchase_order_id WHERE pi.id = ?", id
        ).stream().findFirst().orElseThrow(() -> ApiException.notFound("Purchase Invoice not found."));
        inv.put("items", jdbc.queryForList(
                "SELECT pii.*, im.item_name FROM purchase_invoice_items pii LEFT JOIN item_masters im ON im.id = pii.item_id WHERE pii.purchase_invoice_id = ?", id
        ));
        inv.put("payments", jdbc.queryForList("SELECT * FROM vendor_payments WHERE purchase_invoice_id = ? ORDER BY id DESC", id));
        return inv;
    }

    @PostMapping("/purchase-invoices")
    @Transactional
    public Map<String, Object> createPurchaseInvoice(@RequestBody Map<String, Object> body) {
        permissionService.require("PurchaseInvoice-create");
        Long vendorId = Long.parseLong(String.valueOf(body.get("vendor_id")));
        Long poId = numOrNull(body.get("purchase_order_id")) instanceof Number n ? n.longValue() : null;
        String invDate = str(body.getOrDefault("invoice_date", LocalDate.now().toString()));
        String sysInvNo = numberSeriesService.nextNumber("purchase_invoices", "system_invoice_no", "PINV", LocalDate.parse(invDate), 4);
        String vendorInvNo = reqStr(body, "invoice_number", "Vendor invoice number is required.");
        AdminUserDetails user = permissionService.currentUser();

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = body.get("items") instanceof List<?> l ? (List<Map<String, Object>>) l : List.of();
        BigDecimal taxable = BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;
        for (Map<String, Object> it : items) {
            BigDecimal qty = dec(it.get("invoiced_quantity"), dec(it.get("quantity"), BigDecimal.ONE));
            BigDecimal rate = dec(it.get("rate"), BigDecimal.ZERO);
            BigDecimal gstPct = dec(it.get("gst_percent"), BigDecimal.ZERO);
            BigDecimal lineVal = qty.multiply(rate).setScale(2, RoundingMode.HALF_UP);
            taxable = taxable.add(lineVal);
            tax = tax.add(lineVal.multiply(gstPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP));
        }
        BigDecimal total = taxable.add(tax).setScale(2, RoundingMode.HALF_UP);

        BigDecimal fTaxable = taxable, fTax = tax;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO purchase_invoices (system_invoice_no, invoice_number, invoice_date, vendor_id, purchase_order_id, taxable_amount, gst_type, tax_amount, round_off, total_amount, status, remark, created_by, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'Pending', ?, ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, sysInvNo);
            ps.setString(2, vendorInvNo);
            ps.setString(3, invDate);
            ps.setLong(4, vendorId);
            ps.setObject(5, poId);
            ps.setBigDecimal(6, fTaxable);
            ps.setString(7, str(body.getOrDefault("gst_type", "CGST_SGST")));
            ps.setBigDecimal(8, fTax);
            ps.setBigDecimal(9, total);
            ps.setString(10, str(body.get("remark")));
            ps.setObject(11, user != null ? user.getId() : null);
            return ps;
        }, kh);
        Long invId = kh.getKey().longValue();

        for (Map<String, Object> it : items) {
            Long itemId = Long.parseLong(String.valueOf(it.get("item_id")));
            BigDecimal qty = dec(it.get("invoiced_quantity"), dec(it.get("quantity"), BigDecimal.ONE));
            BigDecimal rate = dec(it.get("rate"), BigDecimal.ZERO);
            BigDecimal gstPct = dec(it.get("gst_percent"), BigDecimal.ZERO);
            BigDecimal lineTaxable = qty.multiply(rate).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTotal = lineTaxable.add(lineTaxable.multiply(gstPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP));
            jdbc.update(
                    "INSERT INTO purchase_invoice_items (purchase_invoice_id, purchase_order_item_id, item_id, po_quantity, invoiced_quantity, received_quantity, rate, gst_percent, taxable_value, total_value, category, brand, uom, hsn_code, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                    invId, numOrNull(it.get("purchase_order_item_id")), itemId, dec(it.get("po_quantity"), qty),
                    qty, rate, gstPct, lineTaxable, lineTotal, str(it.get("category")), str(it.get("brand")), str(it.get("uom")), str(it.get("hsn_code"))
            );
        }
        return getPurchaseInvoice(invId);
    }

    @PostMapping("/purchase-invoices/{id}/cancel")
    public Map<String, Object> cancelInvoice(@PathVariable Long id) {
        permissionService.requireAny("PurchaseInvoice-edit", "PurchaseInvoice-action");
        jdbc.update("UPDATE purchase_invoices SET status='Cancelled', updated_at=NOW() WHERE id=?", id);
        return getPurchaseInvoice(id);
    }

    // ===================== GRN (INWARD) =====================

    @GetMapping("/grn/next-number")
    public Map<String, Object> nextGrnNumber() {
        return Map.of("grn_number", numberSeriesService.nextNumber("grn", "grn_number", "INW", LocalDate.now(), 4));
    }

    @GetMapping("/grn")
    public Map<String, Object> listGrns(@RequestParam(required = false) String status,
                                        @RequestParam(required = false) String search) {
        permissionService.require("Grn-index");
        StringBuilder sql = new StringBuilder(
                "SELECT g.*, vm.vendor_name, po.po_number FROM grn g " +
                        "LEFT JOIN vendor_masters vm ON vm.id = g.vendor_id " +
                        "LEFT JOIN purchase_orders po ON po.id = g.purchase_order_id WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank()) {
            sql.append(" AND g.status = ?");
            params.add(status);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (g.grn_number LIKE ? OR g.vendor_invoice_no LIKE ? OR vm.vendor_name LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l));
        }
        sql.append(" ORDER BY g.id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/grn/export")
    public ResponseEntity<byte[]> exportGrns() {
        permissionService.require("Grn-index");
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT g.grn_number, g.grn_date, g.inward_type, vm.vendor_name, g.vendor_invoice_no, g.invoice_value, g.status FROM grn g LEFT JOIN vendor_masters vm ON vm.id = g.vendor_id ORDER BY g.id DESC"
        );
        return exportService.toExcelFromMaps("inward-grn.xlsx", "GRN Inward",
                List.of("Inward No", "Date", "Type", "Vendor", "Vendor Invoice No", "Invoice Value", "Status"),
                List.of("grn_number", "grn_date", "inward_type", "vendor_name", "vendor_invoice_no", "invoice_value", "status"), rows);
    }

    @GetMapping("/grn/{id}")
    public Map<String, Object> getGrn(@PathVariable Long id) {
        permissionService.require("Grn-index");
        Map<String, Object> g = jdbc.queryForList(
                "SELECT g.*, vm.vendor_name, po.po_number FROM grn g LEFT JOIN vendor_masters vm ON vm.id = g.vendor_id LEFT JOIN purchase_orders po ON po.id = g.purchase_order_id WHERE g.id = ?", id
        ).stream().findFirst().orElseThrow(() -> ApiException.notFound("Inward GRN not found."));
        g.put("items", jdbc.queryForList(
                "SELECT gi.*, im.item_name, im.oem_part_no FROM grn_items gi LEFT JOIN item_masters im ON im.id = gi.item_id WHERE gi.grn_id = ?", id
        ));
        return g;
    }

    @PostMapping("/grn")
    @Transactional
    public Map<String, Object> createGrn(@RequestBody Map<String, Object> body) {
        permissionService.require("Grn-create");
        Long vendorId = Long.parseLong(String.valueOf(body.get("vendor_id")));
        String grnDate = str(body.getOrDefault("grn_date", LocalDate.now().toString()));
        String grnNo = numberSeriesService.nextNumber("grn", "grn_number", "INW", LocalDate.parse(grnDate), 4);
        AdminUserDetails user = permissionService.currentUser();

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = body.get("items") instanceof List<?> l ? (List<Map<String, Object>>) l : List.of();
        if (items.isEmpty()) throw ApiException.unprocessable("items", "At least one inward item is required.");

        BigDecimal taxable = BigDecimal.ZERO;
        BigDecimal totalTax = BigDecimal.ZERO;
        for (Map<String, Object> it : items) {
            BigDecimal accQty = dec(it.get("accepted_qty"), dec(it.get("received_qty"), BigDecimal.ONE));
            BigDecimal rate = dec(it.get("rate"), BigDecimal.ZERO);
            BigDecimal gstPct = dec(it.get("gst_percent"), BigDecimal.ZERO);
            BigDecimal val = accQty.multiply(rate).setScale(2, RoundingMode.HALF_UP);
            taxable = taxable.add(val);
            totalTax = totalTax.add(val.multiply(gstPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP));
        }
        BigDecimal invoiceVal = taxable.add(totalTax).setScale(2, RoundingMode.HALF_UP);

        BigDecimal fTaxable = taxable, fHalfTax = totalTax.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP), fInvVal = invoiceVal;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO grn (grn_number, grn_date, inward_type, purchase_order_id, purchase_invoice_id, vendor_id, vendor_invoice_no, invoice_date, vehicle_lr_no, received_by, taxable_value, cgst_amount, sgst_amount, igst_amount, invoice_value, round_off, status, remark, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, 'Pending', ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, grnNo);
            ps.setString(2, grnDate);
            ps.setString(3, str(body.getOrDefault("inward_type", body.get("purchase_order_id") != null ? "Against PO" : "Direct Purchase")));
            ps.setObject(4, numOrNull(body.get("purchase_order_id")));
            ps.setObject(5, numOrNull(body.get("purchase_invoice_id")));
            ps.setLong(6, vendorId);
            ps.setString(7, str(body.get("vendor_invoice_no")));
            ps.setString(8, str(body.getOrDefault("invoice_date", grnDate)));
            ps.setString(9, str(body.get("vehicle_lr_no")));
            ps.setString(10, str(body.getOrDefault("received_by", user != null ? user.getName() : "Admin")));
            ps.setBigDecimal(11, fTaxable);
            ps.setBigDecimal(12, fHalfTax);
            ps.setBigDecimal(13, fHalfTax);
            ps.setBigDecimal(14, fInvVal);
            ps.setString(15, str(body.get("remark")));
            return ps;
        }, kh);
        Long grnId = kh.getKey().longValue();

        for (Map<String, Object> it : items) {
            Long itemId = Long.parseLong(String.valueOf(it.get("item_id")));
            Map<String, Object> master = jdbc.queryForMap("SELECT category, brand, uom, hsn_code FROM item_masters WHERE id=?", itemId);
            BigDecimal poQty = dec(it.get("po_qty"), BigDecimal.ZERO);
            BigDecimal recQty = dec(it.get("received_qty"), BigDecimal.ONE);
            BigDecimal accQty = dec(it.get("accepted_qty"), recQty);
            BigDecimal rejQty = dec(it.get("rejected_qty"), BigDecimal.ZERO);
            BigDecimal rate = dec(it.get("rate"), BigDecimal.ZERO);
            BigDecimal val = accQty.multiply(rate).setScale(2, RoundingMode.HALF_UP);
            jdbc.update(
                    "INSERT INTO grn_items (grn_id, purchase_order_item_id, purchase_invoice_item_id, item_id, po_qty, received_qty, accepted_qty, rejected_qty, rejection_reason, rate, taxable_value, category, brand, uom, hsn_code, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                    grnId, numOrNull(it.get("purchase_order_item_id")), numOrNull(it.get("purchase_invoice_item_id")),
                    itemId, poQty, recQty, accQty, rejQty, str(it.get("rejection_reason")), rate, val,
                    strOr(it.get("category"), master.get("category")), strOr(it.get("brand"), master.get("brand")),
                    strOr(it.get("uom"), master.get("uom")), strOr(it.get("hsn_code"), master.get("hsn_code"))
            );
        }
        return getGrn(grnId);
    }

    @PostMapping("/grn/{id}/approve")
    @Transactional
    public Map<String, Object> approveGrn(@PathVariable Long id) {
        permissionService.requireAny("Grn-action", "Grn-edit");
        Map<String, Object> grn = getGrn(id);
        if ("Approved".equalsIgnoreCase(Objects.toString(grn.get("status"), ""))) {
            throw ApiException.badRequest("GRN is already approved.");
        }
        AdminUserDetails user = permissionService.currentUser();
        Long uid = user != null ? user.getId() : null;
        String uname = user != null ? user.getName() : "Admin";

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> items = (List<Map<String, Object>>) grn.get("items");
        int line = 1;
        for (Map<String, Object> gi : items) {
            BigDecimal acc = dec(gi.get("accepted_qty"), BigDecimal.ZERO);
            if (acc.compareTo(BigDecimal.ZERO) > 0) {
                stockLedgerService.recordTransaction(
                        "grn", id, Objects.toString(grn.get("grn_number"), ""),
                        "Goods Receipt Note", LocalDate.now(), ((Number) gi.get("item_id")).longValue(),
                        "add", acc, "new", null, "Approved GRN " + grn.get("grn_number"),
                        uid, line++, items.size()
                );
            }
            if (gi.get("purchase_order_item_id") instanceof Number poiId) {
                jdbc.update("UPDATE purchase_order_items SET received_quantity = received_quantity + ?, updated_at=NOW() WHERE id=?", acc, poiId.longValue());
            }
        }
        jdbc.update("UPDATE grn SET status='Approved', approved_at=NOW(), approved_by=?, updated_at=NOW() WHERE id=?", uid, id);
        return getGrn(id);
    }

    @PostMapping("/grn/{id}/reject")
    public Map<String, Object> rejectGrn(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        permissionService.requireAny("Grn-action", "Grn-edit");
        AdminUserDetails user = permissionService.currentUser();
        jdbc.update("UPDATE grn SET status='Rejected', reject_remark=?, rejected_at=NOW(), rejected_by=?, updated_at=NOW() WHERE id=?",
                body != null ? str(body.get("reject_remark")) : "", user != null ? user.getId() : null, id);
        return getGrn(id);
    }

    @PostMapping("/grn/{id}/close")
    public Map<String, Object> closeGrn(@PathVariable Long id) {
        permissionService.requireAny("Grn-action", "Grn-edit");
        jdbc.update("UPDATE grn SET status='Accepted', closed_at=NOW(), updated_at=NOW() WHERE id=?", id);
        return getGrn(id);
    }

    @GetMapping("/inward-items")
    public Map<String, Object> listInwardItems() {
        permissionService.require("InwardItem-index");
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT gi.*, g.grn_number, g.grn_date, g.status AS grn_status, vm.vendor_name, im.item_name " +
                        "FROM grn_items gi JOIN grn g ON g.id = gi.grn_id " +
                        "LEFT JOIN vendor_masters vm ON vm.id = g.vendor_id " +
                        "LEFT JOIN item_masters im ON im.id = gi.item_id ORDER BY gi.id DESC"
        );
        return Map.of("data", rows);
    }

    @GetMapping("/inward-items/export")
    public ResponseEntity<byte[]> exportInwardItems() {
        permissionService.require("InwardItem-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) listInwardItems().get("data");
        return exportService.toExcelFromMaps("inward-items.xlsx", "Inward Items",
                List.of("GRN No", "Date", "Vendor", "Item", "Received Qty", "Accepted Qty", "Rejected Qty", "Rate", "Taxable"),
                List.of("grn_number", "grn_date", "vendor_name", "item_name", "received_qty", "accepted_qty", "rejected_qty", "rate", "taxable_value"), data);
    }

    // ===================== PAYMENT REGISTER =====================

    @GetMapping("/payments")
    public Map<String, Object> listPayments(@RequestParam(required = false) String search) {
        permissionService.require("PaymentRegister-index");
        String sql = "SELECT vp.*, vm.vendor_name, pi.system_invoice_no, pi.invoice_number, pi.total_amount AS invoice_total " +
                "FROM vendor_payments vp " +
                "LEFT JOIN vendor_masters vm ON vm.id = vp.vendor_id " +
                "LEFT JOIN purchase_invoices pi ON pi.id = vp.purchase_invoice_id WHERE 1=1" +
                (search != null && !search.isBlank() ? " AND (vm.vendor_name LIKE ? OR pi.invoice_number LIKE ? OR vp.remarks LIKE ?)" : "") +
                " ORDER BY vp.id DESC";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%", "%" + search.trim() + "%", "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        return Map.of("data", data);
    }

    @GetMapping("/payments/vendors/{vendorId}/open-invoices")
    public Map<String, Object> vendorOpenInvoices(@PathVariable Long vendorId) {
        List<Map<String, Object>> list = jdbc.queryForList(
                "SELECT pi.id, pi.system_invoice_no, pi.invoice_number, pi.invoice_date, pi.total_amount, " +
                        "COALESCE((SELECT SUM(vp.amount) FROM vendor_payments vp WHERE vp.purchase_invoice_id = pi.id), 0) AS paid_amount " +
                        "FROM purchase_invoices pi WHERE pi.vendor_id = ? AND pi.status <> 'Cancelled' ORDER BY pi.id DESC",
                vendorId
        );
        return Map.of("data", list);
    }

    @PostMapping("/payments/on-account")
    public Map<String, Object> storePayment(@RequestBody Map<String, Object> body) {
        permissionService.require("PaymentRegister-create");
        Long vendorId = Long.parseLong(String.valueOf(body.get("vendor_id")));
        Long invoiceId = numOrNull(body.get("purchase_invoice_id")) instanceof Number n ? n.longValue() : null;
        BigDecimal amount = dec(body.get("amount"), BigDecimal.ZERO);
        if (amount.compareTo(BigDecimal.ZERO) <= 0) throw ApiException.unprocessable("amount", "Amount must be greater than zero.");
        String payDate = str(body.getOrDefault("payment_date", LocalDate.now().toString()));
        AdminUserDetails user = permissionService.currentUser();

        jdbc.update("INSERT INTO vendor_payments (vendor_id, purchase_invoice_id, amount, payment_date, remarks, paid_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())",
                vendorId, invoiceId, amount, payDate, str(body.get("remarks")), user != null ? user.getId() : null);
        return Map.of("message", "Payment recorded successfully.");
    }

    @DeleteMapping("/payments/{id}")
    public Map<String, Object> deletePayment(@PathVariable Long id) {
        permissionService.require("PaymentRegister-delete");
        jdbc.update("DELETE FROM vendor_payments WHERE id=?", id);
        return Map.of("message", "Payment deleted.");
    }

    @GetMapping("/payments/export")
    public ResponseEntity<byte[]> exportPayments() {
        permissionService.require("PaymentRegister-index");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) listPayments(null).get("data");
        return exportService.toExcelFromMaps("vendor-payments.xlsx", "Vendor Payments",
                List.of("ID", "Vendor", "Invoice No", "Payment Date", "Amount", "Remarks"),
                List.of("id", "vendor_name", "invoice_number", "payment_date", "amount", "remarks"), data);
    }

    private String reqStr(Map<String, Object> body, String key, String msg) {
        String v = str(body.get(key));
        if (v.isEmpty()) throw ApiException.unprocessable(key, msg);
        return v;
    }
    private String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }
    private String strOr(Object a, Object b) { String sa = str(a); return sa.isEmpty() ? str(b) : sa; }
    private Object nullBlank(Object o) { String s = str(o); return s.isEmpty() ? null : s; }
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
