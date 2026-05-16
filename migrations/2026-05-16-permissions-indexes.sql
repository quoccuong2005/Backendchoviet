-- Migration: Add lookup indexes for permissions table
-- Date: 2026-05-16
-- Purpose: Speed up filter queries by (method, api_path) and (module) in
--          GET /permissions and runtime permission matching in PermissionGuard.

CREATE INDEX `idx_permission_method_path`
  ON `permissions` (`method`, `api_path`);

CREATE INDEX `idx_permission_module`
  ON `permissions` (`module`);
