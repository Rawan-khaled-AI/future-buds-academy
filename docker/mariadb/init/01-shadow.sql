-- Executed only when the new local MariaDB volume is initialized.
CREATE DATABASE IF NOT EXISTS future_buds_shadow
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON future_buds_shadow.* TO 'future_buds_app'@'%';
