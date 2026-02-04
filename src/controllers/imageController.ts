import { Request, Response } from "express";
import sharp from "sharp";
import fs from "fs";
import mongoose from "mongoose";
import cloudinary from "../config/cloudinary";
import { Image } from "../models/Image";

interface ImageOperations {
  crop?: { left: number; top: number; width: number; height: number };
  resize?: { width: number; height: number };
  rotate?: number;
  format?: "jpeg" | "png" | "webp";
  quality?: number;
  backgroundColor?: string;
}

export const processImage = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file uploaded" });
    }

    // Check for buffer (memory storage) or path (disk storage)
    if (!req.file.buffer && !req.file.path) {
      return res
        .status(400)
        .json({ message: "Invalid file upload configuration" });
    }

    const ops: ImageOperations = req.body.operations
      ? JSON.parse(req.body.operations)
      : {};

    const format: "jpeg" | "png" | "webp" = ops.format || "jpeg";
    const quality = ops.quality ?? 90;

    // Use buffer for memory storage (Vercel) or path for disk storage (local)
    let pipeline = req.file.buffer
      ? sharp(req.file.buffer, { failOnError: false })
      : sharp(req.file.path, { failOnError: false });

    /* ---------------- ROTATE ---------------- */
    if (typeof ops.rotate === "number" && ops.rotate !== 0) {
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

    /* ---------------- RESIZE ---------------- */
    if (ops.resize?.width && ops.resize?.height) {
      pipeline = pipeline.resize({
        width: Math.round(ops.resize.width),
        height: Math.round(ops.resize.height),
        fit: sharp.fit.fill,
        kernel: sharp.kernel.lanczos3,
        withoutEnlargement: false,
      });
    }

    /* ---------------- BACKGROUND / FLATTEN ---------------- */
    if (
      ops.backgroundColor &&
      ops.backgroundColor !== "transparent" &&
      format !== "png"
    ) {
      pipeline = pipeline.flatten({
        background: ops.backgroundColor,
      });
    }

    /* ---------------- FORMAT ---------------- */
    if (format === "jpeg") {
      pipeline = pipeline.jpeg({ quality, mozjpeg: true });
    } else if (format === "png") {
      pipeline = pipeline.png({
        compressionLevel: 9,
        adaptiveFiltering: true,
      });
    } else if (format === "webp") {
      pipeline = pipeline.webp({ quality });
    }

    /* ---------------- PROCESS TO BUFFER ---------------- */
    const buffer = await pipeline.toBuffer();

    /* ---------------- UPLOAD TO CLOUDINARY ---------------- */
    const uploadResult: any = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "photo-studio",
          resource_type: "image",
          format,
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        },
      );
      stream.end(buffer);
    });

    /* ---------------- SAVE DB (OPTIONAL) ---------------- */
    let savedImage = null;

    if (mongoose.connection.readyState === 1) {
      savedImage = await Image.create({
        publicId: uploadResult.public_id,
        originalName: req.file.originalname,
        url: uploadResult.secure_url,
        format: uploadResult.format,
        bytes: uploadResult.bytes,
        width: uploadResult.width,
        height: uploadResult.height,
      });
    }

    /* ---------------- CLEANUP TEMP FILE (disk storage only) ---------------- */
    if (req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    return res.status(200).json({
      success: true,
      url: uploadResult.secure_url,
      meta: {
        format: uploadResult.format,
        size: uploadResult.bytes,
      },
      details: savedImage,
    });
  } catch (error) {
    console.error("Image processing error:", error);

    // Cleanup temp file if using disk storage
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    return res.status(500).json({
      message: "Image processing failed",
      error: (error as Error).message,
    });
  }
};
