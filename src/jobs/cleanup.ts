import cron from 'node-cron';
import fs from 'fs';
import path from 'path';
import { Image } from '../models/Image';

export const startCleanupJob = () => {
  // Run every hour
  cron.schedule('0 * * * *', async () => {
    console.log('Running cleanup job...');
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    try {
      const oldImages = await Image.find({ createdAt: { $lt: twentyFourHoursAgo } });

      for (const image of oldImages) {
        // Delete file from disk
        const filePath = path.resolve(image.path);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`Deleted file: ${filePath}`);
        }
      }

      // Delete records from DB
      const result = await Image.deleteMany({ createdAt: { $lt: twentyFourHoursAgo } });
      console.log(`Deleted ${result.deletedCount} image records.`);
    } catch (error) {
      console.error('Error during cleanup job:', error);
    }
  });
};
