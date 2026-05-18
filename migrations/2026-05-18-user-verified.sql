ALTER TABLE `User`
  ADD COLUMN `is_verified` TINYINT(1) NOT NULL DEFAULT 0 AFTER `is_change`;

UPDATE `User`
SET `is_verified` = 1
WHERE `is_deleted` = 0;
