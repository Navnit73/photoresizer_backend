import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { connectDB } from './config/db';
import { startCleanupJob } from './jobs/cleanup';
import imageRoutes from './routes/imageRoutes';
import fs from 'fs';

dotenv.config();

connectDB();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir);
}

// Serve static files (uploaded images)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/image', imageRoutes);

// Start Cron Job
startCleanupJob();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
