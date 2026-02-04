import express from 'express';
import multer from 'multer';
import { processImage } from '../controllers/imageController';

const router = express.Router();

// Use memory storage instead of disk
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

router.post('/process', upload.single('image'), processImage);

export default router;
