import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';

import path from 'path';
import { connectDB } from './config/db';
import { startCleanupJob } from './jobs/cleanup';
import imageRoutes from './routes/imageRoutes';
import blogRoutes from './routes/blogRoutes';
import authRoutes from './routes/authRoutes';
import fs from 'fs';


console.log("ENV CHECK:", process.env.CLOUDINARY_API_KEY);

connectDB();

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(
  cors({
   origin: (origin, callback) => {
  if (!origin) return callback(null, true);

  if (
    origin === process.env.FRONTEND_URL ||
    origin === "http://localhost:8080" ||
    origin === "http://localhost:5173" ||
    origin === "http://localhost:4000" ||
    origin === "http://localhost:3000" ||
    origin === "https://www.photoresizer.co.in" ||
    origin.endsWith(".vercel.app")
  ) {
    return callback(null, true);
  }

  return callback(new Error("Not allowed by CORS"));
},

    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' })); // Increased limit for blog content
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
app.use('/api/blogs', blogRoutes);
app.use('/api/auth', authRoutes);

// Start Cron Job
startCleanupJob();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
