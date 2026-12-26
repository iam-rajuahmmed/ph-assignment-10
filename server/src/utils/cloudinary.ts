import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const isCloudinaryConfigured = (): boolean => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET &&
      !process.env.CLOUDINARY_CLOUD_NAME.startsWith('your_')
  );
};

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(new Error('Invalid file type. Only JPEG, PNG, WEBP, and GIF images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export async function uploadImageBuffer(
  buffer: Buffer,
  mimetype: string,
  folder = 'ecopulse'
): Promise<{ url: string; provider: 'cloudinary' | 'local' }> {
  if (isCloudinaryConfigured()) {
    const base64 = buffer.toString('base64');
    const dataUri = `data:${mimetype};base64,${base64}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      folder,
      resource_type: 'image',
    });
    return { url: result.secure_url, provider: 'cloudinary' };
  }

  // Fallback local storage for development when Cloudinary credentials are not set
  const uploadsDir = path.join(process.cwd(), 'uploads', folder);
  fs.mkdirSync(uploadsDir, { recursive: true });
  const ext = mimetype.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`;
  const filePath = path.join(uploadsDir, filename);
  fs.writeFileSync(filePath, buffer);

  const serverBase =
    process.env.BACKEND_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`;
  return {
    url: `${serverBase}/uploads/${folder}/${filename}`,
    provider: 'local',
  };
}
