import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AppService } from './app.service';
import { Public } from './common/decorators/public.decorator';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Welcome message' })
  @ApiResponse({
    status: 200,
    description: 'Returns welcome message with docs URL',
    schema: {
      properties: {
        message: { type: 'string', example: 'Welcome to Chatty API! 🚀' },
        docs: { type: 'string', example: '/api/docs' },
      },
    },
  })
  getHello(): { message: string; docs: string } {
    return this.appService.getHello();
  }

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Detailed health check' })
  @ApiResponse({
    status: 200,
    description: 'Returns health status of all services',
  })
  getHealth(): ReturnType<AppService['getHealth']> {
    return this.appService.getHealth();
  }

  @Public()
  @Get('stats')
  @ApiOperation({ summary: 'Server statistics' })
  @ApiResponse({
    status: 200,
    description: 'Returns server statistics',
  })
  getStats(): ReturnType<AppService['getStats']> {
    return this.appService.getStats();
  }
}