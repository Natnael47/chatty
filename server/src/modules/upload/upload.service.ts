import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync, readdirSync, statSync, unlinkSync } from 'fs';
import { extname, join } from 'path';

export interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  destination: string;
  filename: string;
  path: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
}

export interface FileListResult {
  files: {
    filename: string;
    url: string;
    size: number;
    mimetype: string;
    createdAt: Date;
  }[];
  total: number;
  folder: string;
}

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly uploadDir: string;
  private readonly baseUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.uploadDir =
      this.configService.get<string>('UPLOAD_DIR') ?? './uploads';
    const port = this.configService.get<number>('PORT') ?? 3000;
    this.baseUrl = `http://localhost:${port}/uploads`;
  }

  saveFile(file: Express.Multer.File): UploadedFile {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const fileUrl = this.getFileUrl(file);
    const thumbnailUrl = this.getThumbnailUrl(file);

    const savedFile: UploadedFile = {
      fieldname: file.fieldname,
      originalname: file.originalname,
      encoding: file.encoding,
      mimetype: file.mimetype,
      destination: file.destination,
      filename: file.filename,
      path: file.path,
      size: file.size,
      url: fileUrl,
      thumbnailUrl,
    };

    this.logger.log(
      `📁 File saved: ${file.filename} (${this.formatSize(file.size)})`,
    );
    return savedFile;
  }

  saveFiles(files: Express.Multer.File[]): UploadedFile[] {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    return files.map((file) => this.saveFile(file));
  }

  getFile(filename: string): {
    path: string;
    mimetype: string;
    size: number;
  } {
    const folders = ['images', 'videos', 'documents'];
    let filePath = '';

    for (const folder of folders) {
      const possiblePath = join(this.uploadDir, folder, filename);
      if (existsSync(possiblePath)) {
        filePath = possiblePath;
        break;
      }
    }

    if (!filePath) {
      throw new NotFoundException(`File "${filename}" not found`);
    }

    const stats = statSync(filePath);
    const mimetype = this.getMimeType(filename);

    return {
      path: filePath,
      mimetype,
      size: stats.size,
    };
  }

  deleteFile(filename: string): void {
    const folders = ['images', 'videos', 'documents'];
    let deleted = false;

    for (const folder of folders) {
      const filePath = join(this.uploadDir, folder, filename);
      if (existsSync(filePath)) {
        unlinkSync(filePath);
        deleted = true;
        this.logger.log(`🗑️ File deleted: ${filename}`);
        break;
      }
    }

    if (!deleted) {
      throw new NotFoundException(`File "${filename}" not found`);
    }
  }

  listFiles(folder = 'images'): FileListResult {
    const folderPath = join(this.uploadDir, folder);

    if (!existsSync(folderPath)) {
      return { files: [], total: 0, folder };
    }

    const files = readdirSync(folderPath)
      .filter((filename) => {
        const filePath = join(folderPath, filename);
        return existsSync(filePath);
      })
      .map((filename) => {
        const filePath = join(folderPath, filename);
        const stats = statSync(filePath);
        return {
          filename,
          url: `${this.baseUrl}/${folder}/${filename}`,
          size: stats.size,
          mimetype: this.getMimeType(filename),
          createdAt: stats.birthtime,
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return {
      files,
      total: files.length,
      folder,
    };
  }

  getStorageStats(): {
    totalFiles: number;
    totalSize: number;
    byFolder: Record<string, { count: number; size: number }>;
  } {
    const folders = ['images', 'videos', 'documents'];
    const byFolder: Record<string, { count: number; size: number }> = {};
    let totalFiles = 0;
    let totalSize = 0;

    for (const folder of folders) {
      const folderPath = join(this.uploadDir, folder);
      let folderFiles = 0;
      let folderSize = 0;

      if (existsSync(folderPath)) {
        const files = readdirSync(folderPath);
        for (const filename of files) {
          const filePath = join(folderPath, filename);
          if (existsSync(filePath)) {
            const stats = statSync(filePath);
            folderFiles++;
            folderSize += stats.size;
          }
        }
      }

      byFolder[folder] = { count: folderFiles, size: folderSize };
      totalFiles += folderFiles;
      totalSize += folderSize;
    }

    return { totalFiles, totalSize, byFolder };
  }

  private getFileUrl(file: Express.Multer.File): string {
    const relativePath = file.path
      .replace(/\\/g, '/')
      .replace(this.uploadDir.replace(/\\/g, '/'), '')
      .replace(/^\//, '');
    return `${this.baseUrl}/${relativePath}`;
  }

  private getThumbnailUrl(file: Express.Multer.File): string | undefined {
    const imageMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const videoMimes = ['video/mp4', 'video/webm'];

    if (imageMimes.includes(file.mimetype)) {
      return this.getFileUrl(file);
    }

    if (videoMimes.includes(file.mimetype)) {
      return this.getFileUrl(file).replace(/\.\w+$/, '_thumb.jpg');
    }

    return undefined;
  }

  private getMimeType(filename: string): string {
    const ext = extname(filename).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx':
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.txt': 'text/plain',
    };
    return mimeMap[ext] ?? 'application/octet-stream';
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024)
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }
}