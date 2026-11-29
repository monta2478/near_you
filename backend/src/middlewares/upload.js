import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// Multer memory storage
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: env.NID_MAX_FILE_MB * 1024 * 1024,
    files: 2,
  },
});

export const nidUploadFields = upload.fields([
  { name: 'front', maxCount: 1 },
  { name: 'back', maxCount: 1 },
]);

/**
 * Validates magic bytes of uploaded front and back images
 */
export const validateNidImages = async (req, res, next) => {
  if (!req.files || !req.files.front || !req.files.back) {
    return next(
      new AppError(
        400,
        'VALIDATION_ERROR',
        'Both front and back images of the NID are required'
      )
    );
  }

  const frontFile = req.files.front[0];
  const backFile = req.files.back[0];

  const allowedMimeTypes = ['image/jpeg', 'image/png'];

  try {
    const frontType = await fileTypeFromBuffer(frontFile.buffer);
    if (!frontType || !allowedMimeTypes.includes(frontType.mime)) {
      return next(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          'Front image must be a valid JPEG or PNG image'
        )
      );
    }
    frontFile.detectedMime = frontType.mime;
    frontFile.detectedExt = frontType.ext;

    const backType = await fileTypeFromBuffer(backFile.buffer);
    if (!backType || !allowedMimeTypes.includes(backType.mime)) {
      return next(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          'Back image must be a valid JPEG or PNG image'
        )
      );
    }
    backFile.detectedMime = backType.mime;
    backFile.detectedExt = backType.ext;

    next();
  } catch (err) {
    next(err);
  }
};
