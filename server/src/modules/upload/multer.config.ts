import { Injectable, BadRequestException } from '@nestjs/common';
import {
  MulterModuleOptions,
  MulterOptionsFactory,
} from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { existsSync, mkdirSync } from 'fs';

@Injectable()
export class MulterConfigService implements MulterOptionsFactory {
  constructor(private readonly configService: ConfigService) {}

  createMulterOptions(): MulterModuleOptions {
    const uploadDir =
      this.configService.get<string>('UPLOAD_DIR') ?? './uploads';
    const maxFileSize =
      this.configService.get<number>('MAX_FILE_SIZE') ?? 10485760; // 10MB
    const allowedTypes =
      this.configService.get<string>('ALLOWED_FILE_TYPES') ??
      'jpg,jpeg,png,gif,mp4,pdf,doc,docx';

    const allowedMimeTypes: Record<string, string[]> = {
      image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      video: ['video/mp4', 'video/webm', 'video/quicktime'],
      document: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
      ],
    };

    const allAllowedMimes = [
      ...allowedMimeTypes.image,
      ...allowedMimeTypes.video,
      ...allowedMimeTypes.document,
    ];

    return {
      storage: diskStorage({
        destination: (
          _req: unknown,
          file: Express.Multer.File,
          cb: (error: Error | null, destination: string) => void,
        ) => {
          let subFolder = 'documents';
          if (allowedMimeTypes.image.includes(file.mimetype)) {
            subFolder = 'images';
          } else if (allowedMimeTypes.video.includes(file.mimetype)) {
            subFolder = 'videos';
          }

          const uploadPath = join(uploadDir, subFolder);

          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath, { recursive: true });
          }

          cb(null, uploadPath);
        },
        filename: (
          _req: unknown,
          file: Express.Multer.File,
          cb: (error: Error | null, filename: string) => void,
        ) => {
          const uniqueId = uuidv4();
          const fileExt = extname(file.originalname).toLowerCase();
          const sanitizedName = file.originalname
            .replace(fileExt, '')
            .replace(/[^a-zA-Z0-9_-]/g, '_')
            .substring(0, 50);
          cb(null, `${sanitizedName}-${uniqueId}${fileExt}`);
        },
      }),
      fileFilter: (
        _req: unknown,
        file: Express.Multer.File,
        cb: (error: Error | null, acceptFile: boolean) => void,
      ) => {
        if (allAllowedMimes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              `File type "${file.mimetype}" is not allowed. Allowed types: ${allowedTypes}`,
            ),
            false,
          );
        }
      },
      limits: {
        fileSize: maxFileSize,
        files: 5,
      },
    };
  }
}