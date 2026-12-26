import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import multer from 'multer';

export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    res.status(400).json({
      success: false,
      message:
        err.code === 'LIMIT_FILE_SIZE'
          ? 'File size exceeds 5MB limit.'
          : err.message,
    });
    return;
  }

  if (err instanceof Error) {
    // Handle MongoDB duplicate key errors cleanly
    const mongoErr = err as Error & { code?: number };
    if (mongoErr.code === 11000) {
      res.status(409).json({
        success: false,
        message: 'A record with this unique value already exists.',
      });
      return;
    }

    if (err.message.includes('Invalid file type')) {
      res.status(400).json({
        success: false,
        message: err.message,
      });
      return;
    }

    console.error('Unhandled error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Internal server error',
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
}
