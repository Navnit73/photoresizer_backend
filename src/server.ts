import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';

import path from 'path';
import { connectDB } from './config/db';
import { startCleanupJob } from './jobs/cleanup';
import imageRoutes from './routes/imageRoutes';
import fs from 'fs';


console.log("ENV CHECK:", process.env.CLOUDINARY_API_KEY);

connectDB();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        process.env.FRONTEND_URL,
        "http://localhost:8080",
        "https://www.photoresizer.co.in/",
      ];

      // allow requests with no origin (Postman, curl)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    credentials: true,
  })
);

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
