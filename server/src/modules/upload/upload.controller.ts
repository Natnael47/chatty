import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { join } from 'path';
import type { UploadedFile as UploadedFileType } from './upload.service';
import { UploadService } from './upload.service';

@ApiTags('Upload')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('single')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload a single file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'File to upload (max 10MB)',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'File uploaded successfully' })
  @ApiResponse({ status: 400, description: 'Invalid file type or size' })
  uploadSingle(@UploadedFile() file: Express.Multer.File): UploadedFileType {
    return this.uploadService.saveFile(file);
  }

  @Post('multiple')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FilesInterceptor('files', 5))
  @ApiOperation({ summary: 'Upload multiple files (max 5)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
          description: 'Files to upload (max 5, 10MB each)',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Files uploaded successfully' })
  uploadMultiple(
    @UploadedFiles() files: Express.Multer.File[],
  ): UploadedFileType[] {
    return this.uploadService.saveFiles(files);
  }

  @Get(':filename')
  @ApiOperation({ summary: 'Get/download a file' })
  @ApiParam({ name: 'filename', description: 'Filename to retrieve' })
  @ApiResponse({ status: 200, description: 'File retrieved' })
  @ApiResponse({ status: 404, description: 'File not found' })
  getFile(@Param('filename') filename: string, @Res() res: Response): void {
    const file = this.uploadService.getFile(filename);
    res.setHeader('Content-Type', file.mimetype);
    res.setHeader('Content-Length', file.size);
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.sendFile(join(process.cwd(), file.path));
  }

  @Delete(':filename')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a file' })
  @ApiParam({ name: 'filename', description: 'Filename to delete' })
  @ApiResponse({ status: 204, description: 'File deleted' })
  @ApiResponse({ status: 404, description: 'File not found' })
  deleteFile(@Param('filename') filename: string): void {
    this.uploadService.deleteFile(filename);
  }

  @Get()
  @ApiOperation({ summary: 'List files in a folder' })
  @ApiQuery({
    name: 'folder',
    required: false,
    description: 'Folder name (images, videos, documents)',
    enum: ['images', 'videos', 'documents'],
  })
  @ApiResponse({ status: 200, description: 'List of files' })
  listFiles(
    @Query('folder') folder?: string,
  ): ReturnType<UploadService['listFiles']> {
    return this.uploadService.listFiles(folder);
  }

  @Get('stats/storage')
  @ApiOperation({ summary: 'Get storage statistics' })
  @ApiResponse({ status: 200, description: 'Storage statistics' })
  getStorageStats(): ReturnType<UploadService['getStorageStats']> {
    return this.uploadService.getStorageStats();
  }
}
