import express from 'express';
import {
  getBlogs,
  getBlogBySlug,
  createBlog,
  updateBlog,
  deleteBlog,
  seedBlogs,
} from '../controllers/blogController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

// Public routes
router.get('/', getBlogs);
router.get('/:slug', getBlogBySlug);

// Protected routes (Admin only)
router.post('/', protect, createBlog);
router.put('/:slug', protect, updateBlog);
router.delete('/:slug', protect, deleteBlog);
router.post('/seed', protect, seedBlogs);

export default router;
