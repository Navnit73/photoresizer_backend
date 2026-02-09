import mongoose, { Schema, Document } from 'mongoose';

export interface IBlog extends Document {
  slug: string;
  title: string;
  category: string;
  metaTitle: string;
  metaDescription: string;
  lastUpdated: string;
  specifications: {
    dimensions: string;
    fileSize: string;
    format: string;
  };
  content: string;
  faq: {
    question: string;
    answer: string;
  }[];
  relatedLinks: {
    title: string;
    path: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const BlogSchema: Schema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    metaTitle: {
      type: String,
      required: true,
      trim: true,
    },
    metaDescription: {
      type: String,
      required: true,
      trim: true,
    },
    lastUpdated: {
      type: String,
      default: () => {
        const date = new Date();
        return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      },
    },
    specifications: {
      dimensions: { type: String, required: true },
      fileSize: { type: String, required: true },
      format: { type: String, required: true },
    },
    content: {
      type: String,
      required: true,
    },
    faq: [
      {
        question: { type: String, required: true },
        answer: { type: String, required: true },
      },
    ],
    relatedLinks: [
      {
        title: { type: String, required: true },
        path: { type: String, required: true },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Index for faster slug lookups
// Index for faster slug lookups
// BlogSchema.index({ slug: 1 }); // Removed to avoid duplicate index warning
BlogSchema.index({ category: 1 });

export default mongoose.model<IBlog>('Blog', BlogSchema);
