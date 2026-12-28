-- Optional testimonial image. Existing testimonials and media remain intact.
ALTER TABLE `Testimonial`
    ADD COLUMN `imageId` VARCHAR(30) NULL,
    ADD INDEX `Testimonial_imageId_idx`(`imageId`),
    ADD CONSTRAINT `Testimonial_imageId_fkey` FOREIGN KEY (`imageId`) REFERENCES `Media`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
