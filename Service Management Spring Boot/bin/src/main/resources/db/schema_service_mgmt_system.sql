-- Auto-generated idempotent MySQL schema for service_mgmt_system
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP PROCEDURE IF EXISTS add_col_if_missing;
DELIMITER $$
CREATE PROCEDURE add_col_if_missing(IN tbl VARCHAR(64), IN col VARCHAR(64), IN col_def TEXT)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = tbl AND COLUMN_NAME = col
  ) THEN
    SET @sql = CONCAT('ALTER TABLE `', tbl, '` ADD COLUMN `', col, '` ', col_def);
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

CREATE TABLE IF NOT EXISTS `admin_vehicles` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `fleet_owner` VARCHAR(191) NULL DEFAULT NULL,
  `make` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_model` VARCHAR(191) NOT NULL,
  `branch` VARCHAR(191) NULL DEFAULT NULL,
  `vin_no` VARCHAR(191) NOT NULL,
  `reg_no` VARCHAR(191) NULL DEFAULT NULL,
  `registration_date` DATE NULL DEFAULT NULL,
  `engine_no` VARCHAR(191) NULL DEFAULT NULL,
  `fuel_type` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_application` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_code` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_type` VARCHAR(191) NULL DEFAULT NULL,
  `communication_type` VARCHAR(191) NOT NULL DEFAULT 'Connected',
  `vehicle_lob` VARCHAR(191) NULL DEFAULT NULL,
  `owner_name` VARCHAR(191) NULL DEFAULT NULL,
  `tonnage` VARCHAR(191) NULL DEFAULT NULL,
  `maker_year_month` VARCHAR(191) NULL DEFAULT NULL,
  `registration_address` VARCHAR(191) NULL DEFAULT NULL,
  `state` VARCHAR(191) NULL DEFAULT NULL,
  `district` VARCHAR(191) NULL DEFAULT NULL,
  `city` VARCHAR(191) NULL DEFAULT NULL,
  `specifications` VARCHAR(191) NULL DEFAULT NULL,
  `laden_weight` VARCHAR(191) NULL DEFAULT NULL,
  `unladen_weight` VARCHAR(191) NULL DEFAULT NULL,
  `owned_outside` VARCHAR(191) NULL DEFAULT NULL,
  `fitness_number` VARCHAR(191) NULL DEFAULT NULL,
  `fitness_valid_upto` DATE NULL DEFAULT NULL,
  `puc_valid_upto` DATE NULL DEFAULT NULL,
  `fitness_date` DATE NULL DEFAULT NULL,
  `insurance_company` VARCHAR(191) NULL DEFAULT NULL,
  `insurance_policy_number` VARCHAR(191) NULL DEFAULT NULL,
  `insurance_valid_upto` DATE NULL DEFAULT NULL,
  `amc_number` VARCHAR(191) NULL DEFAULT NULL,
  `amc_expiry_date` DATE NULL DEFAULT NULL,
  `amc_expiry_km` VARCHAR(191) NULL DEFAULT NULL,
  `amc_type` VARCHAR(191) NULL DEFAULT NULL,
  `dealer_name` VARCHAR(191) NULL DEFAULT NULL,
  `invoice_date` DATE NULL DEFAULT NULL,
  `invoice_number` VARCHAR(191) NULL DEFAULT NULL,
  `permit` VARCHAR(191) NULL DEFAULT NULL,
  `permit_number` VARCHAR(191) NULL DEFAULT NULL,
  `permit_valid_upto` DATE NULL DEFAULT NULL,
  `document_path` VARCHAR(191) NULL DEFAULT NULL,
  `admin_status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `odometer_reading` DECIMAL(12,2) NULL DEFAULT 204650.00,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_vehicles_vin_no_0` (`vin_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('admin_vehicles', 'fleet_owner', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'make', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'vehicle_model', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('admin_vehicles', 'branch', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'vin_no', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('admin_vehicles', 'reg_no', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'registration_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'engine_no', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'fuel_type', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'vehicle_application', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'vehicle_code', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'vehicle_type', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'communication_type', 'VARCHAR(191) NOT NULL DEFAULT ''Connected''');
CALL add_col_if_missing('admin_vehicles', 'vehicle_lob', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'owner_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'tonnage', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'maker_year_month', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'registration_address', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'state', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'district', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'city', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'specifications', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'laden_weight', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'unladen_weight', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'owned_outside', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'fitness_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'fitness_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'puc_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'fitness_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'insurance_company', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'insurance_policy_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'insurance_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'amc_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'amc_expiry_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'amc_expiry_km', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'amc_type', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'dealer_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'invoice_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'invoice_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'permit', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'permit_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'permit_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'document_path', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'admin_status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('admin_vehicles', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('admin_vehicles', 'odometer_reading', 'DECIMAL(12,2) NULL DEFAULT 204650.00');

CREATE TABLE IF NOT EXISTS `api_access_tokens` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `user_type` VARCHAR(191) NOT NULL DEFAULT '\App\Models\User::class',
  `token` VARCHAR(64) NOT NULL,
  `last_used_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_api_access_tokens_token_0` (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('api_access_tokens', 'user_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('api_access_tokens', 'user_type', 'VARCHAR(191) NOT NULL DEFAULT ''\App\Models\User::class''');
CALL add_col_if_missing('api_access_tokens', 'token', 'VARCHAR(64) NOT NULL');
CALL add_col_if_missing('api_access_tokens', 'last_used_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('api_access_tokens', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('api_access_tokens', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `auditable_type` VARCHAR(150) NOT NULL,
  `auditable_id` BIGINT UNSIGNED NOT NULL,
  `event` VARCHAR(30) NOT NULL,
  `user_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `user_name` VARCHAR(150) NULL DEFAULT NULL,
  `user_role` VARCHAR(100) NULL DEFAULT NULL,
  `summary` TEXT NULL DEFAULT NULL,
  `old_values` LONGTEXT NULL DEFAULT NULL,
  `new_values` LONGTEXT NULL DEFAULT NULL,
  `ip_address` VARCHAR(45) NULL DEFAULT NULL,
  `user_agent` TEXT NULL DEFAULT NULL,
  `url` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('audit_logs', 'auditable_type', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('audit_logs', 'auditable_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('audit_logs', 'event', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('audit_logs', 'user_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'user_name', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'user_role', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'summary', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'old_values', 'LONGTEXT NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'new_values', 'LONGTEXT NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'ip_address', 'VARCHAR(45) NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'user_agent', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'url', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('audit_logs', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `branch_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `branch_id` VARCHAR(21) NULL DEFAULT NULL,
  `branch_name` VARCHAR(150) NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `remark` VARCHAR(500) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `fleet_owner_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `head_office_name` VARCHAR(150) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_branch_masters_branch_id_0` (`branch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('branch_masters', 'branch_id', 'VARCHAR(21) NULL DEFAULT NULL');
CALL add_col_if_missing('branch_masters', 'branch_name', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('branch_masters', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('branch_masters', 'remark', 'VARCHAR(500) NULL DEFAULT NULL');
CALL add_col_if_missing('branch_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('branch_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('branch_masters', 'fleet_owner_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('branch_masters', 'head_office_name', 'VARCHAR(150) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `brand_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `brand_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_brand_masters_brand_name_0` (`brand_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('brand_masters', 'brand_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('brand_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('brand_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('brand_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('brand_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `cache` (
  `key` VARCHAR(191) NOT NULL,
  `value` MEDIUMTEXT NOT NULL,
  `expiration` INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('cache', 'key', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('cache', 'value', 'MEDIUMTEXT NOT NULL');
CALL add_col_if_missing('cache', 'expiration', 'INT NOT NULL');

CREATE TABLE IF NOT EXISTS `cache_locks` (
  `key` VARCHAR(191) NOT NULL,
  `owner` VARCHAR(191) NOT NULL,
  `expiration` INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('cache_locks', 'key', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('cache_locks', 'owner', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('cache_locks', 'expiration', 'INT NOT NULL');

CREATE TABLE IF NOT EXISTS `categories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_category_name_0` (`category_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('categories', 'category_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('categories', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('categories', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('categories', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('categories', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');

CREATE TABLE IF NOT EXISTS `category_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_category_masters_category_name_0` (`category_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('category_masters', 'category_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('category_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('category_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('category_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('category_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `checklist_codes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `checklist_code` VARCHAR(50) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `type` VARCHAR(20) NOT NULL DEFAULT 'PM',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_checklist_codes_checklist_code_0` (`checklist_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('checklist_codes', 'checklist_code', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('checklist_codes', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_codes', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_codes', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_codes', 'type', 'VARCHAR(20) NOT NULL DEFAULT ''PM''');

CREATE TABLE IF NOT EXISTS `checklist_cost_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `checklist_master_id` BIGINT UNSIGNED NOT NULL,
  `cost` DECIMAL(10,2) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_checklist_cost_masters_checklist_master_id_0` (`checklist_master_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('checklist_cost_masters', 'checklist_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('checklist_cost_masters', 'cost', 'DECIMAL(10,2) NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_cost_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_cost_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `checklist_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `checklist_code` VARCHAR(50) NOT NULL,
  `group` VARCHAR(100) NOT NULL,
  `check_point` VARCHAR(255) NOT NULL,
  `method` VARCHAR(100) NULL DEFAULT NULL,
  `standard_spec` VARCHAR(255) NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('checklist_masters', 'checklist_code', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('checklist_masters', 'group', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('checklist_masters', 'check_point', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('checklist_masters', 'method', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_masters', 'standard_spec', 'VARCHAR(255) NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('checklist_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_masters', 'deleted_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_masters', 'remark', 'TEXT NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `checklist_point_code_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `point_code` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('checklist_point_code_masters', 'point_code', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('checklist_point_code_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_point_code_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('checklist_point_code_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_point_code_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `checklist_point_group_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `point_group` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('checklist_point_group_masters', 'point_group', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('checklist_point_group_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_point_group_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('checklist_point_group_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_point_group_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `checklist_point_method_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `point_method` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('checklist_point_method_masters', 'point_method', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('checklist_point_method_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_point_method_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('checklist_point_method_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('checklist_point_method_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `city_state` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `city` VARCHAR(100) NULL DEFAULT NULL,
  `state` VARCHAR(100) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('city_state', 'city', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('city_state', 'state', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('city_state', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('city_state', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `company_settings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NULL DEFAULT NULL,
  `phone_number` VARCHAR(100) NULL DEFAULT NULL,
  `country` VARCHAR(100) NULL DEFAULT NULL,
  `state` VARCHAR(100) NULL DEFAULT NULL,
  `city` VARCHAR(100) NULL DEFAULT NULL,
  `address` VARCHAR(5000) NULL DEFAULT NULL,
  `gst_no` VARCHAR(100) NULL DEFAULT NULL,
  `pan` VARCHAR(100) NULL DEFAULT NULL,
  `tan` VARCHAR(100) NULL DEFAULT NULL,
  `ac_number` VARCHAR(100) NULL DEFAULT NULL,
  `bank_name` VARCHAR(100) NULL DEFAULT NULL,
  `ifsc_code` VARCHAR(100) NULL DEFAULT NULL,
  `branch` VARCHAR(100) NULL DEFAULT NULL,
  `term_condition` VARCHAR(2000) NULL DEFAULT NULL,
  `threshold_value` VARCHAR(300) NULL DEFAULT NULL,
  `shortage_value` VARCHAR(300) NULL DEFAULT NULL,
  `address_2` VARCHAR(300) NULL DEFAULT NULL,
  `mobile_number` VARCHAR(300) NULL DEFAULT NULL,
  `state_2` VARCHAR(300) NULL DEFAULT NULL,
  `city_2` VARCHAR(300) NULL DEFAULT NULL,
  `cin_no` VARCHAR(300) NULL DEFAULT NULL,
  `delivery_address` LONGTEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `logo_path` VARCHAR(255) NULL DEFAULT NULL,
  `mechanic_share_pct` DECIMAL(5,2) NOT NULL DEFAULT 45,
  `lead_share_pct` DECIMAL(5,2) NOT NULL DEFAULT 30,
  `helper_share_pct` DECIMAL(5,2) NOT NULL DEFAULT 15,
  `pincode` VARCHAR(10) NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('company_settings', 'name', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('company_settings', 'email', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'phone_number', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'country', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'state', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'city', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'address', 'VARCHAR(5000) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'gst_no', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'pan', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'tan', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'ac_number', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'bank_name', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'ifsc_code', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'branch', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'term_condition', 'VARCHAR(2000) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'threshold_value', 'VARCHAR(300) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'shortage_value', 'VARCHAR(300) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'address_2', 'VARCHAR(300) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'mobile_number', 'VARCHAR(300) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'state_2', 'VARCHAR(300) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'city_2', 'VARCHAR(300) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'cin_no', 'VARCHAR(300) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'delivery_address', 'LONGTEXT NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'logo_path', 'VARCHAR(255) NULL DEFAULT NULL');
CALL add_col_if_missing('company_settings', 'mechanic_share_pct', 'DECIMAL(5,2) NOT NULL DEFAULT 45');
CALL add_col_if_missing('company_settings', 'lead_share_pct', 'DECIMAL(5,2) NOT NULL DEFAULT 30');
CALL add_col_if_missing('company_settings', 'helper_share_pct', 'DECIMAL(5,2) NOT NULL DEFAULT 15');
CALL add_col_if_missing('company_settings', 'pincode', 'VARCHAR(10) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `cost_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `labour_task_master_id` BIGINT UNSIGNED NOT NULL,
  `cost` DECIMAL(10,2) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cost_masters_labour_task_master_id_0` (`labour_task_master_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('cost_masters', 'labour_task_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('cost_masters', 'cost', 'DECIMAL(10,2) NULL DEFAULT NULL');
CALL add_col_if_missing('cost_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('cost_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `failed_jobs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` VARCHAR(191) NOT NULL,
  `connection` TEXT NOT NULL,
  `queue` TEXT NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `exception` LONGTEXT NOT NULL,
  `failed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_failed_jobs_uuid_0` (`uuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('failed_jobs', 'uuid', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('failed_jobs', 'connection', 'TEXT NOT NULL');
CALL add_col_if_missing('failed_jobs', 'queue', 'TEXT NOT NULL');
CALL add_col_if_missing('failed_jobs', 'payload', 'LONGTEXT NOT NULL');
CALL add_col_if_missing('failed_jobs', 'exception', 'LONGTEXT NOT NULL');
CALL add_col_if_missing('failed_jobs', 'failed_at', 'TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP');

CREATE TABLE IF NOT EXISTS `fleet_owner_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `fleet_owner_name` VARCHAR(63) NOT NULL,
  `state` VARCHAR(63) NOT NULL,
  `city` VARCHAR(63) NOT NULL,
  `address` VARCHAR(500) NULL DEFAULT NULL,
  `mobile_number` VARCHAR(10) NOT NULL,
  `pincode` VARCHAR(6) NULL DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_fleet_owner_masters_fleet_owner_name_state_city_0` (`fleet_owner_name`, `state`, `city`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('fleet_owner_masters', 'fleet_owner_name', 'VARCHAR(63) NOT NULL');
CALL add_col_if_missing('fleet_owner_masters', 'state', 'VARCHAR(63) NOT NULL');
CALL add_col_if_missing('fleet_owner_masters', 'city', 'VARCHAR(63) NOT NULL');
CALL add_col_if_missing('fleet_owner_masters', 'address', 'VARCHAR(500) NULL DEFAULT NULL');
CALL add_col_if_missing('fleet_owner_masters', 'mobile_number', 'VARCHAR(10) NOT NULL');
CALL add_col_if_missing('fleet_owner_masters', 'pincode', 'VARCHAR(6) NULL DEFAULT NULL');
CALL add_col_if_missing('fleet_owner_masters', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('fleet_owner_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('fleet_owner_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('fleet_owner_masters', 'remark', 'TEXT NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `grn` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `grn_number` VARCHAR(191) NOT NULL,
  `grn_date` DATE NOT NULL,
  `inward_type` ENUM('Against PO','Direct Purchase') NOT NULL DEFAULT 'Against PO',
  `purchase_order_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `purchase_invoice_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `vendor_id` BIGINT UNSIGNED NOT NULL,
  `vendor_invoice_no` VARCHAR(191) NOT NULL,
  `invoice_date` DATE NOT NULL,
  `invoice_copy` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_lr_no` VARCHAR(191) NULL DEFAULT NULL,
  `received_by` VARCHAR(191) NULL DEFAULT NULL,
  `taxable_value` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `cgst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `sgst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `igst_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `invoice_value` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `status` ENUM('Pending','Approved','Rejected','Pending QA','Accepted','Received') NOT NULL DEFAULT 'Pending',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `round_off` DECIMAL(8,2) NOT NULL DEFAULT 0,
  `remark` TEXT NULL DEFAULT NULL,
  `reject_remark` TEXT NULL DEFAULT NULL,
  `approved_at` TIMESTAMP NULL DEFAULT NULL,
  `approved_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `rejected_at` TIMESTAMP NULL DEFAULT NULL,
  `rejected_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `status_history` LONGTEXT NULL DEFAULT NULL,
  `closed_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_grn_grn_number_0` (`grn_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('grn', 'grn_number', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('grn', 'grn_date', 'DATE NOT NULL');
CALL add_col_if_missing('grn', 'inward_type', 'ENUM(''Against PO'',''Direct Purchase'') NOT NULL DEFAULT ''Against PO''');
CALL add_col_if_missing('grn', 'purchase_order_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'purchase_invoice_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'vendor_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('grn', 'vendor_invoice_no', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('grn', 'invoice_date', 'DATE NOT NULL');
CALL add_col_if_missing('grn', 'invoice_copy', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'vehicle_lr_no', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'received_by', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'taxable_value', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn', 'cgst_amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn', 'sgst_amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn', 'igst_amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn', 'invoice_value', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn', 'status', 'ENUM(''Pending'',''Approved'',''Rejected'',''Pending QA'',''Accepted'',''Received'') NOT NULL DEFAULT ''Pending''');
CALL add_col_if_missing('grn', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'round_off', 'DECIMAL(8,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'reject_remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'approved_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'approved_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'rejected_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'rejected_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'status_history', 'LONGTEXT NULL DEFAULT NULL');
CALL add_col_if_missing('grn', 'closed_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `grn_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `grn_id` BIGINT UNSIGNED NOT NULL,
  `purchase_order_item_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `purchase_invoice_item_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `item_id` BIGINT UNSIGNED NOT NULL,
  `po_qty` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `received_qty` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `accepted_qty` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `rejected_qty` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `rejection_reason` VARCHAR(191) NULL DEFAULT NULL,
  `rate` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `taxable_value` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `category` VARCHAR(191) NULL DEFAULT NULL,
  `brand` VARCHAR(191) NULL DEFAULT NULL,
  `uom` VARCHAR(191) NULL DEFAULT NULL,
  `hsn_code` VARCHAR(191) NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('grn_items', 'grn_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('grn_items', 'purchase_order_item_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('grn_items', 'purchase_invoice_item_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('grn_items', 'item_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('grn_items', 'po_qty', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn_items', 'received_qty', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn_items', 'accepted_qty', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn_items', 'rejected_qty', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn_items', 'rejection_reason', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('grn_items', 'rate', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn_items', 'taxable_value', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('grn_items', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('grn_items', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('grn_items', 'category', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('grn_items', 'brand', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('grn_items', 'uom', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('grn_items', 'hsn_code', 'VARCHAR(191) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `hsn_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `hsn_code` VARCHAR(191) NOT NULL,
  `gst_percentage` DECIMAL(5,2) NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_hsn_masters_hsn_code_0` (`hsn_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('hsn_masters', 'hsn_code', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('hsn_masters', 'gst_percentage', 'DECIMAL(5,2) NOT NULL');
CALL add_col_if_missing('hsn_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('hsn_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('hsn_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `item_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `item_name` VARCHAR(47) NOT NULL,
  `item_type` VARCHAR(100) NOT NULL,
  `category` VARCHAR(47) NOT NULL,
  `oem_part_no` VARCHAR(100) NULL DEFAULT NULL,
  `cross_ref_alternate` VARCHAR(255) NULL DEFAULT NULL,
  `brand` VARCHAR(47) NULL DEFAULT NULL,
  `applicable_models` LONGTEXT NULL DEFAULT NULL,
  `uom` VARCHAR(47) NULL DEFAULT NULL,
  `hsn_code` VARCHAR(20) NULL DEFAULT NULL,
  `gst_percentage` DECIMAL(5,2) NULL DEFAULT NULL,
  `std_purchase_rate` DECIMAL(12,2) NULL DEFAULT NULL,
  `in_transit_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `remark` VARCHAR(500) NULL DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `replacement` VARCHAR(3) NOT NULL DEFAULT 'no',
  `bin` VARCHAR(50) NULL DEFAULT NULL,
  `reorder_level` DECIMAL(15,2) NULL DEFAULT NULL,
  `max_stock` DECIMAL(15,2) NULL DEFAULT NULL,
  `margin_pct` DECIMAL(6,2) NOT NULL DEFAULT 20.00,
  `sale_price` DECIMAL(12,2) NULL DEFAULT NULL,
  `item_id` VARCHAR(50) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_item_masters_item_name_category_brand_uom_0` (`item_name`, `category`, `brand`, `uom`),
  UNIQUE KEY `uq_item_masters_item_id_1` (`item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('item_masters', 'item_name', 'VARCHAR(47) NOT NULL');
CALL add_col_if_missing('item_masters', 'item_type', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('item_masters', 'category', 'VARCHAR(47) NOT NULL');
CALL add_col_if_missing('item_masters', 'oem_part_no', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'cross_ref_alternate', 'VARCHAR(255) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'brand', 'VARCHAR(47) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'applicable_models', 'LONGTEXT NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'uom', 'VARCHAR(47) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'hsn_code', 'VARCHAR(20) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'gst_percentage', 'DECIMAL(5,2) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'std_purchase_rate', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'in_transit_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('item_masters', 'remark', 'VARCHAR(500) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('item_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'replacement', 'VARCHAR(3) NOT NULL DEFAULT ''no''');
CALL add_col_if_missing('item_masters', 'bin', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'reorder_level', 'DECIMAL(15,2) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'max_stock', 'DECIMAL(15,2) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'margin_pct', 'DECIMAL(6,2) NOT NULL DEFAULT 20.00');
CALL add_col_if_missing('item_masters', 'sale_price', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('item_masters', 'item_id', 'VARCHAR(50) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `item_type_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `item_type_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_item_type_masters_item_type_name_0` (`item_type_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('item_type_masters', 'item_type_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('item_type_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('item_type_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('item_type_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('item_type_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_batches` (
  `id` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `total_jobs` INT NOT NULL,
  `pending_jobs` INT NOT NULL,
  `failed_jobs` INT NOT NULL,
  `failed_job_ids` LONGTEXT NOT NULL,
  `options` MEDIUMTEXT NULL DEFAULT NULL,
  `cancelled_at` INT NULL DEFAULT NULL,
  `created_at` INT NOT NULL,
  `finished_at` INT NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_batches', 'id', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_batches', 'name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_batches', 'total_jobs', 'INT NOT NULL');
CALL add_col_if_missing('job_batches', 'pending_jobs', 'INT NOT NULL');
CALL add_col_if_missing('job_batches', 'failed_jobs', 'INT NOT NULL');
CALL add_col_if_missing('job_batches', 'failed_job_ids', 'LONGTEXT NOT NULL');
CALL add_col_if_missing('job_batches', 'options', 'MEDIUMTEXT NULL DEFAULT NULL');
CALL add_col_if_missing('job_batches', 'cancelled_at', 'INT NULL DEFAULT NULL');
CALL add_col_if_missing('job_batches', 'created_at', 'INT NOT NULL');
CALL add_col_if_missing('job_batches', 'finished_at', 'INT NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_attachments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_id` BIGINT UNSIGNED NOT NULL,
  `file_path` VARCHAR(191) NOT NULL,
  `original_name` VARCHAR(191) NULL DEFAULT NULL,
  `remark` VARCHAR(191) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_attachments', 'job_card_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_attachments', 'file_path', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_card_attachments', 'original_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_attachments', 'remark', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_attachments', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_attachments', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_checklist` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_id` BIGINT UNSIGNED NOT NULL,
  `checklist_master_id` BIGINT UNSIGNED NOT NULL,
  `status` VARCHAR(191) NOT NULL,
  `marked_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_checklist', 'job_card_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_checklist', 'checklist_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_checklist', 'status', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_card_checklist', 'marked_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_checklist', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_checklist', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_checklist_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_id` BIGINT UNSIGNED NOT NULL,
  `checklist_master_id` BIGINT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_job_card_checklist_items_job_card_id_checklist_master_id_0` (`job_card_id`, `checklist_master_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_checklist_items', 'job_card_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_checklist_items', 'checklist_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_checklist_items', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_checklist_items', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_parts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_id` BIGINT UNSIGNED NOT NULL,
  `kit_item_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `item_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `item_name` VARCHAR(191) NOT NULL,
  `oem_part_no` VARCHAR(191) NULL DEFAULT NULL,
  `qty` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `uom` VARCHAR(191) NULL DEFAULT NULL,
  `value` DECIMAL(12,2) NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'Pending',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `requested_by_type` VARCHAR(20) NULL DEFAULT NULL,
  `requested_by_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `requested_by_name` VARCHAR(191) NULL DEFAULT NULL,
  `requested_at` TIMESTAMP NULL DEFAULT NULL,
  `issued_by_name` VARCHAR(191) NULL DEFAULT NULL,
  `issued_at` TIMESTAMP NULL DEFAULT NULL,
  `part_condition` VARCHAR(10) NOT NULL DEFAULT 'new',
  `used_stock_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `used_qty` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `sale_rate` DECIMAL(12,2) NULL DEFAULT NULL,
  `margin_pct` DECIMAL(6,2) NULL DEFAULT NULL,
  `gst_pct` DECIMAL(5,2) NULL DEFAULT NULL,
  `sale_value` DECIMAL(12,2) NULL DEFAULT NULL,
  `gst_amount` DECIMAL(12,2) NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_parts', 'job_card_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_parts', 'kit_item_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'item_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'item_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_card_parts', 'oem_part_no', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'qty', 'DECIMAL(12,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('job_card_parts', 'uom', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'value', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''Pending''');
CALL add_col_if_missing('job_card_parts', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'requested_by_type', 'VARCHAR(20) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'requested_by_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'requested_by_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'requested_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'issued_by_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'issued_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'part_condition', 'VARCHAR(10) NOT NULL DEFAULT ''new''');
CALL add_col_if_missing('job_card_parts', 'used_stock_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'used_qty', 'DECIMAL(12,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('job_card_parts', 'sale_rate', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'margin_pct', 'DECIMAL(6,2) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'gst_pct', 'DECIMAL(5,2) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'sale_value', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_parts', 'gst_amount', 'DECIMAL(12,2) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_qc_close` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_id` BIGINT UNSIGNED NOT NULL,
  `checklist_master_id` BIGINT UNSIGNED NOT NULL,
  `status` VARCHAR(191) NOT NULL,
  `marked_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_qc_close', 'job_card_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_qc_close', 'checklist_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_qc_close', 'status', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_card_qc_close', 'marked_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_qc_close', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_qc_close', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_task_work_detail_attachments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_task_work_detail_id` BIGINT UNSIGNED NOT NULL,
  `file_path` VARCHAR(191) NOT NULL,
  `original_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_task_work_detail_attachments', 'job_card_task_work_detail_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_task_work_detail_attachments', 'file_path', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_card_task_work_detail_attachments', 'original_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_card_task_work_detail_attachments', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_attachments', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_attachments', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_task_work_detail_old_parts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_task_work_detail_id` BIGINT UNSIGNED NOT NULL,
  `job_card_part_id` BIGINT UNSIGNED NOT NULL,
  `item_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `item_name` VARCHAR(191) NOT NULL,
  `oem_part_no` VARCHAR(191) NULL DEFAULT NULL,
  `qty` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `uom` VARCHAR(191) NULL DEFAULT NULL,
  `handed_over_by_type` VARCHAR(20) NULL DEFAULT NULL,
  `handed_over_by_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `handed_over_by_name` VARCHAR(191) NULL DEFAULT NULL,
  `handed_over_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `part_return_item_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_job_card_task_work_detail_old_parts_job_card_part_id_0` (`job_card_part_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'job_card_task_work_detail_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'job_card_part_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'item_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'item_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'oem_part_no', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'qty', 'DECIMAL(12,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'uom', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'handed_over_by_type', 'VARCHAR(20) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'handed_over_by_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'handed_over_by_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'handed_over_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_detail_old_parts', 'part_return_item_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_task_work_details` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_id` BIGINT UNSIGNED NOT NULL,
  `job_card_task_mechanism_id` BIGINT UNSIGNED NOT NULL,
  `work_done` TEXT NOT NULL,
  `odometer_out` BIGINT UNSIGNED NOT NULL,
  `attachment_path` VARCHAR(191) NULL DEFAULT NULL,
  `attachment_original_name` VARCHAR(191) NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_job_card_task_work_details_job_card_task_mechanism_id_0` (`job_card_task_mechanism_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_task_work_details', 'job_card_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_task_work_details', 'job_card_task_mechanism_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_task_work_details', 'work_done', 'TEXT NOT NULL');
CALL add_col_if_missing('job_card_task_work_details', 'odometer_out', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_task_work_details', 'attachment_path', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_details', 'attachment_original_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_details', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_details', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_task_work_details', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_tasks_mechanism` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_id` BIGINT UNSIGNED NOT NULL,
  `complaint_task` VARCHAR(191) NOT NULL,
  `labour_code` VARCHAR(191) NULL DEFAULT NULL,
  `std_hrs` DECIMAL(5,2) NULL DEFAULT NULL,
  `lead_mechanic` VARCHAR(191) NULL DEFAULT NULL,
  `helper_mechanic` VARCHAR(191) NULL DEFAULT NULL,
  `actual_hrs` DECIMAL(9,4) NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'Pending',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `started_at` TIMESTAMP NULL DEFAULT NULL,
  `ended_at` TIMESTAMP NULL DEFAULT NULL,
  `workshop_machine_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `hold_reason` VARCHAR(191) NULL DEFAULT NULL,
  `is_additional` TINYINT(1) NOT NULL DEFAULT 0,
  `lead_mechanic_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `helper_mechanic_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `task_amount` DECIMAL(12,2) NULL DEFAULT NULL,
  `lead_amount` DECIMAL(12,2) NULL DEFAULT NULL,
  `helper_amount` DECIMAL(12,2) NULL DEFAULT NULL,
  `priced_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_tasks_mechanism', 'job_card_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'complaint_task', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'labour_code', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'std_hrs', 'DECIMAL(5,2) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'lead_mechanic', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'helper_mechanic', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'actual_hrs', 'DECIMAL(9,4) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''Pending''');
CALL add_col_if_missing('job_card_tasks_mechanism', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'started_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'ended_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'workshop_machine_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'hold_reason', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'is_additional', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL add_col_if_missing('job_card_tasks_mechanism', 'lead_mechanic_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'helper_mechanic_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'task_amount', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'lead_amount', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'helper_amount', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_tasks_mechanism', 'priced_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_card_timelines` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_id` BIGINT UNSIGNED NOT NULL,
  `event_text` VARCHAR(191) NOT NULL,
  `logged_at` TIMESTAMP NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_card_timelines', 'job_card_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('job_card_timelines', 'event_text', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_card_timelines', 'logged_at', 'TIMESTAMP NOT NULL');
CALL add_col_if_missing('job_card_timelines', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_card_timelines', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `job_cards` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_card_no` VARCHAR(191) NOT NULL,
  `service_booking_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `truck_no` VARCHAR(191) NOT NULL,
  `make_model` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_type` VARCHAR(191) NULL DEFAULT NULL,
  `level` VARCHAR(191) NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'In Progress',
  `time_in` VARCHAR(191) NULL DEFAULT NULL,
  `odometer_in` INT NULL DEFAULT NULL,
  `remarks` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `job_type` VARCHAR(191) NOT NULL DEFAULT 'Preventive',
  `driver_name` VARCHAR(191) NULL DEFAULT NULL,
  `bay` VARCHAR(191) NULL DEFAULT NULL,
  `supervisor` VARCHAR(191) NULL DEFAULT NULL,
  `status_date` DATE NULL DEFAULT NULL,
  `status_remark` TEXT NULL DEFAULT NULL,
  `work_done` TEXT NULL DEFAULT NULL,
  `odometer_out` BIGINT UNSIGNED NULL DEFAULT NULL,
  `vin_no` VARCHAR(100) NULL DEFAULT NULL,
  `service_number` INT UNSIGNED NULL DEFAULT NULL,
  `pm_due` VARCHAR(20) NULL DEFAULT NULL,
  `warning_dismissed` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_job_cards_job_card_no_0` (`job_card_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('job_cards', 'job_card_no', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_cards', 'service_booking_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'truck_no', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('job_cards', 'make_model', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'vehicle_type', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'level', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''In Progress''');
CALL add_col_if_missing('job_cards', 'time_in', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'odometer_in', 'INT NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'remarks', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'job_type', 'VARCHAR(191) NOT NULL DEFAULT ''Preventive''');
CALL add_col_if_missing('job_cards', 'driver_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'bay', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'supervisor', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'status_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'status_remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'work_done', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'odometer_out', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'vin_no', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'service_number', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'pm_due', 'VARCHAR(20) NULL DEFAULT NULL');
CALL add_col_if_missing('job_cards', 'warning_dismissed', 'TINYINT(1) NOT NULL DEFAULT 0');

CREATE TABLE IF NOT EXISTS `jobs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `queue` VARCHAR(191) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `attempts` TINYINT UNSIGNED NOT NULL,
  `reserved_at` INT UNSIGNED NULL DEFAULT NULL,
  `available_at` INT UNSIGNED NOT NULL,
  `created_at` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('jobs', 'queue', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('jobs', 'payload', 'LONGTEXT NOT NULL');
CALL add_col_if_missing('jobs', 'attempts', 'TINYINT UNSIGNED NOT NULL');
CALL add_col_if_missing('jobs', 'reserved_at', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('jobs', 'available_at', 'INT UNSIGNED NOT NULL');
CALL add_col_if_missing('jobs', 'created_at', 'INT UNSIGNED NOT NULL');

CREATE TABLE IF NOT EXISTS `labour_code_rename_log` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `old_code` VARCHAR(50) NOT NULL,
  `new_code` VARCHAR(50) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('labour_code_rename_log', 'old_code', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('labour_code_rename_log', 'new_code', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('labour_code_rename_log', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('labour_code_rename_log', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `labour_code_sequences` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `type` VARCHAR(30) NOT NULL,
  `last_number` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_labour_code_sequences_type_0` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('labour_code_sequences', 'type', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('labour_code_sequences', 'last_number', 'INT UNSIGNED NOT NULL DEFAULT 0');
CALL add_col_if_missing('labour_code_sequences', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('labour_code_sequences', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `labour_task_master_machine` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `labour_task_master_id` BIGINT UNSIGNED NOT NULL,
  `workshop_machine_id` BIGINT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_labour_task_master_machine_labour_task_master_id_workshop_0` (`labour_task_master_id`, `workshop_machine_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('labour_task_master_machine', 'labour_task_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('labour_task_master_machine', 'workshop_machine_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('labour_task_master_machine', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('labour_task_master_machine', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `labour_task_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `labour_code` VARCHAR(50) NOT NULL,
  `task` VARCHAR(255) NOT NULL,
  `skill_required` VARCHAR(150) NOT NULL,
  `standard_hours` DECIMAL(6,2) NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  `task_type` VARCHAR(30) NOT NULL DEFAULT 'job_card',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_labour_task_masters_labour_code_0` (`labour_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('labour_task_masters', 'labour_code', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('labour_task_masters', 'task', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('labour_task_masters', 'skill_required', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('labour_task_masters', 'standard_hours', 'DECIMAL(6,2) NOT NULL');
CALL add_col_if_missing('labour_task_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('labour_task_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('labour_task_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('labour_task_masters', 'deleted_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('labour_task_masters', 'task_type', 'VARCHAR(30) NOT NULL DEFAULT ''job_card''');

CREATE TABLE IF NOT EXISTS `machine_maintenance_histories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `machine_maintenance_master_id` BIGINT UNSIGNED NOT NULL,
  `maintenance_date` DATE NOT NULL,
  `serviced_by` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('machine_maintenance_histories', 'machine_maintenance_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('machine_maintenance_histories', 'maintenance_date', 'DATE NOT NULL');
CALL add_col_if_missing('machine_maintenance_histories', 'serviced_by', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('machine_maintenance_histories', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_histories', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_histories', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `machine_maintenance_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `workshop_machine_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `asset_code` VARCHAR(50) NOT NULL,
  `machine_tool` VARCHAR(150) NOT NULL,
  `make` VARCHAR(100) NOT NULL,
  `model` VARCHAR(100) NOT NULL,
  `location` VARCHAR(150) NOT NULL,
  `maintenance_frequency` VARCHAR(50) NOT NULL,
  `frequency_days` INT UNSIGNED NOT NULL,
  `last_maintenance` DATE NULL DEFAULT NULL,
  `next_due` DATE NULL DEFAULT NULL,
  `serviced_by` VARCHAR(255) NOT NULL,
  `condition` VARCHAR(50) NOT NULL DEFAULT 'Running',
  `maintenance_status` VARCHAR(50) NOT NULL DEFAULT 'Scheduled',
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `scheduled_date` DATE NULL DEFAULT NULL,
  `year_installed` DATE NULL DEFAULT NULL,
  `category` VARCHAR(150) NULL DEFAULT NULL,
  `transaction_type` VARCHAR(100) NOT NULL DEFAULT 'Maintenance Scheduled',
  `provider_type` VARCHAR(20) NULL DEFAULT NULL,
  `vendor_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `expected_back_at` DATETIME NULL DEFAULT NULL,
  `planned_downtime_minutes` INT UNSIGNED NULL DEFAULT NULL,
  `actual_downtime_minutes` INT UNSIGNED NULL DEFAULT NULL,
  `started_at` DATETIME NULL DEFAULT NULL,
  `completed_at` DATETIME NULL DEFAULT NULL,
  `previous_condition` VARCHAR(100) NULL DEFAULT NULL,
  `days_to_due` INT NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('machine_maintenance_masters', 'workshop_machine_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'asset_code', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'machine_tool', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'make', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'model', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'location', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'maintenance_frequency', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'frequency_days', 'INT UNSIGNED NOT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'last_maintenance', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'next_due', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'serviced_by', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'condition', 'VARCHAR(50) NOT NULL DEFAULT ''Running''');
CALL add_col_if_missing('machine_maintenance_masters', 'maintenance_status', 'VARCHAR(50) NOT NULL DEFAULT ''Scheduled''');
CALL add_col_if_missing('machine_maintenance_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'scheduled_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'year_installed', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'category', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'transaction_type', 'VARCHAR(100) NOT NULL DEFAULT ''Maintenance Scheduled''');
CALL add_col_if_missing('machine_maintenance_masters', 'provider_type', 'VARCHAR(20) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'vendor_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'expected_back_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'planned_downtime_minutes', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'actual_downtime_minutes', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'started_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'completed_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'previous_condition', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_maintenance_masters', 'days_to_due', 'INT NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `machine_work_order_expenses` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `machine_work_order_id` BIGINT UNSIGNED NOT NULL,
  `expense_type` VARCHAR(50) NOT NULL,
  `description` TEXT NULL DEFAULT NULL,
  `bill_no` VARCHAR(100) NULL DEFAULT NULL,
  `bill_date` DATE NULL DEFAULT NULL,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('machine_work_order_expenses', 'machine_work_order_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('machine_work_order_expenses', 'expense_type', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('machine_work_order_expenses', 'description', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_expenses', 'bill_no', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_expenses', 'bill_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_expenses', 'amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_order_expenses', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_expenses', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `machine_work_order_parts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `machine_work_order_id` BIGINT UNSIGNED NOT NULL,
  `item_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `item_name` VARCHAR(255) NOT NULL,
  `oem_part_no` VARCHAR(100) NULL DEFAULT NULL,
  `qty` DECIMAL(12,2) NOT NULL DEFAULT 1.00,
  `uom` VARCHAR(50) NULL DEFAULT NULL,
  `rate` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `gst_percent` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `amount` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Requested',
  `requested_by_name` VARCHAR(150) NULL DEFAULT NULL,
  `requested_at` DATETIME NULL DEFAULT NULL,
  `issued_by_name` VARCHAR(150) NULL DEFAULT NULL,
  `issued_at` DATETIME NULL DEFAULT NULL,
  `replaced` TINYINT(1) NOT NULL DEFAULT 0,
  `old_part_handed_over` TINYINT(1) NOT NULL DEFAULT 0,
  `old_part_handed_over_by` VARCHAR(150) NULL DEFAULT NULL,
  `old_part_handed_over_at` DATETIME NULL DEFAULT NULL,
  `remarks` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('machine_work_order_parts', 'machine_work_order_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'item_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'item_name', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'oem_part_no', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'qty', 'DECIMAL(12,2) NOT NULL DEFAULT 1.00');
CALL add_col_if_missing('machine_work_order_parts', 'uom', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'rate', 'DECIMAL(15,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_order_parts', 'gst_percent', 'DECIMAL(5,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_order_parts', 'amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_order_parts', 'status', 'VARCHAR(50) NOT NULL DEFAULT ''Requested''');
CALL add_col_if_missing('machine_work_order_parts', 'requested_by_name', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'requested_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'issued_by_name', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'issued_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'replaced', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL add_col_if_missing('machine_work_order_parts', 'old_part_handed_over', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL add_col_if_missing('machine_work_order_parts', 'old_part_handed_over_by', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'old_part_handed_over_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'remarks', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_parts', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `machine_work_order_qc` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `machine_work_order_id` BIGINT UNSIGNED NOT NULL,
  `check_point` VARCHAR(255) NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'na',
  `remarks` TEXT NULL DEFAULT NULL,
  `marked_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `marked_by_name` VARCHAR(150) NULL DEFAULT NULL,
  `marked_at` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('machine_work_order_qc', 'machine_work_order_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('machine_work_order_qc', 'check_point', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('machine_work_order_qc', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''na''');
CALL add_col_if_missing('machine_work_order_qc', 'remarks', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_qc', 'marked_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_qc', 'marked_by_name', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_qc', 'marked_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_qc', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_qc', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `machine_work_order_tasks` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `machine_work_order_id` BIGINT UNSIGNED NOT NULL,
  `labour_task_master_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `task_name` VARCHAR(255) NOT NULL,
  `labour_code` VARCHAR(100) NULL DEFAULT NULL,
  `std_hrs` DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  `lead_mechanic_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `lead_mechanic` VARCHAR(150) NULL DEFAULT NULL,
  `helper_mechanic_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `helper_mechanic` VARCHAR(150) NULL DEFAULT NULL,
  `started_at` DATETIME NULL DEFAULT NULL,
  `ended_at` DATETIME NULL DEFAULT NULL,
  `actual_hrs` DECIMAL(10,4) NOT NULL DEFAULT 0.0000,
  `labour_cost` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Pending',
  `remarks` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `mechanic_payout` DECIMAL(12,2) NULL DEFAULT NULL,
  `lead_amount` DECIMAL(12,2) NULL DEFAULT NULL,
  `helper_amount` DECIMAL(12,2) NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('machine_work_order_tasks', 'machine_work_order_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'labour_task_master_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'task_name', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'labour_code', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'std_hrs', 'DECIMAL(8,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_order_tasks', 'lead_mechanic_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'lead_mechanic', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'helper_mechanic_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'helper_mechanic', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'started_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'ended_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'actual_hrs', 'DECIMAL(10,4) NOT NULL DEFAULT 0.0000');
CALL add_col_if_missing('machine_work_order_tasks', 'labour_cost', 'DECIMAL(15,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_order_tasks', 'status', 'VARCHAR(50) NOT NULL DEFAULT ''Pending''');
CALL add_col_if_missing('machine_work_order_tasks', 'remarks', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'mechanic_payout', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'lead_amount', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_tasks', 'helper_amount', 'DECIMAL(12,2) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `machine_work_order_timelines` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `machine_work_order_id` BIGINT UNSIGNED NOT NULL,
  `event_text` TEXT NOT NULL,
  `status` VARCHAR(50) NULL DEFAULT NULL,
  `logged_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `logged_by_name` VARCHAR(150) NULL DEFAULT NULL,
  `logged_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('machine_work_order_timelines', 'machine_work_order_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('machine_work_order_timelines', 'event_text', 'TEXT NOT NULL');
CALL add_col_if_missing('machine_work_order_timelines', 'status', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_timelines', 'logged_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_timelines', 'logged_by_name', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_timelines', 'logged_at', 'DATETIME NOT NULL');
CALL add_col_if_missing('machine_work_order_timelines', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_order_timelines', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `machine_work_orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `mwo_no` VARCHAR(50) NOT NULL,
  `workshop_machine_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `asset_code` VARCHAR(50) NULL DEFAULT NULL,
  `machine_tool` VARCHAR(150) NULL DEFAULT NULL,
  `category` VARCHAR(100) NULL DEFAULT NULL,
  `make` VARCHAR(100) NULL DEFAULT NULL,
  `model` VARCHAR(100) NULL DEFAULT NULL,
  `location` VARCHAR(150) NULL DEFAULT NULL,
  `maintenance_type` VARCHAR(50) NOT NULL DEFAULT 'Preventive',
  `priority` VARCHAR(50) NOT NULL DEFAULT 'Medium',
  `reported_issue` TEXT NULL DEFAULT NULL,
  `scheduled_date` DATE NULL DEFAULT NULL,
  `started_at` DATETIME NULL DEFAULT NULL,
  `ended_at` DATETIME NULL DEFAULT NULL,
  `downtime_minutes` INT UNSIGNED NOT NULL DEFAULT 0,
  `serviced_by_type` VARCHAR(50) NULL DEFAULT NULL,
  `vendor_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `work_done` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Open',
  `status_remark` TEXT NULL DEFAULT NULL,
  `labour_cost` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `parts_cost` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `vendor_cost` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `other_cost` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `total_cost` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `created_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `completed_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `vendor_estimated_downtime_minutes` INT UNSIGNED NULL DEFAULT NULL,
  `vendor_expected_back_at` DATETIME NULL DEFAULT NULL,
  `vendor_completed_at` DATETIME NULL DEFAULT NULL,
  `vendor_completion_remark` TEXT NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_machine_work_orders_mwo_no_0` (`mwo_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('machine_work_orders', 'mwo_no', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('machine_work_orders', 'workshop_machine_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'asset_code', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'machine_tool', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'category', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'make', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'model', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'location', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'maintenance_type', 'VARCHAR(50) NOT NULL DEFAULT ''Preventive''');
CALL add_col_if_missing('machine_work_orders', 'priority', 'VARCHAR(50) NOT NULL DEFAULT ''Medium''');
CALL add_col_if_missing('machine_work_orders', 'reported_issue', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'scheduled_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'started_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'ended_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'downtime_minutes', 'INT UNSIGNED NOT NULL DEFAULT 0');
CALL add_col_if_missing('machine_work_orders', 'serviced_by_type', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'vendor_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'work_done', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'status', 'VARCHAR(50) NOT NULL DEFAULT ''Open''');
CALL add_col_if_missing('machine_work_orders', 'status_remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'labour_cost', 'DECIMAL(15,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_orders', 'parts_cost', 'DECIMAL(15,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_orders', 'vendor_cost', 'DECIMAL(15,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_orders', 'other_cost', 'DECIMAL(15,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_orders', 'total_cost', 'DECIMAL(15,2) NOT NULL DEFAULT 0.00');
CALL add_col_if_missing('machine_work_orders', 'created_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'completed_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'vendor_estimated_downtime_minutes', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'vendor_expected_back_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'vendor_completed_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('machine_work_orders', 'vendor_completion_remark', 'TEXT NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `maintenance_service_options` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_maintenance_service_options_name_0` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('maintenance_service_options', 'name', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('maintenance_service_options', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('maintenance_service_options', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('maintenance_service_options', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `make_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `make_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_make_masters_make_name_0` (`make_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('make_masters', 'make_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('make_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('make_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('make_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('make_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `mechanic_login_otps` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `mechanic_id` BIGINT UNSIGNED NOT NULL,
  `mobile` VARCHAR(20) NOT NULL,
  `otp_hash` VARCHAR(255) NOT NULL,
  `expires_at` TIMESTAMP NULL DEFAULT NULL,
  `verified_at` TIMESTAMP NULL DEFAULT NULL,
  `attempts` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('mechanic_login_otps', 'mechanic_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('mechanic_login_otps', 'mobile', 'VARCHAR(20) NOT NULL');
CALL add_col_if_missing('mechanic_login_otps', 'otp_hash', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('mechanic_login_otps', 'expires_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_login_otps', 'verified_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_login_otps', 'attempts', 'INT UNSIGNED NOT NULL DEFAULT 0');
CALL add_col_if_missing('mechanic_login_otps', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_login_otps', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `mechanic_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `mechanic_id` VARCHAR(20) NULL DEFAULT NULL,
  `fleet_owner_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `name` VARCHAR(150) NOT NULL,
  `designation` VARCHAR(100) NOT NULL,
  `primary_skill` VARCHAR(150) NOT NULL,
  `specialisation` VARCHAR(150) NULL DEFAULT NULL,
  `experience_years` DECIMAL(4,1) NOT NULL DEFAULT 0,
  `shift` VARCHAR(50) NOT NULL,
  `mobile` VARCHAR(10) NOT NULL,
  `app_login_id` VARCHAR(50) NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `password` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mechanic_masters_mechanic_id_0` (`mechanic_id`),
  UNIQUE KEY `uq_mechanic_masters_app_login_id_1` (`app_login_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('mechanic_masters', 'mechanic_id', 'VARCHAR(20) NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_masters', 'fleet_owner_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_masters', 'name', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('mechanic_masters', 'designation', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('mechanic_masters', 'primary_skill', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('mechanic_masters', 'specialisation', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_masters', 'experience_years', 'DECIMAL(4,1) NOT NULL DEFAULT 0');
CALL add_col_if_missing('mechanic_masters', 'shift', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('mechanic_masters', 'mobile', 'VARCHAR(10) NOT NULL');
CALL add_col_if_missing('mechanic_masters', 'app_login_id', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_masters', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('mechanic_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_masters', 'password', 'VARCHAR(255) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `mechanic_part_requests` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_no` VARCHAR(30) NOT NULL,
  `job_card_id` BIGINT UNSIGNED NOT NULL,
  `mechanic_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `item_id` BIGINT UNSIGNED NOT NULL,
  `quantity` DECIMAL(12,2) NOT NULL,
  `reason` VARCHAR(500) NOT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'Pending',
  `issued_quantity` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `remark` TEXT NULL DEFAULT NULL,
  `requested_at` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mechanic_part_requests_request_no_0` (`request_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('mechanic_part_requests', 'request_no', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('mechanic_part_requests', 'job_card_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('mechanic_part_requests', 'mechanic_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_part_requests', 'item_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('mechanic_part_requests', 'quantity', 'DECIMAL(12,2) NOT NULL');
CALL add_col_if_missing('mechanic_part_requests', 'reason', 'VARCHAR(500) NOT NULL');
CALL add_col_if_missing('mechanic_part_requests', 'status', 'VARCHAR(30) NOT NULL DEFAULT ''Pending''');
CALL add_col_if_missing('mechanic_part_requests', 'issued_quantity', 'DECIMAL(12,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('mechanic_part_requests', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_part_requests', 'requested_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_part_requests', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_part_requests', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `mechanic_skill_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `skill_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('mechanic_skill_masters', 'skill_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('mechanic_skill_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_skill_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('mechanic_skill_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('mechanic_skill_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `model_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `make_id` BIGINT UNSIGNED NOT NULL,
  `model_name` VARCHAR(63) NOT NULL,
  `configuration` VARCHAR(63) NOT NULL,
  `engine` VARCHAR(191) NULL DEFAULT NULL,
  `gearbox` VARCHAR(191) NULL DEFAULT NULL,
  `rear_axle` VARCHAR(191) NULL DEFAULT NULL,
  `tyre_size` VARCHAR(191) NULL DEFAULT NULL,
  `engine_oil_capacity` VARCHAR(191) NULL DEFAULT NULL,
  `gvw_gcw` VARCHAR(191) NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_model_masters_make_id_model_name_configuration_0` (`make_id`, `model_name`, `configuration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('model_masters', 'make_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('model_masters', 'model_name', 'VARCHAR(63) NOT NULL');
CALL add_col_if_missing('model_masters', 'configuration', 'VARCHAR(63) NOT NULL');
CALL add_col_if_missing('model_masters', 'engine', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('model_masters', 'gearbox', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('model_masters', 'rear_axle', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('model_masters', 'tyre_size', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('model_masters', 'engine_oil_capacity', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('model_masters', 'gvw_gcw', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('model_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('model_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('model_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('model_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `non_connected_vehicles` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `vin_no` VARCHAR(191) NOT NULL,
  `reg_no` VARCHAR(191) NULL DEFAULT NULL,
  `make` VARCHAR(191) NULL DEFAULT 'TATA',
  `vehicle_model` VARCHAR(191) NULL DEFAULT NULL,
  `branch` VARCHAR(191) NULL DEFAULT NULL,
  `registration_date` DATE NULL DEFAULT NULL,
  `engine_no` VARCHAR(191) NULL DEFAULT NULL,
  `fuel_type` VARCHAR(191) NULL DEFAULT 'DIESEL',
  `vehicle_application` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_code` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_type` VARCHAR(191) NULL DEFAULT 'Truck',
  `vehicle_lob` VARCHAR(191) NULL DEFAULT NULL,
  `owner_name` VARCHAR(191) NULL DEFAULT NULL,
  `tonnage` VARCHAR(191) NULL DEFAULT NULL,
  `maker_year_month` VARCHAR(191) NULL DEFAULT NULL,
  `registration_address` TEXT NULL DEFAULT NULL,
  `state` VARCHAR(191) NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'Onboarded',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `district` VARCHAR(191) NULL DEFAULT NULL,
  `city` VARCHAR(191) NULL DEFAULT NULL,
  `specifications` TEXT NULL DEFAULT NULL,
  `laden_weight` VARCHAR(191) NULL DEFAULT NULL,
  `unladen_weight` VARCHAR(191) NULL DEFAULT NULL,
  `axle_count` VARCHAR(191) NULL DEFAULT NULL,
  `fitness_number` VARCHAR(191) NULL DEFAULT NULL,
  `fitness_valid_upto` DATE NULL DEFAULT NULL,
  `puc_valid_upto` DATE NULL DEFAULT NULL,
  `fitness_date` DATE NULL DEFAULT NULL,
  `insurance_company` VARCHAR(191) NULL DEFAULT NULL,
  `insurance_policy_number` VARCHAR(191) NULL DEFAULT NULL,
  `insurance_valid_upto` DATE NULL DEFAULT NULL,
  `amc_number` VARCHAR(191) NULL DEFAULT NULL,
  `amc_expiry_date` DATE NULL DEFAULT NULL,
  `amc_expiry_km` VARCHAR(191) NULL DEFAULT NULL,
  `amc_type` VARCHAR(191) NULL DEFAULT NULL,
  `dealer_name` VARCHAR(191) NULL DEFAULT NULL,
  `invoice_date` DATE NULL DEFAULT NULL,
  `invoice_number` VARCHAR(191) NULL DEFAULT NULL,
  `permit` VARCHAR(191) NULL DEFAULT NULL,
  `permit_number` VARCHAR(191) NULL DEFAULT NULL,
  `permit_valid_upto` DATE NULL DEFAULT NULL,
  `document_path` VARCHAR(191) NULL DEFAULT NULL,
  `purchase_date` DATE NULL DEFAULT NULL,
  `purchase_time` TIME NULL DEFAULT NULL,
  `servicing_duration_months` INT UNSIGNED NULL DEFAULT NULL,
  `servicing_remark` TEXT NULL DEFAULT NULL,
  `offboard_date` DATE NULL DEFAULT NULL,
  `offboard_reason` VARCHAR(191) NULL DEFAULT NULL,
  `offboard_type` VARCHAR(191) NULL DEFAULT 'Resale',
  `resale_value` VARCHAR(191) NULL DEFAULT NULL,
  `resale_date` DATE NULL DEFAULT NULL,
  `fleet_owner_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `vehicle_category` VARCHAR(191) NULL DEFAULT NULL,
  `admin_status` ENUM('active','inactive') NOT NULL DEFAULT 'active',
  `remark` VARCHAR(500) NULL DEFAULT NULL,
  `odometer_reading` DECIMAL(12,2) NULL DEFAULT 204650.00,
  `is_subscribed` TINYINT(1) NOT NULL DEFAULT 0,
  `subscribed_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_non_connected_vehicles_vin_no_0` (`vin_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('non_connected_vehicles', 'vin_no', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'reg_no', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'make', 'VARCHAR(191) NULL DEFAULT ''TATA''');
CALL add_col_if_missing('non_connected_vehicles', 'vehicle_model', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'branch', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'registration_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'engine_no', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'fuel_type', 'VARCHAR(191) NULL DEFAULT ''DIESEL''');
CALL add_col_if_missing('non_connected_vehicles', 'vehicle_application', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'vehicle_code', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'vehicle_type', 'VARCHAR(191) NULL DEFAULT ''Truck''');
CALL add_col_if_missing('non_connected_vehicles', 'vehicle_lob', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'owner_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'tonnage', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'maker_year_month', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'registration_address', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'state', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''Onboarded''');
CALL add_col_if_missing('non_connected_vehicles', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'district', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'city', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'specifications', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'laden_weight', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'unladen_weight', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'axle_count', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'fitness_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'fitness_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'puc_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'fitness_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'insurance_company', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'insurance_policy_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'insurance_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'amc_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'amc_expiry_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'amc_expiry_km', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'amc_type', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'dealer_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'invoice_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'invoice_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'permit', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'permit_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'permit_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'document_path', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'purchase_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'purchase_time', 'TIME NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'servicing_duration_months', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'servicing_remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'offboard_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'offboard_reason', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'offboard_type', 'VARCHAR(191) NULL DEFAULT ''Resale''');
CALL add_col_if_missing('non_connected_vehicles', 'resale_value', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'resale_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'fleet_owner_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'vehicle_category', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'admin_status', 'ENUM(''active'',''inactive'') NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('non_connected_vehicles', 'remark', 'VARCHAR(500) NULL DEFAULT NULL');
CALL add_col_if_missing('non_connected_vehicles', 'odometer_reading', 'DECIMAL(12,2) NULL DEFAULT 204650.00');
CALL add_col_if_missing('non_connected_vehicles', 'is_subscribed', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL add_col_if_missing('non_connected_vehicles', 'subscribed_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `opening_stocks` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `opening_stock_no` VARCHAR(30) NOT NULL,
  `entry_type` VARCHAR(30) NOT NULL DEFAULT 'Opening Stock',
  `stock_entry_date` DATE NOT NULL,
  `overall_remark` TEXT NULL DEFAULT NULL,
  `total_items` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `created_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `updated_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_opening_stocks_opening_stock_no_0` (`opening_stock_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('opening_stocks', 'opening_stock_no', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('opening_stocks', 'entry_type', 'VARCHAR(30) NOT NULL DEFAULT ''Opening Stock''');
CALL add_col_if_missing('opening_stocks', 'stock_entry_date', 'DATE NOT NULL');
CALL add_col_if_missing('opening_stocks', 'overall_remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('opening_stocks', 'total_items', 'INT UNSIGNED NOT NULL DEFAULT 0');
CALL add_col_if_missing('opening_stocks', 'total_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('opening_stocks', 'created_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('opening_stocks', 'updated_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('opening_stocks', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('opening_stocks', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `part_return_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `part_return_id` BIGINT UNSIGNED NOT NULL,
  `job_card_part_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `machine_work_order_part_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `item_id` BIGINT UNSIGNED NOT NULL,
  `item_name` VARCHAR(255) NOT NULL,
  `oem_part_no` VARCHAR(100) NULL DEFAULT NULL,
  `uom` VARCHAR(50) NULL DEFAULT NULL,
  `qty_returned` DECIMAL(12,2) NOT NULL,
  `qty_accepted` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `condition` VARCHAR(30) NULL DEFAULT NULL,
  `disposition` VARCHAR(20) NULL DEFAULT NULL,
  `stock_transaction_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `scrap_master_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `stock_type` VARCHAR(10) NOT NULL DEFAULT 'new',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('part_return_items', 'part_return_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('part_return_items', 'job_card_part_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'machine_work_order_part_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'item_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('part_return_items', 'item_name', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('part_return_items', 'oem_part_no', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'uom', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'qty_returned', 'DECIMAL(12,2) NOT NULL');
CALL add_col_if_missing('part_return_items', 'qty_accepted', 'DECIMAL(12,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('part_return_items', 'condition', 'VARCHAR(30) NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'disposition', 'VARCHAR(20) NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'stock_transaction_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'scrap_master_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('part_return_items', 'stock_type', 'VARCHAR(10) NOT NULL DEFAULT ''new''');

CREATE TABLE IF NOT EXISTS `part_returns` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `return_no` VARCHAR(30) NOT NULL,
  `return_type` VARCHAR(30) NOT NULL,
  `source_type` VARCHAR(30) NOT NULL,
  `source_id` BIGINT UNSIGNED NOT NULL,
  `source_no` VARCHAR(50) NOT NULL,
  `mechanic_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `mechanic_name` VARCHAR(150) NOT NULL,
  `returned_by_type` VARCHAR(20) NOT NULL,
  `returned_by_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `returned_by_name` VARCHAR(150) NOT NULL,
  `returned_at` DATETIME NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'Submitted',
  `received_by_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `received_by_name` VARCHAR(150) NULL DEFAULT NULL,
  `received_at` DATETIME NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `request_group` VARCHAR(30) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_part_returns_return_no_0` (`return_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('part_returns', 'return_no', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('part_returns', 'return_type', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('part_returns', 'source_type', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('part_returns', 'source_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('part_returns', 'source_no', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('part_returns', 'mechanic_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('part_returns', 'mechanic_name', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('part_returns', 'returned_by_type', 'VARCHAR(20) NOT NULL');
CALL add_col_if_missing('part_returns', 'returned_by_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('part_returns', 'returned_by_name', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('part_returns', 'returned_at', 'DATETIME NOT NULL');
CALL add_col_if_missing('part_returns', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''Submitted''');
CALL add_col_if_missing('part_returns', 'received_by_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('part_returns', 'received_by_name', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('part_returns', 'received_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('part_returns', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('part_returns', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('part_returns', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('part_returns', 'request_group', 'VARCHAR(30) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `email` VARCHAR(191) NOT NULL,
  `token` VARCHAR(191) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('password_reset_tokens', 'email', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('password_reset_tokens', 'token', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('password_reset_tokens', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `pm_level_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pm_code` VARCHAR(50) NOT NULL,
  `pm_name` VARCHAR(150) NOT NULL,
  `every_nth_service` INT UNSIGNED NULL DEFAULT NULL,
  `every_km` INT UNSIGNED NULL DEFAULT NULL,
  `checklist_code` VARCHAR(50) NULL DEFAULT NULL,
  `labour_code` VARCHAR(50) NULL DEFAULT NULL,
  `badge_color` VARCHAR(30) NULL DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `inherited_from_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `service_type` VARCHAR(20) NOT NULL DEFAULT 'preventive',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pm_level_masters_pm_code_0` (`pm_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('pm_level_masters', 'pm_code', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('pm_level_masters', 'pm_name', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('pm_level_masters', 'every_nth_service', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('pm_level_masters', 'every_km', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('pm_level_masters', 'checklist_code', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('pm_level_masters', 'labour_code', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('pm_level_masters', 'badge_color', 'VARCHAR(30) NULL DEFAULT NULL');
CALL add_col_if_missing('pm_level_masters', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('pm_level_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('pm_level_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('pm_level_masters', 'inherited_from_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('pm_level_masters', 'service_type', 'VARCHAR(20) NOT NULL DEFAULT ''preventive''');

CREATE TABLE IF NOT EXISTS `pm_parts_kit_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pm_plan` VARCHAR(50) NOT NULL,
  `model` VARCHAR(150) NOT NULL,
  `service_level` VARCHAR(20) NOT NULL,
  `item_name` VARCHAR(255) NOT NULL,
  `qty` DECIMAL(10,2) NOT NULL,
  `uom` VARCHAR(20) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('pm_parts_kit_masters', 'pm_plan', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('pm_parts_kit_masters', 'model', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('pm_parts_kit_masters', 'service_level', 'VARCHAR(20) NOT NULL');
CALL add_col_if_missing('pm_parts_kit_masters', 'item_name', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('pm_parts_kit_masters', 'qty', 'DECIMAL(10,2) NOT NULL');
CALL add_col_if_missing('pm_parts_kit_masters', 'uom', 'VARCHAR(20) NOT NULL');
CALL add_col_if_missing('pm_parts_kit_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('pm_parts_kit_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('pm_parts_kit_masters', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');

CREATE TABLE IF NOT EXISTS `pm_schedulers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `truck_no` VARCHAR(191) NOT NULL,
  `make_model` VARCHAR(191) NOT NULL,
  `variant` VARCHAR(191) NULL DEFAULT NULL,
  `deployment` VARCHAR(191) NOT NULL DEFAULT 'Fixed Contract',
  `odometer` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `last_pm_date` VARCHAR(191) NULL DEFAULT NULL,
  `last_pm_km` VARCHAR(191) NULL DEFAULT NULL,
  `next_due_km` BIGINT UNSIGNED NULL DEFAULT NULL,
  `next_due_date` VARCHAR(191) NULL DEFAULT NULL,
  `km_to_due` BIGINT NOT NULL DEFAULT 0,
  `level` VARCHAR(191) NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'Due Soon',
  `availability` VARCHAR(191) NOT NULL DEFAULT 'Idle at yard',
  `remarks` TEXT NULL DEFAULT NULL,
  `selected` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `vehicle_type` VARCHAR(191) NOT NULL DEFAULT 'Connected',
  `service_type` VARCHAR(20) NOT NULL DEFAULT 'preventive',
  `closed_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('pm_schedulers', 'truck_no', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('pm_schedulers', 'make_model', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('pm_schedulers', 'variant', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('pm_schedulers', 'deployment', 'VARCHAR(191) NOT NULL DEFAULT ''Fixed Contract''');
CALL add_col_if_missing('pm_schedulers', 'odometer', 'BIGINT UNSIGNED NOT NULL DEFAULT 0');
CALL add_col_if_missing('pm_schedulers', 'last_pm_date', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('pm_schedulers', 'last_pm_km', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('pm_schedulers', 'next_due_km', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('pm_schedulers', 'next_due_date', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('pm_schedulers', 'km_to_due', 'BIGINT NOT NULL DEFAULT 0');
CALL add_col_if_missing('pm_schedulers', 'level', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('pm_schedulers', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''Due Soon''');
CALL add_col_if_missing('pm_schedulers', 'availability', 'VARCHAR(191) NOT NULL DEFAULT ''Idle at yard''');
CALL add_col_if_missing('pm_schedulers', 'remarks', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('pm_schedulers', 'selected', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL add_col_if_missing('pm_schedulers', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('pm_schedulers', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('pm_schedulers', 'vehicle_type', 'VARCHAR(191) NOT NULL DEFAULT ''Connected''');
CALL add_col_if_missing('pm_schedulers', 'service_type', 'VARCHAR(20) NOT NULL DEFAULT ''preventive''');
CALL add_col_if_missing('pm_schedulers', 'closed_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `preventive_maintenance_plan_scopes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `preventive_maintenance_plan_id` BIGINT UNSIGNED NOT NULL,
  `pm_type` VARCHAR(10) NOT NULL,
  `scope_ids` LONGTEXT NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_preventive_maintenance_plan_scopes_preventive_maintenance_0` (`preventive_maintenance_plan_id`, `pm_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('preventive_maintenance_plan_scopes', 'preventive_maintenance_plan_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('preventive_maintenance_plan_scopes', 'pm_type', 'VARCHAR(10) NOT NULL');
CALL add_col_if_missing('preventive_maintenance_plan_scopes', 'scope_ids', 'LONGTEXT NOT NULL');
CALL add_col_if_missing('preventive_maintenance_plan_scopes', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('preventive_maintenance_plan_scopes', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `preventive_maintenance_plans` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicable_models` LONGTEXT NOT NULL,
  `interval_km` INT UNSIGNED NOT NULL,
  `interval_days` INT UNSIGNED NOT NULL,
  `pm_b_every_nth_service` INT UNSIGNED NOT NULL,
  `pm_c_every_nth_service` INT UNSIGNED NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('preventive_maintenance_plans', 'applicable_models', 'LONGTEXT NOT NULL');
CALL add_col_if_missing('preventive_maintenance_plans', 'interval_km', 'INT UNSIGNED NOT NULL');
CALL add_col_if_missing('preventive_maintenance_plans', 'interval_days', 'INT UNSIGNED NOT NULL');
CALL add_col_if_missing('preventive_maintenance_plans', 'pm_b_every_nth_service', 'INT UNSIGNED NOT NULL');
CALL add_col_if_missing('preventive_maintenance_plans', 'pm_c_every_nth_service', 'INT UNSIGNED NOT NULL');
CALL add_col_if_missing('preventive_maintenance_plans', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('preventive_maintenance_plans', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('preventive_maintenance_plans', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `preventive_maintenance_scope_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(191) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_preventive_maintenance_scope_masters_name_0` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('preventive_maintenance_scope_masters', 'name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('preventive_maintenance_scope_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('preventive_maintenance_scope_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `purchase_invoice_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `purchase_invoice_id` BIGINT UNSIGNED NOT NULL,
  `purchase_order_item_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `item_id` BIGINT UNSIGNED NOT NULL,
  `po_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `invoiced_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `received_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `rate` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `gst_percent` DECIMAL(5,2) NOT NULL DEFAULT 18,
  `taxable_value` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `total_value` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `remark` VARCHAR(500) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `category` VARCHAR(191) NULL DEFAULT NULL,
  `brand` VARCHAR(191) NULL DEFAULT NULL,
  `uom` VARCHAR(191) NULL DEFAULT NULL,
  `hsn_code` VARCHAR(191) NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('purchase_invoice_items', 'purchase_invoice_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('purchase_invoice_items', 'purchase_order_item_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoice_items', 'item_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('purchase_invoice_items', 'po_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoice_items', 'invoiced_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoice_items', 'received_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoice_items', 'rate', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoice_items', 'gst_percent', 'DECIMAL(5,2) NOT NULL DEFAULT 18');
CALL add_col_if_missing('purchase_invoice_items', 'taxable_value', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoice_items', 'total_value', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoice_items', 'remark', 'VARCHAR(500) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoice_items', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoice_items', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoice_items', 'category', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoice_items', 'brand', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoice_items', 'uom', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoice_items', 'hsn_code', 'VARCHAR(191) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `purchase_invoices` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `system_invoice_no` VARCHAR(50) NOT NULL,
  `invoice_number` VARCHAR(100) NOT NULL,
  `invoice_date` DATE NOT NULL,
  `vendor_id` BIGINT UNSIGNED NOT NULL,
  `purchase_order_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `invoice_copy` VARCHAR(191) NULL DEFAULT NULL,
  `taxable_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `gst_type` VARCHAR(30) NOT NULL DEFAULT 'cgst_sgst',
  `tax_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `round_off` DECIMAL(8,2) NOT NULL DEFAULT 0,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `status` ENUM('Pending GRN','Partially Received','Completed','Cancelled') NOT NULL DEFAULT 'Pending GRN',
  `remark` TEXT NULL DEFAULT NULL,
  `created_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `source_grn_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `is_auto_generated` TINYINT(1) NOT NULL DEFAULT 0,
  `status_history` LONGTEXT NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_purchase_invoices_system_invoice_no_0` (`system_invoice_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('purchase_invoices', 'system_invoice_no', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('purchase_invoices', 'invoice_number', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('purchase_invoices', 'invoice_date', 'DATE NOT NULL');
CALL add_col_if_missing('purchase_invoices', 'vendor_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('purchase_invoices', 'purchase_order_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoices', 'invoice_copy', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoices', 'taxable_amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoices', 'gst_type', 'VARCHAR(30) NOT NULL DEFAULT ''cgst_sgst''');
CALL add_col_if_missing('purchase_invoices', 'tax_amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoices', 'round_off', 'DECIMAL(8,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoices', 'total_amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoices', 'status', 'ENUM(''Pending GRN'',''Partially Received'',''Completed'',''Cancelled'') NOT NULL DEFAULT ''Pending GRN''');
CALL add_col_if_missing('purchase_invoices', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoices', 'created_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoices', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoices', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoices', 'source_grn_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_invoices', 'is_auto_generated', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_invoices', 'status_history', 'LONGTEXT NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `purchase_order_attachments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `po_id` BIGINT UNSIGNED NOT NULL,
  `file_path` VARCHAR(191) NOT NULL,
  `remark` VARCHAR(191) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('purchase_order_attachments', 'po_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('purchase_order_attachments', 'file_path', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('purchase_order_attachments', 'remark', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_order_attachments', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_order_attachments', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `purchase_order_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `purchase_order_id` BIGINT UNSIGNED NOT NULL,
  `item_id` BIGINT UNSIGNED NOT NULL,
  `brand` VARCHAR(191) NULL DEFAULT NULL,
  `uom` VARCHAR(191) NULL DEFAULT NULL,
  `hsn_code` VARCHAR(191) NULL DEFAULT NULL,
  `gst_percent` DECIMAL(5,2) NULL DEFAULT 0,
  `quantity` DECIMAL(10,2) NOT NULL,
  `rate` DECIMAL(15,2) NOT NULL,
  `total_value` DECIMAL(15,2) NOT NULL,
  `remark` VARCHAR(191) NULL DEFAULT NULL,
  `received_quantity` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `dispatched_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `sold_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `category` VARCHAR(191) NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('purchase_order_items', 'purchase_order_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('purchase_order_items', 'item_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('purchase_order_items', 'brand', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_order_items', 'uom', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_order_items', 'hsn_code', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_order_items', 'gst_percent', 'DECIMAL(5,2) NULL DEFAULT 0');
CALL add_col_if_missing('purchase_order_items', 'quantity', 'DECIMAL(10,2) NOT NULL');
CALL add_col_if_missing('purchase_order_items', 'rate', 'DECIMAL(15,2) NOT NULL');
CALL add_col_if_missing('purchase_order_items', 'total_value', 'DECIMAL(15,2) NOT NULL');
CALL add_col_if_missing('purchase_order_items', 'remark', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_order_items', 'received_quantity', 'DECIMAL(10,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_order_items', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_order_items', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_order_items', 'dispatched_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_order_items', 'sold_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_order_items', 'category', 'VARCHAR(191) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `purchase_orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `po_number` VARCHAR(191) NOT NULL,
  `vendor_id` BIGINT UNSIGNED NOT NULL,
  `po_date` DATE NOT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'New',
  `taxable_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `gst_type` VARCHAR(191) NOT NULL DEFAULT 'cgst_sgst',
  `gst_percent` DECIMAL(5,2) NOT NULL DEFAULT 18,
  `tax_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `total_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `round_off` DECIMAL(8,2) NOT NULL DEFAULT 0,
  `terms_conditions` TEXT NULL DEFAULT NULL,
  `created_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `bill_to` LONGTEXT NULL DEFAULT NULL,
  `ship_to` LONGTEXT NULL DEFAULT NULL,
  `status_remark` TEXT NULL DEFAULT NULL,
  `status_changed_at` TIMESTAMP NULL DEFAULT NULL,
  `status_changed_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `status_history` LONGTEXT NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_purchase_orders_po_number_0` (`po_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('purchase_orders', 'po_number', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('purchase_orders', 'vendor_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('purchase_orders', 'po_date', 'DATE NOT NULL');
CALL add_col_if_missing('purchase_orders', 'status', 'VARCHAR(40) NOT NULL DEFAULT ''New''');
CALL add_col_if_missing('purchase_orders', 'taxable_amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_orders', 'gst_type', 'VARCHAR(191) NOT NULL DEFAULT ''cgst_sgst''');
CALL add_col_if_missing('purchase_orders', 'gst_percent', 'DECIMAL(5,2) NOT NULL DEFAULT 18');
CALL add_col_if_missing('purchase_orders', 'tax_amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_orders', 'total_amount', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_orders', 'round_off', 'DECIMAL(8,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('purchase_orders', 'terms_conditions', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'created_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'bill_to', 'LONGTEXT NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'ship_to', 'LONGTEXT NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'status_remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'status_changed_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'status_changed_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('purchase_orders', 'status_history', 'LONGTEXT NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `scrap_disposals` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `scrap_master_id` BIGINT UNSIGNED NOT NULL,
  `action` VARCHAR(10) NOT NULL,
  `qty` DECIMAL(12,2) NOT NULL,
  `rate` DECIMAL(15,2) NULL DEFAULT NULL,
  `amount` DECIMAL(15,2) NULL DEFAULT NULL,
  `buyer_name` VARCHAR(150) NULL DEFAULT NULL,
  `ref_no` VARCHAR(100) NULL DEFAULT NULL,
  `disposal_date` DATE NOT NULL,
  `reason` TEXT NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `done_by_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `done_by_name` VARCHAR(150) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('scrap_disposals', 'scrap_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('scrap_disposals', 'action', 'VARCHAR(10) NOT NULL');
CALL add_col_if_missing('scrap_disposals', 'qty', 'DECIMAL(12,2) NOT NULL');
CALL add_col_if_missing('scrap_disposals', 'rate', 'DECIMAL(15,2) NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_disposals', 'amount', 'DECIMAL(15,2) NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_disposals', 'buyer_name', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_disposals', 'ref_no', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_disposals', 'disposal_date', 'DATE NOT NULL');
CALL add_col_if_missing('scrap_disposals', 'reason', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_disposals', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_disposals', 'done_by_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_disposals', 'done_by_name', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('scrap_disposals', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_disposals', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `scrap_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `scrap_no` VARCHAR(30) NOT NULL,
  `part_return_item_id` BIGINT UNSIGNED NOT NULL,
  `item_id` BIGINT UNSIGNED NOT NULL,
  `item_name` VARCHAR(255) NOT NULL,
  `oem_part_no` VARCHAR(100) NULL DEFAULT NULL,
  `uom` VARCHAR(50) NULL DEFAULT NULL,
  `qty` DECIMAL(12,2) NOT NULL,
  `disposed_qty` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `condition` VARCHAR(30) NOT NULL,
  `est_value` DECIMAL(15,2) NULL DEFAULT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'Pending Disposal',
  `source_type` VARCHAR(30) NOT NULL,
  `source_id` BIGINT UNSIGNED NOT NULL,
  `source_no` VARCHAR(50) NOT NULL,
  `vehicle_ref` VARCHAR(100) NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `allocated_qty` DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_scrap_masters_scrap_no_0` (`scrap_no`),
  UNIQUE KEY `uq_scrap_masters_part_return_item_id_1` (`part_return_item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('scrap_masters', 'scrap_no', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('scrap_masters', 'part_return_item_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('scrap_masters', 'item_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('scrap_masters', 'item_name', 'VARCHAR(255) NOT NULL');
CALL add_col_if_missing('scrap_masters', 'oem_part_no', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_masters', 'uom', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_masters', 'qty', 'DECIMAL(12,2) NOT NULL');
CALL add_col_if_missing('scrap_masters', 'disposed_qty', 'DECIMAL(12,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('scrap_masters', 'condition', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('scrap_masters', 'est_value', 'DECIMAL(15,2) NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_masters', 'status', 'VARCHAR(30) NOT NULL DEFAULT ''Pending Disposal''');
CALL add_col_if_missing('scrap_masters', 'source_type', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('scrap_masters', 'source_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('scrap_masters', 'source_no', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('scrap_masters', 'vehicle_ref', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('scrap_masters', 'allocated_qty', 'DECIMAL(12,2) NOT NULL DEFAULT 0');

CREATE TABLE IF NOT EXISTS `service_bookings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pm_scheduler_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `truck_no` VARCHAR(191) NOT NULL,
  `make_model` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_type` VARCHAR(191) NULL DEFAULT NULL,
  `deployment` VARCHAR(191) NULL DEFAULT NULL,
  `odometer` INT NULL DEFAULT NULL,
  `level` VARCHAR(191) NULL DEFAULT NULL,
  `next_due_km` INT NULL DEFAULT NULL,
  `next_due_date` VARCHAR(191) NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'Pending',
  `rejection_reason` VARCHAR(191) NULL DEFAULT NULL,
  `approved_at` TIMESTAMP NULL DEFAULT NULL,
  `rejected_at` TIMESTAMP NULL DEFAULT NULL,
  `job_card_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `remarks` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `service_type` VARCHAR(20) NOT NULL DEFAULT 'preventive',
  `rescheduled_from` VARCHAR(191) NULL DEFAULT NULL,
  `deferred_reason` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('service_bookings', 'pm_scheduler_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'truck_no', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('service_bookings', 'make_model', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'vehicle_type', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'deployment', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'odometer', 'INT NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'level', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'next_due_km', 'INT NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'next_due_date', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''Pending''');
CALL add_col_if_missing('service_bookings', 'rejection_reason', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'approved_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'rejected_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'job_card_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'remarks', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'service_type', 'VARCHAR(20) NOT NULL DEFAULT ''preventive''');
CALL add_col_if_missing('service_bookings', 'rescheduled_from', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('service_bookings', 'deferred_reason', 'VARCHAR(255) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `service_type_checklists` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pm_level_master_id` BIGINT UNSIGNED NOT NULL,
  `checklist_master_id` BIGINT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_service_type_checklists_pm_level_master_id_checklist_mast_0` (`pm_level_master_id`, `checklist_master_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('service_type_checklists', 'pm_level_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('service_type_checklists', 'checklist_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('service_type_checklists', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('service_type_checklists', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `service_type_tasks` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `pm_level_master_id` BIGINT UNSIGNED NOT NULL,
  `labour_code` VARCHAR(50) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_service_type_tasks_pm_level_master_id_labour_code_0` (`pm_level_master_id`, `labour_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('service_type_tasks', 'pm_level_master_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('service_type_tasks', 'labour_code', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('service_type_tasks', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('service_type_tasks', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `sessions` (
  `id` VARCHAR(191) NOT NULL,
  `user_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `ip_address` VARCHAR(45) NULL DEFAULT NULL,
  `user_agent` TEXT NULL DEFAULT NULL,
  `payload` LONGTEXT NOT NULL,
  `last_activity` INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('sessions', 'id', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('sessions', 'user_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('sessions', 'ip_address', 'VARCHAR(45) NULL DEFAULT NULL');
CALL add_col_if_missing('sessions', 'user_agent', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('sessions', 'payload', 'LONGTEXT NOT NULL');
CALL add_col_if_missing('sessions', 'last_activity', 'INT NOT NULL');

CREATE TABLE IF NOT EXISTS `shift_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shift_name` VARCHAR(100) NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `status` ENUM('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_shift_masters_shift_name_0` (`shift_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('shift_masters', 'shift_name', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('shift_masters', 'start_time', 'TIME NOT NULL');
CALL add_col_if_missing('shift_masters', 'end_time', 'TIME NOT NULL');
CALL add_col_if_missing('shift_masters', 'status', 'ENUM(''active'',''inactive'') NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('shift_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('shift_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `stock_adjustments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `adjustment_no` VARCHAR(30) NOT NULL,
  `entry_type` VARCHAR(30) NOT NULL DEFAULT 'Stock Adjustment',
  `stock_entry_date` DATE NOT NULL,
  `overall_remark` TEXT NULL DEFAULT NULL,
  `total_items` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_added_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `total_deducted_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `created_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `updated_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stock_adjustments_adjustment_no_0` (`adjustment_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('stock_adjustments', 'adjustment_no', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('stock_adjustments', 'entry_type', 'VARCHAR(30) NOT NULL DEFAULT ''Stock Adjustment''');
CALL add_col_if_missing('stock_adjustments', 'stock_entry_date', 'DATE NOT NULL');
CALL add_col_if_missing('stock_adjustments', 'overall_remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('stock_adjustments', 'total_items', 'INT UNSIGNED NOT NULL DEFAULT 0');
CALL add_col_if_missing('stock_adjustments', 'total_added_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('stock_adjustments', 'total_deducted_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('stock_adjustments', 'created_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('stock_adjustments', 'updated_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('stock_adjustments', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('stock_adjustments', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `stock_transactions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `transaction_no` VARCHAR(30) NOT NULL,
  `source_type` ENUM('opening','adjustment','grn','job_card','machine_work_order','part_return') NOT NULL,
  `source_id` BIGINT UNSIGNED NOT NULL,
  `source_no` VARCHAR(30) NOT NULL,
  `entry_type` VARCHAR(30) NOT NULL,
  `transaction_date` DATE NOT NULL,
  `item_id` BIGINT UNSIGNED NOT NULL,
  `item_type` VARCHAR(100) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `brand` VARCHAR(100) NULL DEFAULT NULL,
  `uom` VARCHAR(50) NULL DEFAULT NULL,
  `stock_action` ENUM('add','deduct') NOT NULL DEFAULT 'add',
  `quantity` DECIMAL(15,2) NOT NULL,
  `balance_quantity` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `remark` VARCHAR(500) NULL DEFAULT NULL,
  `created_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `updated_by` BIGINT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `opening_item_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `line_no` INT UNSIGNED NOT NULL DEFAULT 1,
  `total_lines` INT UNSIGNED NOT NULL DEFAULT 1,
  `stock_type` VARCHAR(10) NOT NULL DEFAULT 'new',
  `scrap_master_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stock_transactions_transaction_no_0` (`transaction_no`),
  UNIQUE KEY `uq_stock_transactions_opening_item_id_1` (`opening_item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('stock_transactions', 'transaction_no', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('stock_transactions', 'source_type', 'ENUM(''opening'',''adjustment'',''grn'',''job_card'',''machine_work_order'',''part_return'') NOT NULL');
CALL add_col_if_missing('stock_transactions', 'source_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('stock_transactions', 'source_no', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('stock_transactions', 'entry_type', 'VARCHAR(30) NOT NULL');
CALL add_col_if_missing('stock_transactions', 'transaction_date', 'DATE NOT NULL');
CALL add_col_if_missing('stock_transactions', 'item_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('stock_transactions', 'item_type', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('stock_transactions', 'category', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('stock_transactions', 'item_name', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('stock_transactions', 'brand', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('stock_transactions', 'uom', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('stock_transactions', 'stock_action', 'ENUM(''add'',''deduct'') NOT NULL DEFAULT ''add''');
CALL add_col_if_missing('stock_transactions', 'quantity', 'DECIMAL(15,2) NOT NULL');
CALL add_col_if_missing('stock_transactions', 'balance_quantity', 'DECIMAL(15,2) NOT NULL DEFAULT 0');
CALL add_col_if_missing('stock_transactions', 'remark', 'VARCHAR(500) NULL DEFAULT NULL');
CALL add_col_if_missing('stock_transactions', 'created_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('stock_transactions', 'updated_by', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('stock_transactions', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('stock_transactions', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('stock_transactions', 'opening_item_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('stock_transactions', 'line_no', 'INT UNSIGNED NOT NULL DEFAULT 1');
CALL add_col_if_missing('stock_transactions', 'total_lines', 'INT UNSIGNED NOT NULL DEFAULT 1');
CALL add_col_if_missing('stock_transactions', 'stock_type', 'VARCHAR(10) NOT NULL DEFAULT ''new''');
CALL add_col_if_missing('stock_transactions', 'scrap_master_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `store_locations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `store_location_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_store_locations_store_location_name_0` (`store_location_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('store_locations', 'store_location_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('store_locations', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('store_locations', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('store_locations', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('store_locations', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');

CREATE TABLE IF NOT EXISTS `task_timer_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `task_type` VARCHAR(10) NOT NULL,
  `task_id` BIGINT UNSIGNED NOT NULL,
  `place_type` VARCHAR(10) NOT NULL,
  `place_id` BIGINT UNSIGNED NOT NULL,
  `mechanic_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `mechanic_name` VARCHAR(191) NULL DEFAULT NULL,
  `role` VARCHAR(20) NOT NULL,
  `started_at` DATETIME NOT NULL,
  `ended_at` DATETIME NULL DEFAULT NULL,
  `source` VARCHAR(20) NOT NULL DEFAULT 'web',
  `note` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('task_timer_logs', 'task_type', 'VARCHAR(10) NOT NULL');
CALL add_col_if_missing('task_timer_logs', 'task_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('task_timer_logs', 'place_type', 'VARCHAR(10) NOT NULL');
CALL add_col_if_missing('task_timer_logs', 'place_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('task_timer_logs', 'mechanic_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('task_timer_logs', 'mechanic_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('task_timer_logs', 'role', 'VARCHAR(20) NOT NULL');
CALL add_col_if_missing('task_timer_logs', 'started_at', 'DATETIME NOT NULL');
CALL add_col_if_missing('task_timer_logs', 'ended_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('task_timer_logs', 'source', 'VARCHAR(20) NOT NULL DEFAULT ''web''');
CALL add_col_if_missing('task_timer_logs', 'note', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('task_timer_logs', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('task_timer_logs', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `tools` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tool_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tools_tool_name_0` (`tool_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('tools', 'tool_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('tools', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('tools', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('tools', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `uom_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uom_name` VARCHAR(191) NOT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_uom_masters_uom_name_0` (`uom_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('uom_masters', 'uom_name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('uom_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('uom_masters', 'status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('uom_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('uom_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `email_verified_at` TIMESTAMP NULL DEFAULT NULL,
  `password` VARCHAR(191) NOT NULL,
  `remember_token` VARCHAR(100) NULL DEFAULT NULL,
  `status` ENUM('active','inactive') NOT NULL DEFAULT 'active',
  `profile` VARCHAR(191) NULL DEFAULT NULL,
  `user_type` ENUM('internal_user','external_user') NULL DEFAULT NULL,
  `fleet_owner_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email_0` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('users', 'name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('users', 'email', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('users', 'email_verified_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('users', 'password', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('users', 'remember_token', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('users', 'status', 'ENUM(''active'',''inactive'') NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('users', 'profile', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('users', 'user_type', 'ENUM(''internal_user'',''external_user'') NULL DEFAULT NULL');
CALL add_col_if_missing('users', 'fleet_owner_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('users', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('users', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `vehicle_applications` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(191) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('vehicle_applications', 'name', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('vehicle_applications', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_applications', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `vehicle_documents` (
  `remark` VARCHAR(500) NULL DEFAULT NULL,
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `vehicle_kind` VARCHAR(20) NOT NULL,
  `vehicle_id` BIGINT UNSIGNED NOT NULL,
  `file_path` VARCHAR(191) NOT NULL,
  `original_name` VARCHAR(191) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('vehicle_documents', 'remark', 'VARCHAR(500) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_documents', 'vehicle_kind', 'VARCHAR(20) NOT NULL');
CALL add_col_if_missing('vehicle_documents', 'vehicle_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('vehicle_documents', 'file_path', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('vehicle_documents', 'original_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_documents', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_documents', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `vehicle_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `fleet_owner_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `make` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_model` VARCHAR(191) NOT NULL,
  `branch` VARCHAR(191) NULL DEFAULT NULL,
  `vin_no` VARCHAR(191) NOT NULL,
  `reg_no` VARCHAR(191) NULL DEFAULT NULL,
  `registration_date` DATE NULL DEFAULT NULL,
  `engine_no` VARCHAR(191) NULL DEFAULT NULL,
  `fuel_type` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_application` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_code` VARCHAR(191) NULL DEFAULT NULL,
  `vehicle_type` VARCHAR(191) NULL DEFAULT NULL,
  `communication_type` VARCHAR(191) NOT NULL DEFAULT 'Connected',
  `vehicle_lob` VARCHAR(191) NULL DEFAULT NULL,
  `owner_name` VARCHAR(191) NULL DEFAULT NULL,
  `tonnage` VARCHAR(191) NULL DEFAULT NULL,
  `maker_year_month` VARCHAR(191) NULL DEFAULT NULL,
  `registration_address` VARCHAR(191) NULL DEFAULT NULL,
  `state` VARCHAR(191) NULL DEFAULT NULL,
  `district` VARCHAR(191) NULL DEFAULT NULL,
  `city` VARCHAR(191) NULL DEFAULT NULL,
  `specifications` VARCHAR(191) NULL DEFAULT NULL,
  `laden_weight` VARCHAR(191) NULL DEFAULT NULL,
  `unladen_weight` VARCHAR(191) NULL DEFAULT NULL,
  `owned_outside` VARCHAR(191) NULL DEFAULT NULL,
  `fitness_number` VARCHAR(191) NULL DEFAULT NULL,
  `fitness_valid_upto` DATE NULL DEFAULT NULL,
  `puc_valid_upto` DATE NULL DEFAULT NULL,
  `fitness_date` DATE NULL DEFAULT NULL,
  `insurance_company` VARCHAR(191) NULL DEFAULT NULL,
  `insurance_policy_number` VARCHAR(191) NULL DEFAULT NULL,
  `insurance_valid_upto` DATE NULL DEFAULT NULL,
  `amc_number` VARCHAR(191) NULL DEFAULT NULL,
  `amc_expiry_date` DATE NULL DEFAULT NULL,
  `amc_expiry_km` VARCHAR(191) NULL DEFAULT NULL,
  `amc_type` VARCHAR(191) NULL DEFAULT NULL,
  `dealer_name` VARCHAR(191) NULL DEFAULT NULL,
  `invoice_date` DATE NULL DEFAULT NULL,
  `invoice_number` VARCHAR(191) NULL DEFAULT NULL,
  `permit` VARCHAR(191) NULL DEFAULT NULL,
  `permit_number` VARCHAR(191) NULL DEFAULT NULL,
  `permit_valid_upto` DATE NULL DEFAULT NULL,
  `purchase_date` DATE NULL DEFAULT NULL,
  `purchase_time` TIME NULL DEFAULT NULL,
  `servicing_duration_months` INT UNSIGNED NULL DEFAULT NULL,
  `servicing_remark` TEXT NULL DEFAULT NULL,
  `document_path` VARCHAR(191) NULL DEFAULT NULL,
  `admin_status` VARCHAR(191) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `odometer_reading` DECIMAL(12,2) NULL DEFAULT 204650.00,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vehicle_masters_vin_no_0` (`vin_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('vehicle_masters', 'fleet_owner_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'make', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'vehicle_model', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('vehicle_masters', 'branch', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'vin_no', 'VARCHAR(191) NOT NULL');
CALL add_col_if_missing('vehicle_masters', 'reg_no', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'registration_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'engine_no', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'fuel_type', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'vehicle_application', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'vehicle_code', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'vehicle_type', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'communication_type', 'VARCHAR(191) NOT NULL DEFAULT ''Connected''');
CALL add_col_if_missing('vehicle_masters', 'vehicle_lob', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'owner_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'tonnage', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'maker_year_month', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'registration_address', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'state', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'district', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'city', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'specifications', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'laden_weight', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'unladen_weight', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'owned_outside', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'fitness_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'fitness_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'puc_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'fitness_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'insurance_company', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'insurance_policy_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'insurance_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'amc_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'amc_expiry_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'amc_expiry_km', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'amc_type', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'dealer_name', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'invoice_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'invoice_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'permit', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'permit_number', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'permit_valid_upto', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'purchase_date', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'purchase_time', 'TIME NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'servicing_duration_months', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'servicing_remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'document_path', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'admin_status', 'VARCHAR(191) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('vehicle_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_masters', 'odometer_reading', 'DECIMAL(12,2) NULL DEFAULT 204650.00');

CREATE TABLE IF NOT EXISTS `vehicle_odometer_histories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `vehicle_kind` VARCHAR(20) NOT NULL,
  `vehicle_id` BIGINT UNSIGNED NOT NULL,
  `reg_no` VARCHAR(50) NULL DEFAULT NULL,
  `old_odometer` DECIMAL(12,2) NULL DEFAULT NULL,
  `new_odometer` DECIMAL(12,2) NOT NULL,
  `job_card_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `job_card_task_work_detail_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `source` VARCHAR(50) NOT NULL DEFAULT 'Job Card Work Detail',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('vehicle_odometer_histories', 'vehicle_kind', 'VARCHAR(20) NOT NULL');
CALL add_col_if_missing('vehicle_odometer_histories', 'vehicle_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('vehicle_odometer_histories', 'reg_no', 'VARCHAR(50) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_odometer_histories', 'old_odometer', 'DECIMAL(12,2) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_odometer_histories', 'new_odometer', 'DECIMAL(12,2) NOT NULL');
CALL add_col_if_missing('vehicle_odometer_histories', 'job_card_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_odometer_histories', 'job_card_task_work_detail_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_odometer_histories', 'source', 'VARCHAR(50) NOT NULL DEFAULT ''Job Card Work Detail''');
CALL add_col_if_missing('vehicle_odometer_histories', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_odometer_histories', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `vehicle_pm_trackings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reg_no` VARCHAR(50) NOT NULL,
  `vin_no` VARCHAR(100) NULL DEFAULT NULL,
  `total_services_completed` INT UNSIGNED NOT NULL DEFAULT 0,
  `last_service_number` INT UNSIGNED NOT NULL DEFAULT 0,
  `last_pm_level` VARCHAR(20) NULL DEFAULT NULL,
  `pending_pm` VARCHAR(20) NULL DEFAULT NULL,
  `pending_since_service_no` INT UNSIGNED NULL DEFAULT NULL,
  `warning_dismissed` TINYINT(1) NOT NULL DEFAULT 0,
  `warning_dismissed_at` TIMESTAMP NULL DEFAULT NULL,
  `warning_dismissed_reason` VARCHAR(255) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('vehicle_pm_trackings', 'reg_no', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('vehicle_pm_trackings', 'vin_no', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_pm_trackings', 'total_services_completed', 'INT UNSIGNED NOT NULL DEFAULT 0');
CALL add_col_if_missing('vehicle_pm_trackings', 'last_service_number', 'INT UNSIGNED NOT NULL DEFAULT 0');
CALL add_col_if_missing('vehicle_pm_trackings', 'last_pm_level', 'VARCHAR(20) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_pm_trackings', 'pending_pm', 'VARCHAR(20) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_pm_trackings', 'pending_since_service_no', 'INT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_pm_trackings', 'warning_dismissed', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL add_col_if_missing('vehicle_pm_trackings', 'warning_dismissed_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_pm_trackings', 'warning_dismissed_reason', 'VARCHAR(255) NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_pm_trackings', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vehicle_pm_trackings', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `vendor_masters` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `vendor_id` VARCHAR(50) NOT NULL,
  `vendor_name` VARCHAR(95) NOT NULL,
  `supplies` VARCHAR(500) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `state` VARCHAR(100) NOT NULL,
  `gstin` VARCHAR(20) NOT NULL,
  `credit_days` INT NULL DEFAULT NULL,
  `lead_time_days` INT NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `mobile_no` VARCHAR(20) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vendor_masters_vendor_id_0` (`vendor_id`),
  UNIQUE KEY `uq_vendor_masters_vendor_name_mobile_no_1` (`vendor_name`, `mobile_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('vendor_masters', 'vendor_id', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('vendor_masters', 'vendor_name', 'VARCHAR(95) NOT NULL');
CALL add_col_if_missing('vendor_masters', 'supplies', 'VARCHAR(500) NOT NULL');
CALL add_col_if_missing('vendor_masters', 'city', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('vendor_masters', 'state', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('vendor_masters', 'gstin', 'VARCHAR(20) NOT NULL');
CALL add_col_if_missing('vendor_masters', 'credit_days', 'INT NULL DEFAULT NULL');
CALL add_col_if_missing('vendor_masters', 'lead_time_days', 'INT NULL DEFAULT NULL');
CALL add_col_if_missing('vendor_masters', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('vendor_masters', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('vendor_masters', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vendor_masters', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vendor_masters', 'mobile_no', 'VARCHAR(20) NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `vendor_payments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `vendor_id` BIGINT UNSIGNED NOT NULL,
  `purchase_invoice_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `amount` DECIMAL(15,2) NOT NULL,
  `payment_date` DATE NOT NULL,
  `remarks` TEXT NULL DEFAULT NULL,
  `paid_by` VARCHAR(191) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('vendor_payments', 'vendor_id', 'BIGINT UNSIGNED NOT NULL');
CALL add_col_if_missing('vendor_payments', 'purchase_invoice_id', 'BIGINT UNSIGNED NULL DEFAULT NULL');
CALL add_col_if_missing('vendor_payments', 'amount', 'DECIMAL(15,2) NOT NULL');
CALL add_col_if_missing('vendor_payments', 'payment_date', 'DATE NOT NULL');
CALL add_col_if_missing('vendor_payments', 'remarks', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('vendor_payments', 'paid_by', 'VARCHAR(191) NULL DEFAULT NULL');
CALL add_col_if_missing('vendor_payments', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('vendor_payments', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');

CREATE TABLE IF NOT EXISTS `workshop_machine_conditions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_workshop_machine_conditions_name_0` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('workshop_machine_conditions', 'name', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('workshop_machine_conditions', 'status', 'VARCHAR(20) NOT NULL DEFAULT ''active''');
CALL add_col_if_missing('workshop_machine_conditions', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machine_conditions', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machine_conditions', 'is_available', 'TINYINT(1) NOT NULL DEFAULT 1');

CREATE TABLE IF NOT EXISTS `workshop_machines` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `asset_code` VARCHAR(50) NOT NULL,
  `machine_tool` VARCHAR(150) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `make` VARCHAR(100) NOT NULL,
  `model` VARCHAR(100) NOT NULL,
  `location` VARCHAR(150) NOT NULL,
  `year_installed` SMALLINT UNSIGNED NOT NULL,
  `maintenance_frequency` VARCHAR(50) NOT NULL,
  `frequency_days` INT UNSIGNED NOT NULL,
  `last_maintenance` DATE NULL DEFAULT NULL,
  `next_due` DATE NULL DEFAULT NULL,
  `serviced_by` VARCHAR(150) NULL DEFAULT NULL,
  `condition` VARCHAR(50) NOT NULL,
  `maintenance_status` VARCHAR(50) NOT NULL DEFAULT 'Not Scheduled Yet',
  `created_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NULL DEFAULT NULL,
  `days_to_due` INT NULL DEFAULT NULL,
  `remark` TEXT NULL DEFAULT NULL,
  `serial_number` VARCHAR(100) NULL DEFAULT NULL,
  `expected_back_at` DATETIME NULL DEFAULT NULL,
  `previous_condition` VARCHAR(100) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_workshop_machines_asset_code_0` (`asset_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CALL add_col_if_missing('workshop_machines', 'asset_code', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('workshop_machines', 'machine_tool', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('workshop_machines', 'category', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('workshop_machines', 'make', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('workshop_machines', 'model', 'VARCHAR(100) NOT NULL');
CALL add_col_if_missing('workshop_machines', 'location', 'VARCHAR(150) NOT NULL');
CALL add_col_if_missing('workshop_machines', 'year_installed', 'SMALLINT UNSIGNED NOT NULL');
CALL add_col_if_missing('workshop_machines', 'maintenance_frequency', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('workshop_machines', 'frequency_days', 'INT UNSIGNED NOT NULL');
CALL add_col_if_missing('workshop_machines', 'last_maintenance', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machines', 'next_due', 'DATE NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machines', 'serviced_by', 'VARCHAR(150) NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machines', 'condition', 'VARCHAR(50) NOT NULL');
CALL add_col_if_missing('workshop_machines', 'maintenance_status', 'VARCHAR(50) NOT NULL DEFAULT ''Not Scheduled Yet''');
CALL add_col_if_missing('workshop_machines', 'created_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machines', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machines', 'days_to_due', 'INT NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machines', 'remark', 'TEXT NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machines', 'serial_number', 'VARCHAR(100) NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machines', 'expected_back_at', 'DATETIME NULL DEFAULT NULL');
CALL add_col_if_missing('workshop_machines', 'previous_condition', 'VARCHAR(100) NULL DEFAULT NULL');

DROP PROCEDURE IF EXISTS add_col_if_missing;
SET FOREIGN_KEY_CHECKS = 1;
