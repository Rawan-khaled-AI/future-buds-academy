-- CreateTable
CREATE TABLE `EducationStage` (
    `id` VARCHAR(30) NOT NULL,
    `code` VARCHAR(64) NOT NULL,
    `nameAr` VARCHAR(120) NOT NULL,
    `nameEn` VARCHAR(120) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `EducationStage_code_key`(`code`),
    INDEX `EducationStage_active_sortOrder_idx`(`active`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Grade` (
    `id` VARCHAR(30) NOT NULL,
    `stageId` VARCHAR(30) NOT NULL,
    `code` VARCHAR(64) NOT NULL,
    `nameAr` VARCHAR(120) NOT NULL,
    `nameEn` VARCHAR(120) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,

    INDEX `Grade_stageId_active_sortOrder_idx`(`stageId`, `active`, `sortOrder`),
    UNIQUE INDEX `Grade_stageId_code_key`(`stageId`, `code`),
    UNIQUE INDEX `Grade_stageId_id_key`(`stageId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Subject` (
    `id` VARCHAR(30) NOT NULL,
    `code` VARCHAR(64) NOT NULL,
    `nameAr` VARCHAR(120) NOT NULL,
    `nameEn` VARCHAR(120) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `Subject_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Course` (
    `id` VARCHAR(30) NOT NULL,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `price` DECIMAL(12, 2) NULL,
    `currency` CHAR(3) NULL,
    `showPrice` BOOLEAN NOT NULL DEFAULT false,
    `imageId` VARCHAR(30) NULL,
    `ageMin` INTEGER NULL,
    `ageMax` INTEGER NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Course_status_sortOrder_id_idx`(`status`, `sortOrder`, `id`),
    INDEX `Course_imageId_idx`(`imageId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CourseTranslation` (
    `courseId` VARCHAR(30) NOT NULL,
    `locale` ENUM('ar', 'en') NOT NULL,
    `slug` VARCHAR(160) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `description` TEXT NULL,
    `durationText` VARCHAR(250) NULL,
    `scheduleText` VARCHAR(250) NULL,
    `studyModeText` VARCHAR(250) NULL,

    UNIQUE INDEX `CourseTranslation_locale_slug_key`(`locale`, `slug`),
    PRIMARY KEY (`courseId`, `locale`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CourseSubject` (
    `courseId` VARCHAR(30) NOT NULL,
    `subjectId` VARCHAR(30) NOT NULL,

    INDEX `CourseSubject_subjectId_courseId_idx`(`subjectId`, `courseId`),
    PRIMARY KEY (`courseId`, `subjectId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CourseStage` (
    `courseId` VARCHAR(30) NOT NULL,
    `stageId` VARCHAR(30) NOT NULL,

    INDEX `CourseStage_stageId_courseId_idx`(`stageId`, `courseId`),
    PRIMARY KEY (`courseId`, `stageId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CourseGrade` (
    `courseId` VARCHAR(30) NOT NULL,
    `stageId` VARCHAR(30) NOT NULL,
    `gradeId` VARCHAR(30) NOT NULL,

    INDEX `CourseGrade_courseId_stageId_idx`(`courseId`, `stageId`),
    INDEX `CourseGrade_stageId_gradeId_idx`(`stageId`, `gradeId`),
    INDEX `CourseGrade_gradeId_courseId_idx`(`gradeId`, `courseId`),
    PRIMARY KEY (`courseId`, `gradeId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Teacher` (
    `id` VARCHAR(30) NOT NULL,
    `imageId` VARCHAR(30) NULL,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Teacher_status_sortOrder_id_idx`(`status`, `sortOrder`, `id`),
    INDEX `Teacher_imageId_idx`(`imageId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TeacherTranslation` (
    `teacherId` VARCHAR(30) NOT NULL,
    `locale` ENUM('ar', 'en') NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `specialization` VARCHAR(250) NULL,
    `bio` TEXT NULL,
    `qualifications` TEXT NULL,
    `experienceText` VARCHAR(250) NULL,

    PRIMARY KEY (`teacherId`, `locale`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CourseTeacher` (
    `courseId` VARCHAR(30) NOT NULL,
    `teacherId` VARCHAR(30) NOT NULL,

    INDEX `CourseTeacher_teacherId_courseId_idx`(`teacherId`, `courseId`),
    PRIMARY KEY (`courseId`, `teacherId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Testimonial` (
    `id` VARCHAR(30) NOT NULL,
    `approvedFirstName` VARCHAR(100) NULL,
    `permissionConfirmed` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Testimonial_status_sortOrder_id_idx`(`status`, `sortOrder`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TestimonialTranslation` (
    `testimonialId` VARCHAR(30) NOT NULL,
    `locale` ENUM('ar', 'en') NOT NULL,
    `text` TEXT NOT NULL,

    PRIMARY KEY (`testimonialId`, `locale`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PageBlock` (
    `id` VARCHAR(30) NOT NULL,
    `pageKey` VARCHAR(64) NOT NULL,
    `blockKey` VARCHAR(64) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PageBlock_pageKey_enabled_sortOrder_idx`(`pageKey`, `enabled`, `sortOrder`),
    UNIQUE INDEX `PageBlock_pageKey_blockKey_key`(`pageKey`, `blockKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PageBlockTranslation` (
    `blockId` VARCHAR(30) NOT NULL,
    `locale` ENUM('ar', 'en') NOT NULL,
    `heading` VARCHAR(250) NULL,
    `text` TEXT NULL,
    `ctaData` JSON NULL,

    PRIMARY KEY (`blockId`, `locale`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Media` (
    `id` VARCHAR(30) NOT NULL,
    `storageKey` VARCHAR(191) NOT NULL,
    `driver` VARCHAR(32) NOT NULL,
    `mimeType` VARCHAR(80) NOT NULL,
    `bytes` INTEGER NOT NULL,
    `width` INTEGER NOT NULL,
    `height` INTEGER NOT NULL,
    `altAr` VARCHAR(250) NULL,
    `altEn` VARCHAR(250) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Media_storageKey_key`(`storageKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MediaReference` (
    `mediaId` VARCHAR(30) NOT NULL,
    `blockId` VARCHAR(30) NOT NULL,
    `slot` VARCHAR(64) NOT NULL,

    INDEX `MediaReference_mediaId_idx`(`mediaId`),
    PRIMARY KEY (`blockId`, `slot`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Registration` (
    `id` VARCHAR(30) NOT NULL,
    `requestToken` VARCHAR(64) NOT NULL,
    `studentName` VARCHAR(160) NOT NULL,
    `ageYears` INTEGER NULL,
    `ageGroup` VARCHAR(40) NULL,
    `stageId` VARCHAR(30) NOT NULL,
    `gradeId` VARCHAR(30) NULL,
    `guardianName` VARCHAR(160) NULL,
    `guardianPhone` VARCHAR(20) NULL,
    `whatsappPhone` VARCHAR(20) NOT NULL,
    `notes` VARCHAR(1000) NULL,
    `courseId` VARCHAR(30) NULL,
    `stageLabelSnapshot` VARCHAR(120) NOT NULL,
    `gradeLabelSnapshot` VARCHAR(120) NULL,
    `courseLabelSnapshot` VARCHAR(200) NULL,
    `subjectLabelSnapshot` VARCHAR(250) NULL,
    `locale` ENUM('ar', 'en') NOT NULL,
    `consentVersion` VARCHAR(64) NOT NULL,
    `consentActor` ENUM('GUARDIAN', 'ADULT_LEARNER') NOT NULL,
    `consentAt` DATETIME(3) NOT NULL,
    `status` ENUM('NEW', 'CONTACTED') NOT NULL DEFAULT 'NEW',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Registration_requestToken_key`(`requestToken`),
    INDEX `Registration_status_createdAt_id_idx`(`status`, `createdAt`, `id`),
    INDEX `Registration_createdAt_id_idx`(`createdAt`, `id`),
    INDEX `Registration_stageId_idx`(`stageId`),
    INDEX `Registration_stageId_gradeId_idx`(`stageId`, `gradeId`),
    INDEX `Registration_courseId_idx`(`courseId`),
    INDEX `Registration_consentVersion_locale_idx`(`consentVersion`, `locale`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Inquiry` (
    `id` VARCHAR(30) NOT NULL,
    `requestToken` VARCHAR(64) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `topic` VARCHAR(200) NOT NULL,
    `message` TEXT NOT NULL,
    `phone` VARCHAR(20) NULL,
    `whatsappPhone` VARCHAR(20) NULL,
    `locale` ENUM('ar', 'en') NOT NULL,
    `status` ENUM('NEW', 'CONTACTED') NOT NULL DEFAULT 'NEW',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Inquiry_requestToken_key`(`requestToken`),
    INDEX `Inquiry_status_createdAt_id_idx`(`status`, `createdAt`, `id`),
    INDEX `Inquiry_createdAt_id_idx`(`createdAt`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SiteSetting` (
    `key` VARCHAR(64) NOT NULL,
    `value` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SocialLink` (
    `id` VARCHAR(30) NOT NULL,
    `platform` VARCHAR(64) NOT NULL,
    `url` VARCHAR(1024) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `SocialLink_platform_key`(`platform`),
    INDEX `SocialLink_enabled_sortOrder_idx`(`enabled`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MessageTemplate` (
    `id` VARCHAR(30) NOT NULL,
    `purpose` ENUM('PUBLIC_CONTACT', 'REGISTRATION_FOLLOWUP', 'INQUIRY_FOLLOWUP') NOT NULL,
    `locale` ENUM('ar', 'en') NOT NULL,
    `content` TEXT NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MessageTemplate_purpose_locale_key`(`purpose`, `locale`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PrivacyPolicyVersion` (
    `version` VARCHAR(64) NOT NULL,
    `locale` ENUM('ar', 'en') NOT NULL,
    `policyText` TEXT NOT NULL,
    `guardianConsentText` TEXT NOT NULL,
    `adultConsentText` TEXT NULL,
    `publishedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PrivacyPolicyVersion_locale_publishedAt_idx`(`locale`, `publishedAt`),
    PRIMARY KEY (`version`, `locale`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_users` (
    `id` VARCHAR(64) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `emailVerified` BOOLEAN NOT NULL DEFAULT false,
    `image` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `admin_users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_sessions` (
    `id` VARCHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `token` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `ipAddress` VARCHAR(64) NULL,
    `userAgent` TEXT NULL,
    `userId` VARCHAR(64) NOT NULL,

    UNIQUE INDEX `admin_sessions_token_key`(`token`),
    INDEX `admin_sessions_userId_idx`(`userId`),
    INDEX `admin_sessions_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_accounts` (
    `id` VARCHAR(64) NOT NULL,
    `accountId` VARCHAR(191) NOT NULL,
    `providerId` VARCHAR(64) NOT NULL,
    `userId` VARCHAR(64) NOT NULL,
    `accessToken` TEXT NULL,
    `refreshToken` TEXT NULL,
    `idToken` TEXT NULL,
    `accessTokenExpiresAt` DATETIME(3) NULL,
    `refreshTokenExpiresAt` DATETIME(3) NULL,
    `scope` TEXT NULL,
    `password` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `admin_accounts_userId_idx`(`userId`),
    UNIQUE INDEX `admin_accounts_providerId_accountId_key`(`providerId`, `accountId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_verifications` (
    `id` VARCHAR(64) NOT NULL,
    `identifier` VARCHAR(191) NOT NULL,
    `value` TEXT NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `admin_verifications_identifier_idx`(`identifier`),
    INDEX `admin_verifications_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditEvent` (
    `id` VARCHAR(30) NOT NULL,
    `actorId` VARCHAR(64) NOT NULL,
    `action` VARCHAR(64) NOT NULL,
    `entityType` VARCHAR(64) NOT NULL,
    `entityId` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditEvent_actorId_createdAt_idx`(`actorId`, `createdAt`),
    INDEX `AuditEvent_entityType_entityId_createdAt_idx`(`entityType`, `entityId`, `createdAt`),
    INDEX `AuditEvent_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RateLimitBucket` (
    `scope` ENUM('REGISTRATION', 'INQUIRY', 'LOGIN') NOT NULL,
    `keyHash` CHAR(64) NOT NULL,
    `windowStart` DATETIME(3) NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 0,
    `expiresAt` DATETIME(3) NOT NULL,

    INDEX `RateLimitBucket_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`scope`, `keyHash`, `windowStart`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Grade` ADD CONSTRAINT `Grade_stageId_fkey` FOREIGN KEY (`stageId`) REFERENCES `EducationStage`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Course` ADD CONSTRAINT `Course_imageId_fkey` FOREIGN KEY (`imageId`) REFERENCES `Media`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseTranslation` ADD CONSTRAINT `CourseTranslation_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseSubject` ADD CONSTRAINT `CourseSubject_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseSubject` ADD CONSTRAINT `CourseSubject_subjectId_fkey` FOREIGN KEY (`subjectId`) REFERENCES `Subject`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseStage` ADD CONSTRAINT `CourseStage_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseStage` ADD CONSTRAINT `CourseStage_stageId_fkey` FOREIGN KEY (`stageId`) REFERENCES `EducationStage`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseGrade` ADD CONSTRAINT `CourseGrade_courseId_stageId_fkey` FOREIGN KEY (`courseId`, `stageId`) REFERENCES `CourseStage`(`courseId`, `stageId`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `CourseGrade` ADD CONSTRAINT `CourseGrade_stageId_gradeId_fkey` FOREIGN KEY (`stageId`, `gradeId`) REFERENCES `Grade`(`stageId`, `id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `Teacher` ADD CONSTRAINT `Teacher_imageId_fkey` FOREIGN KEY (`imageId`) REFERENCES `Media`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TeacherTranslation` ADD CONSTRAINT `TeacherTranslation_teacherId_fkey` FOREIGN KEY (`teacherId`) REFERENCES `Teacher`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseTeacher` ADD CONSTRAINT `CourseTeacher_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseTeacher` ADD CONSTRAINT `CourseTeacher_teacherId_fkey` FOREIGN KEY (`teacherId`) REFERENCES `Teacher`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TestimonialTranslation` ADD CONSTRAINT `TestimonialTranslation_testimonialId_fkey` FOREIGN KEY (`testimonialId`) REFERENCES `Testimonial`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PageBlockTranslation` ADD CONSTRAINT `PageBlockTranslation_blockId_fkey` FOREIGN KEY (`blockId`) REFERENCES `PageBlock`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MediaReference` ADD CONSTRAINT `MediaReference_mediaId_fkey` FOREIGN KEY (`mediaId`) REFERENCES `Media`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MediaReference` ADD CONSTRAINT `MediaReference_blockId_fkey` FOREIGN KEY (`blockId`) REFERENCES `PageBlock`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Registration` ADD CONSTRAINT `Registration_consentVersion_locale_fkey` FOREIGN KEY (`consentVersion`, `locale`) REFERENCES `PrivacyPolicyVersion`(`version`, `locale`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `Registration` ADD CONSTRAINT `Registration_stageId_fkey` FOREIGN KEY (`stageId`) REFERENCES `EducationStage`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Registration` ADD CONSTRAINT `Registration_stageId_gradeId_fkey` FOREIGN KEY (`stageId`, `gradeId`) REFERENCES `Grade`(`stageId`, `id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `Registration` ADD CONSTRAINT `Registration_courseId_fkey` FOREIGN KEY (`courseId`) REFERENCES `Course`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admin_sessions` ADD CONSTRAINT `admin_sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `admin_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admin_accounts` ADD CONSTRAINT `admin_accounts_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `admin_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditEvent` ADD CONSTRAINT `AuditEvent_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `admin_users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;


-- Additional business invariants; Prisma 7 does not model these MySQL checks.
ALTER TABLE `Registration` ADD CONSTRAINT `registration_age_one`
  CHECK ((`ageYears` IS NOT NULL AND `ageGroup` IS NULL AND `ageYears` >= 4)
      OR (`ageYears` IS NULL AND `ageGroup` IS NOT NULL AND CHAR_LENGTH(TRIM(`ageGroup`)) > 0));

ALTER TABLE `Course` ADD CONSTRAINT `course_price_valid`
  CHECK ((`price` IS NULL OR `price` >= 0)
    AND (`showPrice` = FALSE OR (`price` IS NOT NULL AND `currency` IS NOT NULL AND CHAR_LENGTH(TRIM(`currency`)) = 3)));

ALTER TABLE `Course` ADD CONSTRAINT `course_age_range_valid`
  CHECK ((`ageMin` IS NULL OR `ageMin` >= 0)
    AND (`ageMax` IS NULL OR `ageMax` >= 0)
    AND (`ageMin` IS NULL OR `ageMax` IS NULL OR `ageMin` <= `ageMax`));

ALTER TABLE `Testimonial` ADD CONSTRAINT `testimonial_permission_required`
  CHECK (`status` <> 'PUBLISHED' OR `permissionConfirmed` = TRUE);

ALTER TABLE `Media` ADD CONSTRAINT `media_dimensions_valid`
  CHECK (`bytes` > 0 AND `width` > 0 AND `height` > 0);

ALTER TABLE `RateLimitBucket` ADD CONSTRAINT `ratelimit_window_valid`
  CHECK (`count` >= 0 AND `expiresAt` > `windowStart`);

-- Tokens are opaque, case-sensitive values (no case-insensitive lookup).
ALTER TABLE `admin_sessions` MODIFY COLUMN `token` VARCHAR(191)
  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL;
