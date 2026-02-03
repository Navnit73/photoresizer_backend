import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/photo-studio', {
      serverSelectionTimeoutMS: 5000 // Fail fast
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.warn(`MongoDB Connection Failed: ${(error as Error).message}`);
    console.warn('⚠️ WARNING: Running in NO-DATABASE mode. Data will not be saved persistently.');
    // We won't exit process, just let it run.
    // Models wrappers will need to handle this or we just accept 'save' fails?
    // Actually Mongoose throws if not connected. 
    // We can't easily mock Mongoose models on the fly without a library.
    // BUT we can just wrap the specific save calls in the controller.
  }
};
