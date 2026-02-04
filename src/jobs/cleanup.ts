import cron from 'node-cron';
import cloudinary from '../config/cloudinary';
import { Image } from '../models/Image';

export const startCleanupJob = () => {
  // Run every hour
  cron.schedule('0 * * * *', async () => {
    console.log('Running cleanup job...');

    const twentyFourHoursAgo = new Date(
      Date.now() - 24 * 60 * 60 * 1000
    );

    try {
      const oldImages = await Image.find({
        createdAt: { $lt: twentyFourHoursAgo },
      });

      for (const image of oldImages) {
        try {
          if (image.publicId) {
            await cloudinary.uploader.destroy(image.publicId);
            console.log(`Deleted from Cloudinary: ${image.publicId}`);
          }
        } catch (cloudErr) {
          console.error(
            `Failed to delete Cloudinary image: ${image.publicId}`,
            cloudErr
          );
        }
      }

      // Remove DB records
      const result = await Image.deleteMany({
        createdAt: { $lt: twentyFourHoursAgo },
      });

      console.log(
        `Deleted ${result.deletedCount} image records from DB.`
      );
    } catch (error) {
      console.error('Error during cleanup job:', error);
    }
  });
};
