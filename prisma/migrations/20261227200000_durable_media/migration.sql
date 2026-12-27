-- Additive migration only: original Media and business records are untouched.
CREATE TABLE `MediaPayload` (
    `mediaId` VARCHAR(30) NOT NULL,
    `data` MEDIUMBLOB NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    PRIMARY KEY (`mediaId`),
    CONSTRAINT `MediaPayload_mediaId_fkey` FOREIGN KEY (`mediaId`) REFERENCES `Media`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `media_payload_size` CHECK (OCTET_LENGTH(`data`) BETWEEN 1 AND 614400)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `MediaStorageState` (
    `id` INTEGER NOT NULL,
    `logoId` VARCHAR(30) NULL,
    PRIMARY KEY (`id`),
    INDEX `MediaStorageState_logoId_idx`(`logoId`),
    CONSTRAINT `MediaStorageState_logoId_fkey` FOREIGN KEY (`logoId`) REFERENCES `Media`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `media_storage_singleton` CHECK (`id` = 1)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `MediaStorageState` (`id`, `logoId`) VALUES (1, NULL);
