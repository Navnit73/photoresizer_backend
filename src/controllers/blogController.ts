import { Request, Response } from 'express';
import Blog from '../models/Blog';
import { AuthRequest } from '../middleware/authMiddleware';

// @desc    Get all blogs
// @route   GET /api/blogs
// @access  Public
export const getBlogs = async (req: Request, res: Response) => {
  try {
    const { category } = req.query;
    
    const filter: any = {};
    if (category && category !== 'All') {
      filter.category = category;
    }

    const blogs = await Blog.find(filter)
      .select('-content') // Exclude content for list view (it's large)
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: blogs.length,
      blogs,
    });
  } catch (error) {
    console.error('Get blogs error:', error);
    res.status(500).json({ message: 'Server error fetching blogs' });
  }
};

// @desc    Get single blog by slug
// @route   GET /api/blogs/:slug
// @access  Public
export const getBlogBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;

    const blog = await Blog.findOne({ slug });

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    res.json({
      success: true,
      blog,
    });
  } catch (error) {
    console.error('Get blog error:', error);
    res.status(500).json({ message: 'Server error fetching blog' });
  }
};

// @desc    Create new blog
// @route   POST /api/blogs
// @access  Private (Admin only)
export const createBlog = async (req: AuthRequest, res: Response) => {
  try {
    const {
      slug,
      title,
      category,
      metaTitle,
      metaDescription,
      specifications,
      content,
      faq,
      relatedLinks,
    } = req.body;

    // Validate required fields
    if (!slug || !title || !category || !content) {
      return res.status(400).json({ 
        message: 'Please provide slug, title, category, and content' 
      });
    }

    // Check if slug already exists
    const existingBlog = await Blog.findOne({ slug });
    if (existingBlog) {
      return res.status(400).json({ message: 'Blog with this slug already exists' });
    }

    const blog = await Blog.create({
      slug,
      title,
      category,
      metaTitle: metaTitle || title,
      metaDescription: metaDescription || '',
      specifications: specifications || { dimensions: '', fileSize: '', format: '' },
      content,
      faq: faq || [],
      relatedLinks: relatedLinks || [],
    });

    res.status(201).json({
      success: true,
      blog,
    });
  } catch (error) {
    console.error('Create blog error:', error);
    res.status(500).json({ message: 'Server error creating blog' });
  }
};

// @desc    Update blog
// @route   PUT /api/blogs/:slug
// @access  Private (Admin only)
export const updateBlog = async (req: AuthRequest, res: Response) => {
  try {
    const { slug } = req.params;
    const updateData = req.body;

    // Remove _id if present to avoid conflicts
    delete updateData._id;

    // Update lastUpdated
    updateData.lastUpdated = new Date().toLocaleDateString('en-US', { 
      month: 'long', 
      year: 'numeric' 
    });

    const blog = await Blog.findOneAndUpdate(
      { slug },
      updateData,
      { new: true, runValidators: true }
    );

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    res.json({
      success: true,
      blog,
    });
  } catch (error) {
    console.error('Update blog error:', error);
    res.status(500).json({ message: 'Server error updating blog' });
  }
};

// @desc    Delete blog
// @route   DELETE /api/blogs/:slug
// @access  Private (Admin only)
export const deleteBlog = async (req: AuthRequest, res: Response) => {
  try {
    const { slug } = req.params;

    const blog = await Blog.findOneAndDelete({ slug });

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    res.json({
      success: true,
      message: 'Blog deleted successfully',
    });
  } catch (error) {
    console.error('Delete blog error:', error);
    res.status(500).json({ message: 'Server error deleting blog' });
  }
};

// @desc    Seed blogs from static data (for migration)
// @route   POST /api/blogs/seed
// @access  Private (Admin only)
export const seedBlogs = async (req: AuthRequest, res: Response) => {
  try {
    const { blogs } = req.body;

    if (!blogs || !Array.isArray(blogs)) {
      return res.status(400).json({ message: 'Please provide blogs array' });
    }

    let created = 0;
    let skipped = 0;

    for (const blogData of blogs) {
      const existing = await Blog.findOne({ slug: blogData.slug });
      if (existing) {
        skipped++;
        continue;
      }

      await Blog.create(blogData);
      created++;
    }

    res.json({
      success: true,
      message: `Seeded ${created} blogs, skipped ${skipped} existing`,
      created,
      skipped,
    });
  } catch (error) {
    console.error('Seed blogs error:', error);
    res.status(500).json({ message: 'Server error seeding blogs' });
  }
};
