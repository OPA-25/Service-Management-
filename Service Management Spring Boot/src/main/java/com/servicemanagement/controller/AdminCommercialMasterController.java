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
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminCommercialMasterController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final AuditLogService auditLogService;
    private final ExportService exportService;
    private final NumberSeriesService numberSeriesService;

    public AdminCommercialMasterController(JdbcTemplate jdbc, PermissionService permissionService, AuditLogService auditLogService, ExportService exportService, NumberSeriesService numberSeriesService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.auditLogService = auditLogService;
        this.exportService = exportService;
        this.numberSeriesService = numberSeriesService;
    }

    // ===================== MAKE MASTER =====================

    @GetMapping("/make-masters")
    public Map<String, Object> listMakes(@RequestParam(required = false) String search) {
        permissionService.require("MakeMaster-index");
        String sql = "SELECT * FROM make_masters WHERE 1=1" + (search != null && !search.isBlank() ? " AND make_name LIKE ?" : "") + " ORDER BY make_name ASC";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        return Map.of("data", data);
    }

    @PostMapping("/make-masters")
    public Map<String, Object> createMake(@RequestBody Map<String, Object> body) {
        permissionService.require("MakeMaster-create");
        String name = reqStr(body, "make_name", "Make name is required.");
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO make_masters (make_name, remark, status, created_at, updated_at) VALUES (?, ?, 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, name);
            ps.setString(2, str(body.get("remark")));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        auditLogService.log("App\\Models\\MakeMaster", id, "created", "Created make " + name, null, body);
        return jdbc.queryForMap("SELECT * FROM make_masters WHERE id = ?", id);
    }

    @PutMapping("/make-masters/{id}")
    public Map<String, Object> updateMake(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("MakeMaster-edit");
        String name = reqStr(body, "make_name", "Make name is required.");
        jdbc.update("UPDATE make_masters SET make_name=?, remark=?, updated_at=NOW() WHERE id=?", name, str(body.get("remark")), id);
        return jdbc.queryForMap("SELECT * FROM make_masters WHERE id = ?", id);
    }

    @PostMapping("/make-masters/{id}/activate")
    public Map<String, Object> activateMake(@PathVariable Long id) {
        permissionService.requireAny("MakeMaster-activate", "MakeMaster-action");
        jdbc.update("UPDATE make_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Make activated.");
    }

    @PostMapping("/make-masters/{id}/inactivate")
    public Map<String, Object> inactivateMake(@PathVariable Long id) {
        permissionService.requireAny("MakeMaster-inactivate", "MakeMaster-action");
        jdbc.update("UPDATE make_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Make inactivated.");
    }

    @DeleteMapping("/make-masters/{id}")
    public Map<String, Object> deleteMake(@PathVariable Long id) {
        permissionService.require("MakeMaster-delete");
        jdbc.update("DELETE FROM make_masters WHERE id=?", id);
        return Map.of("message", "Make deleted.");
    }

    // ===================== MODEL MASTER =====================

    @GetMapping("/model-masters")
    public Map<String, Object> listModels(@RequestParam(required = false) String search) {
        permissionService.require("ModelMaster-index");
        String sql = "SELECT mm.*, mk.make_name FROM model_masters mm LEFT JOIN make_masters mk ON mk.id = mm.make_id WHERE 1=1"
                + (search != null && !search.isBlank() ? " AND (mm.model_name LIKE ? OR mk.make_name LIKE ?)" : "")
                + " ORDER BY mm.model_name ASC";
        List<Map<String, Object>> data = (search != null && !search.isBlank())
                ? jdbc.queryForList(sql, "%" + search.trim() + "%", "%" + search.trim() + "%")
                : jdbc.queryForList(sql);
        return Map.of("data", data);
    }

    @PostMapping("/model-masters")
    public Map<String, Object> createModel(@RequestBody Map<String, Object> body) {
        permissionService.require("ModelMaster-create");
        Long makeId = reqLong(body, "make_id", "Make is required.");
        String modelName = reqStr(body, "model_name", "Model name is required.");
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO model_masters (make_id, model_name, configuration, engine, gearbox, rear_axle, tyre_size, engine_oil_capacity, gvw_gcw, remark, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, makeId);
            ps.setString(2, modelName);
            ps.setString(3, str(body.get("configuration")));
            ps.setString(4, str(body.get("engine")));
            ps.setString(5, str(body.get("gearbox")));
            ps.setString(6, str(body.get("rear_axle")));
            ps.setString(7, str(body.get("tyre_size")));
            ps.setString(8, str(body.get("engine_oil_capacity")));
            ps.setString(9, str(body.get("gvw_gcw")));
            ps.setString(10, str(body.get("remark")));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        return jdbc.queryForMap("SELECT mm.*, mk.make_name FROM model_masters mm LEFT JOIN make_masters mk ON mk.id = mm.make_id WHERE mm.id = ?", id);
    }

    @PutMapping("/model-masters/{id}")
    public Map<String, Object> updateModel(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("ModelMaster-edit");
        Long makeId = reqLong(body, "make_id", "Make is required.");
        String modelName = reqStr(body, "model_name", "Model name is required.");
        jdbc.update(
                "UPDATE model_masters SET make_id=?, model_name=?, configuration=?, engine=?, gearbox=?, rear_axle=?, tyre_size=?, engine_oil_capacity=?, gvw_gcw=?, remark=?, updated_at=NOW() WHERE id=?",
                makeId, modelName, str(body.get("configuration")), str(body.get("engine")), str(body.get("gearbox")),
                str(body.get("rear_axle")), str(body.get("tyre_size")), str(body.get("engine_oil_capacity")),
                str(body.get("gvw_gcw")), str(body.get("remark")), id
        );
        return jdbc.queryForMap("SELECT mm.*, mk.make_name FROM model_masters mm LEFT JOIN make_masters mk ON mk.id = mm.make_id WHERE mm.id = ?", id);
    }

    @PostMapping("/model-masters/{id}/activate")
    public Map<String, Object> activateModel(@PathVariable Long id) {
        permissionService.requireAny("ModelMaster-activate", "ModelMaster-action");
        jdbc.update("UPDATE model_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Model activated.");
    }

    @PostMapping("/model-masters/{id}/inactivate")
    public Map<String, Object> inactivateModel(@PathVariable Long id) {
        permissionService.requireAny("ModelMaster-inactivate", "ModelMaster-action");
        jdbc.update("UPDATE model_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Model inactivated.");
    }

    @DeleteMapping("/model-masters/{id}")
    public Map<String, Object> deleteModel(@PathVariable Long id) {
        permissionService.require("ModelMaster-delete");
        jdbc.update("DELETE FROM model_masters WHERE id=?", id);
        return Map.of("message", "Model deleted.");
    }

    // ===================== VENDOR MASTER =====================

    @GetMapping("/vendor-masters")
    public Map<String, Object> listVendors(@RequestParam(required = false) String search) {
        permissionService.require("VendorMaster-index");
        String sql = "SELECT * FROM vendor_masters WHERE 1=1"
                + (search != null && !search.isBlank() ? " AND (vendor_name LIKE ? OR vendor_id LIKE ? OR gstin LIKE ? OR city LIKE ?)" : "")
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

    @GetMapping("/vendor-masters/{id}")
    public Map<String, Object> getVendor(@PathVariable Long id) {
        permissionService.requireAny("VendorMaster-index", "VendorMaster-edit");
        return jdbc.queryForList("SELECT * FROM vendor_masters WHERE id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Vendor not found."));
    }

    @PostMapping("/vendor-masters")
    public Map<String, Object> createVendor(@RequestBody Map<String, Object> body) {
        permissionService.require("VendorMaster-create");
        String vendorName = reqStr(body, "vendor_name", "Vendor name is required.");
        String vendorId = str(body.get("vendor_id"));
        if (vendorId.isEmpty()) {
            vendorId = numberSeriesService.nextSimpleCode("vendor_masters", "vendor_id", "VND-", 4);
        }
        String finalVendorId = vendorId;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO vendor_masters (vendor_id, vendor_name, supplies, city, state, gstin, mobile_no, credit_days, lead_time_days, remark, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, finalVendorId);
            ps.setString(2, vendorName);
            ps.setString(3, str(body.get("supplies")));
            ps.setString(4, str(body.get("city")));
            ps.setString(5, str(body.get("state")));
            ps.setString(6, str(body.get("gstin")));
            ps.setString(7, str(body.get("mobile_no")));
            ps.setObject(8, numOrNull(body.get("credit_days")));
            ps.setObject(9, numOrNull(body.get("lead_time_days")));
            ps.setString(10, str(body.get("remark")));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        auditLogService.log("App\\Models\\VendorMaster", id, "created", "Created vendor " + vendorName, null, body);
        return getVendor(id);
    }

    @PutMapping("/vendor-masters/{id}")
    public Map<String, Object> updateVendor(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("VendorMaster-edit");
        getVendor(id);
        String vendorName = reqStr(body, "vendor_name", "Vendor name is required.");
        jdbc.update(
                "UPDATE vendor_masters SET vendor_name=?, supplies=?, city=?, state=?, gstin=?, mobile_no=?, credit_days=?, lead_time_days=?, remark=?, updated_at=NOW() WHERE id=?",
                vendorName, str(body.get("supplies")), str(body.get("city")), str(body.get("state")),
                str(body.get("gstin")), str(body.get("mobile_no")), numOrNull(body.get("credit_days")),
                numOrNull(body.get("lead_time_days")), str(body.get("remark")), id
        );
        return getVendor(id);
    }

    @PostMapping("/vendor-masters/{id}/activate")
    public Map<String, Object> activateVendor(@PathVariable Long id) {
        permissionService.requireAny("VendorMaster-activate", "VendorMaster-action");
        jdbc.update("UPDATE vendor_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Vendor activated.");
    }

    @PostMapping("/vendor-masters/{id}/inactivate")
    public Map<String, Object> inactivateVendor(@PathVariable Long id) {
        permissionService.requireAny("VendorMaster-inactivate", "VendorMaster-action");
        jdbc.update("UPDATE vendor_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Vendor inactivated.");
    }

    @DeleteMapping("/vendor-masters/{id}")
    public Map<String, Object> deleteVendor(@PathVariable Long id) {
        permissionService.require("VendorMaster-delete");
        jdbc.update("DELETE FROM vendor_masters WHERE id=?", id);
        return Map.of("message", "Vendor deleted.");
    }

    // ===================== ITEM MASTER & LOOKUPS =====================

    @GetMapping("/item-masters/lookups")
    public Map<String, Object> itemLookups() {
        permissionService.requireAny("ItemMaster-index", "ItemMaster-create", "ItemMaster-edit");
        return Map.of(
                "itemTypes", jdbc.queryForList("SELECT id, item_type_name AS name FROM item_type_masters ORDER BY item_type_name"),
                "categories", jdbc.queryForList("SELECT id, category_name AS name FROM category_masters ORDER BY category_name"),
                "brands", jdbc.queryForList("SELECT id, brand_name AS name FROM brand_masters ORDER BY brand_name"),
                "uoms", jdbc.queryForList("SELECT id, uom_name AS name FROM uom_masters ORDER BY uom_name"),
                "hsnCodes", jdbc.queryForList("SELECT id, hsn_code, gst_percentage FROM hsn_masters ORDER BY hsn_code"),
                "models", jdbc.queryForList("SELECT id, model_name FROM model_masters WHERE status='active' ORDER BY model_name")
        );
    }

    @PostMapping("/item-masters/lookups")
    public Map<String, Object> storeItemLookup(@RequestBody Map<String, Object> body) {
        permissionService.requireAny("ItemMaster-create", "ItemMaster-edit");
        String type = reqStr(body, "type", "Lookup type is required.");
        String value = reqStr(body, "value", "Value is required.");
        switch (type) {
            case "item_type" -> jdbc.update("INSERT IGNORE INTO item_type_masters (item_type_name, status, created_at, updated_at) VALUES (?, 'active', NOW(), NOW())", value);
            case "category" -> jdbc.update("INSERT IGNORE INTO category_masters (category_name, status, created_at, updated_at) VALUES (?, 'active', NOW(), NOW())", value);
            case "brand" -> jdbc.update("INSERT IGNORE INTO brand_masters (brand_name, status, created_at, updated_at) VALUES (?, 'active', NOW(), NOW())", value);
            case "uom" -> jdbc.update("INSERT IGNORE INTO uom_masters (uom_name, status, created_at, updated_at) VALUES (?, 'active', NOW(), NOW())", value);
            case "hsn" -> {
                BigDecimal gst = dec(body.get("gst_percentage"), BigDecimal.ZERO);
                jdbc.update("INSERT IGNORE INTO hsn_masters (hsn_code, gst_percentage, created_at, updated_at) VALUES (?, ?, NOW(), NOW())", value, gst);
            }
            default -> throw ApiException.badRequest("Invalid lookup type: " + type);
        }
        return itemLookups();
    }

    @GetMapping("/item-masters")
    public Map<String, Object> listItems(@RequestParam(required = false) String search,
                                         @RequestParam(required = false) String status) {
        permissionService.require("ItemMaster-index");
        StringBuilder sql = new StringBuilder("SELECT * FROM item_masters WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (item_name LIKE ? OR oem_part_no LIKE ? OR brand LIKE ? OR category LIKE ? OR item_id LIKE ?)");
            String l = "%" + search.trim() + "%";
            params.addAll(List.of(l, l, l, l, l));
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND status = ?");
            params.add(status);
        }
        sql.append(" ORDER BY id DESC");
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/item-masters/export")
    public ResponseEntity<byte[]> exportItems() {
        permissionService.require("ItemMaster-index");
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT item_id, item_name, item_type, category, brand, oem_part_no, uom, hsn_code, gst_percentage, std_purchase_rate, margin_pct, sale_price, reorder_level, max_stock, status FROM item_masters ORDER BY id DESC"
        );
        return exportService.toExcelFromMaps("item-masters.xlsx", "Item Master",
                List.of("Item Code", "Item Name", "Type", "Category", "Brand", "OEM Part No", "UOM", "HSN", "GST %", "Purchase Rate", "Margin %", "Sale Price", "Reorder Level", "Max Stock", "Status"),
                List.of("item_id", "item_name", "item_type", "category", "brand", "oem_part_no", "uom", "hsn_code", "gst_percentage", "std_purchase_rate", "margin_pct", "sale_price", "reorder_level", "max_stock", "status"),
                rows);
    }

    @GetMapping("/item-masters/{id}")
    public Map<String, Object> getItem(@PathVariable Long id) {
        permissionService.requireAny("ItemMaster-index", "ItemMaster-edit");
        return jdbc.queryForList("SELECT * FROM item_masters WHERE id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Item not found."));
    }

    @PostMapping("/item-masters")
    public Map<String, Object> createItem(@RequestBody Map<String, Object> body) {
        permissionService.require("ItemMaster-create");
        String itemName = reqStr(body, "item_name", "Item name is required.");
        String itemCode = str(body.get("item_id"));
        if (itemCode.isEmpty()) {
            itemCode = numberSeriesService.nextSimpleCode("item_masters", "item_id", "ITM-", 5);
        }
        BigDecimal rate = dec(body.get("std_purchase_rate"), BigDecimal.ZERO);
        BigDecimal margin = dec(body.get("margin_pct"), new BigDecimal("20.00"));
        BigDecimal salePrice = body.get("sale_price") != null && !str(body.get("sale_price")).isEmpty()
                ? dec(body.get("sale_price"), BigDecimal.ZERO)
                : rate.multiply(BigDecimal.ONE.add(margin.divide(new BigDecimal("100"), 6, RoundingMode.HALF_UP))).setScale(2, RoundingMode.HALF_UP);

        String finalCode = itemCode;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO item_masters (item_id, item_name, item_type, category, oem_part_no, cross_ref_alternate, brand, applicable_models, uom, hsn_code, gst_percentage, std_purchase_rate, margin_pct, sale_price, replacement, bin, reorder_level, max_stock, remark, status, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, finalCode);
            ps.setString(2, itemName);
            ps.setString(3, str(body.getOrDefault("item_type", "Spare Part")));
            ps.setString(4, str(body.getOrDefault("category", "General")));
            ps.setString(5, str(body.get("oem_part_no")));
            ps.setString(6, str(body.get("cross_ref_alternate")));
            ps.setString(7, str(body.getOrDefault("brand", "Generic")));
            ps.setString(8, str(body.get("applicable_models")));
            ps.setString(9, str(body.getOrDefault("uom", "Nos")));
            ps.setString(10, str(body.get("hsn_code")));
            ps.setBigDecimal(11, dec(body.get("gst_percentage"), BigDecimal.ZERO));
            ps.setBigDecimal(12, rate);
            ps.setBigDecimal(13, margin);
            ps.setBigDecimal(14, salePrice);
            ps.setString(15, str(body.getOrDefault("replacement", "No")));
            ps.setString(16, str(body.get("bin")));
            ps.setBigDecimal(17, dec(body.get("reorder_level"), BigDecimal.ZERO));
            ps.setBigDecimal(18, dec(body.get("max_stock"), BigDecimal.ZERO));
            ps.setString(19, str(body.get("remark")));
            return ps;
        }, kh);
        Long id = kh.getKey().longValue();
        auditLogService.log("App\\Models\\ItemMaster", id, "created", "Created item " + itemName, null, body);
        return getItem(id);
    }

    @PutMapping("/item-masters/{id}")
    public Map<String, Object> updateItem(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("ItemMaster-edit");
        getItem(id);
        String itemName = reqStr(body, "item_name", "Item name is required.");
        BigDecimal rate = dec(body.get("std_purchase_rate"), BigDecimal.ZERO);
        BigDecimal margin = dec(body.get("margin_pct"), new BigDecimal("20.00"));
        BigDecimal salePrice = body.get("sale_price") != null && !str(body.get("sale_price")).isEmpty()
                ? dec(body.get("sale_price"), BigDecimal.ZERO)
                : rate.multiply(BigDecimal.ONE.add(margin.divide(new BigDecimal("100"), 6, RoundingMode.HALF_UP))).setScale(2, RoundingMode.HALF_UP);

        jdbc.update(
                "UPDATE item_masters SET item_name=?, item_type=?, category=?, oem_part_no=?, cross_ref_alternate=?, brand=?, applicable_models=?, uom=?, hsn_code=?, gst_percentage=?, std_purchase_rate=?, margin_pct=?, sale_price=?, replacement=?, bin=?, reorder_level=?, max_stock=?, remark=?, updated_at=NOW() WHERE id=?",
                itemName, str(body.get("item_type")), str(body.get("category")), str(body.get("oem_part_no")),
                str(body.get("cross_ref_alternate")), str(body.get("brand")), str(body.get("applicable_models")),
                str(body.get("uom")), str(body.get("hsn_code")), dec(body.get("gst_percentage"), BigDecimal.ZERO),
                rate, margin, salePrice, str(body.getOrDefault("replacement", "No")), str(body.get("bin")),
                dec(body.get("reorder_level"), BigDecimal.ZERO), dec(body.get("max_stock"), BigDecimal.ZERO),
                str(body.get("remark")), id
        );
        return getItem(id);
    }

    @PostMapping("/item-masters/{id}/activate")
    public Map<String, Object> activateItem(@PathVariable Long id) {
        permissionService.requireAny("ItemMaster-activate", "ItemMaster-action");
        jdbc.update("UPDATE item_masters SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Item activated.");
    }

    @PostMapping("/item-masters/{id}/inactivate")
    public Map<String, Object> inactivateItem(@PathVariable Long id) {
        permissionService.requireAny("ItemMaster-inactivate", "ItemMaster-action");
        jdbc.update("UPDATE item_masters SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Item inactivated.");
    }

    @DeleteMapping("/item-masters/{id}")
    public Map<String, Object> deleteItem(@PathVariable Long id) {
        permissionService.require("ItemMaster-delete");
        jdbc.update("DELETE FROM item_masters WHERE id=?", id);
        return Map.of("message", "Item deleted.");
    }

    // ===================== MACHINE CATEGORIES, STORE LOCATIONS, TOOLS =====================

    @GetMapping("/categories")
    public Map<String, Object> listCategories() {
        permissionService.require("Category-index");
        return Map.of("data", jdbc.queryForList("SELECT id, category_name, category_name AS name, remark, status, created_at, updated_at FROM categories ORDER BY category_name ASC"));
    }

    @PostMapping("/categories")
    public Map<String, Object> createCategory(@RequestBody Map<String, Object> body) {
        permissionService.require("Category-create");
        String name = str(body.get("category_name")).isEmpty() ? reqStr(body, "name", "Category name is required.") : str(body.get("category_name"));
        jdbc.update("INSERT INTO categories (category_name, remark, status, created_at, updated_at) VALUES (?, ?, 'active', NOW(), NOW())", name, str(body.get("remark")));
        return Map.of("message", "Category created.");
    }

    @PutMapping("/categories/{id}")
    public Map<String, Object> updateCategory(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("Category-edit");
        String name = str(body.get("category_name")).isEmpty() ? reqStr(body, "name", "Category name is required.") : str(body.get("category_name"));
        jdbc.update("UPDATE categories SET category_name=?, remark=?, updated_at=NOW() WHERE id=?", name, str(body.get("remark")), id);
        return Map.of("message", "Category updated.");
    }

    @PostMapping("/categories/{id}/activate")
    public Map<String, Object> activateCategory(@PathVariable Long id) {
        permissionService.requireAny("Category-activate", "Category-action");
        jdbc.update("UPDATE categories SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Category activated.");
    }

    @PostMapping("/categories/{id}/inactivate")
    public Map<String, Object> inactivateCategory(@PathVariable Long id) {
        permissionService.requireAny("Category-inactivate", "Category-action");
        jdbc.update("UPDATE categories SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Category inactivated.");
    }

    @DeleteMapping("/categories/{id}")
    public Map<String, Object> deleteCategory(@PathVariable Long id) {
        permissionService.require("Category-delete");
        jdbc.update("DELETE FROM categories WHERE id=?", id);
        return Map.of("message", "Category deleted.");
    }

    @GetMapping("/store-locations")
    public Map<String, Object> listStoreLocations() {
        permissionService.require("StoreLocation-index");
        return Map.of("data", jdbc.queryForList("SELECT id, store_location_name, store_location_name AS name, remark, status, created_at, updated_at FROM store_locations ORDER BY store_location_name ASC"));
    }

    @PostMapping("/store-locations")
    public Map<String, Object> createStoreLocation(@RequestBody Map<String, Object> body) {
        permissionService.require("StoreLocation-create");
        String name = str(body.get("store_location_name")).isEmpty() ? reqStr(body, "name", "Location name is required.") : str(body.get("store_location_name"));
        jdbc.update("INSERT INTO store_locations (store_location_name, remark, status, created_at, updated_at) VALUES (?, ?, 'active', NOW(), NOW())",
                name, str(body.get("remark")));
        return Map.of("message", "Store location created.");
    }

    @PutMapping("/store-locations/{id}")
    public Map<String, Object> updateStoreLocation(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("StoreLocation-edit");
        String name = str(body.get("store_location_name")).isEmpty() ? reqStr(body, "name", "Location name is required.") : str(body.get("store_location_name"));
        jdbc.update("UPDATE store_locations SET store_location_name=?, remark=?, updated_at=NOW() WHERE id=?",
                name, str(body.get("remark")), id);
        return Map.of("message", "Store location updated.");
    }

    @PostMapping("/store-locations/{id}/activate")
    public Map<String, Object> activateLocation(@PathVariable Long id) {
        permissionService.requireAny("StoreLocation-activate", "StoreLocation-action");
        jdbc.update("UPDATE store_locations SET status='active', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Store location activated.");
    }

    @PostMapping("/store-locations/{id}/inactivate")
    public Map<String, Object> inactivateLocation(@PathVariable Long id) {
        permissionService.requireAny("StoreLocation-inactivate", "StoreLocation-action");
        jdbc.update("UPDATE store_locations SET status='inactive', updated_at=NOW() WHERE id=?", id);
        return Map.of("message", "Store location inactivated.");
    }

    @DeleteMapping("/store-locations/{id}")
    public Map<String, Object> deleteStoreLocation(@PathVariable Long id) {
        permissionService.require("StoreLocation-delete");
        jdbc.update("DELETE FROM store_locations WHERE id=?", id);
        return Map.of("message", "Store location deleted.");
    }

    @GetMapping("/tools")
    public Map<String, Object> listTools() {
        return Map.of("data", jdbc.queryForList("SELECT * FROM tools ORDER BY id DESC"));
    }

    @PostMapping("/tools")
    public Map<String, Object> createTool(@RequestBody Map<String, Object> body) {
        jdbc.update("INSERT INTO tools (tool_name, tool_code, category, quantity, location, remark, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())",
                reqStr(body, "tool_name", "Tool name is required."), str(body.get("tool_code")), str(body.get("category")),
                numOrNull(body.get("quantity")), str(body.get("location")), str(body.get("remark")));
        return Map.of("message", "Tool created.");
    }

    private String reqStr(Map<String, Object> body, String key, String msg) {
        String v = str(body.get(key));
        if (v.isEmpty()) throw ApiException.unprocessable(key, msg);
        return v;
    }

    private Long reqLong(Map<String, Object> body, String key, String msg) {
        Object o = body.get(key);
        if (o == null || str(o).isEmpty()) throw ApiException.unprocessable(key, msg);
        try { return Long.parseLong(str(o)); } catch (Exception e) { throw ApiException.unprocessable(key, msg); }
    }

    private String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }

    private Object numOrNull(Object o) {
        if (o == null || str(o).isEmpty()) return null;
        try { return Long.parseLong(str(o)); } catch (Exception e) { return null; }
    }

    private BigDecimal dec(Object o, BigDecimal def) {
        if (o == null || str(o).isEmpty()) return def;
        try { return new BigDecimal(str(o)); } catch (Exception e) { return def; }
    }
}
