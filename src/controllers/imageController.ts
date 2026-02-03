import { Request, Response } from 'express';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import { Image } from '../models/Image';

interface ImageOperations {
  crop?: { left: number; top: number; width: number; height: number };
  resize?: { width: number; height: number };
  rotate?: number;
  format?: 'jpeg' | 'png' | 'webp';
  quality?: number;
  backgroundColor?: string;
}

export const processImage = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file uploaded' });
    }

    const ops: ImageOperations = req.body.operations
      ? JSON.parse(req.body.operations)
      : {};

    const originalPath = req.file.path;

    const format: 'jpeg' | 'png' | 'webp' = ops.format || 'jpeg';
    const quality = ops.quality ?? 90;

    const filename = `processed-${Date.now()}-${Math.round(
      Math.random() * 1e9
    )}.${format}`;

    const outputPath = path.join('uploads', filename);
    const absoluteOutputPath = path.join(__dirname, '../../uploads', filename);

    let pipeline = sharp(originalPath, { failOnError: false });

    /* ---------------- ROTATE ---------------- */
    if (typeof ops.rotate === 'number' && ops.rotate !== 0) {
      pipeline = pipeline.rotate(ops.rotate);
    }

    /* ---------------- CROP ---------------- */
    if (ops.crop) {
      pipeline = pipeline.extract({
        left: Math.max(0, Math.round(ops.crop.left)),
        top: Math.max(0, Math.round(ops.crop.top)),
        width: Math.max(1, Math.round(ops.crop.width)),
        height: Math.max(1, Math.round(ops.crop.height)),
      });
    }

    /* ---------------- RESIZE (EXACT SIZE) ---------------- */
    if (ops.resize?.width && ops.resize?.height) {
      pipeline = pipeline.resize({
        width: Math.round(ops.resize.width),
        height: Math.round(ops.resize.height),
        fit: sharp.fit.fill, // forces exact size
        kernel: sharp.kernel.lanczos3,
        withoutEnlargement: false,
      });
    }

    /* ---------------- BACKGROUND / FLATTEN ---------------- */
    if (
      ops.backgroundColor &&
      ops.backgroundColor !== 'transparent' &&
      format !== 'png'
    ) {
      pipeline = pipeline.flatten({
        background: ops.backgroundColor,
      });
    }

    /* ---------------- FORMAT & QUALITY ---------------- */
    if (format === 'jpeg') {
      pipeline = pipeline.jpeg({
        quality,
        mozjpeg: true,
      });
    } else if (format === 'png') {
      pipeline = pipeline.png({
        compressionLevel: 9,
        adaptiveFiltering: true,
      });
    } else if (format === 'webp') {
      pipeline = pipeline.webp({
        quality,
      });
    }

    /* ---------------- WRITE FILE ---------------- */
    await pipeline.toFile(absoluteOutputPath);

    const stats = fs.statSync(absoluteOutputPath);

    /* ---------------- SAVE DB (OPTIONAL) ---------------- */
    let savedImage = null;
    if (mongoose.connection.readyState === 1) {
      savedImage = await Image.create({
        filename,
        originalName: req.file.originalname,
        path: outputPath,
        mimeType: `image/${format}`,
        size: stats.size,
      });
    }

    /* ---------------- CLEANUP TEMP UPLOAD ---------------- */
    fs.unlinkSync(originalPath);

    const serverUrl = `${req.protocol}://${req.get('host')}`;
    const fileUrl = `${serverUrl}/${outputPath.replace(/\\/g, '/')}`;

    return res.status(200).json({
      success: true,
      url: fileUrl,
      meta: {
        format,
        quality,
        size: stats.size,
      },
      details: savedImage,
    });
  } catch (error) {
    console.error('Image processing error:', error);

    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    return res.status(500).json({
      message: 'Image processing failed',
      error: (error as Error).message,
    });
  }
};
