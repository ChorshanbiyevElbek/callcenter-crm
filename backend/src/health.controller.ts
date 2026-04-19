import { Controller, Get } from '@nestjs/common';
import { AsteriskService } from './asterisk/asterisk.service';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  constructor(
    private dataSource: DataSource,
    private asteriskService: AsteriskService,
  ) {}

  @Get()
  async check() {
    const dbHealthy = this.dataSource.isInitialized;
    const asteriskConnected = this.asteriskService.isAmiConnected();

    return {
      status: dbHealthy && asteriskConnected ? 'healthy' : 'degraded',
      timestamp: new Date(),
      services: {
        database: dbHealthy ? 'healthy' : 'unhealthy',
        asterisk: asteriskConnected ? 'healthy' : 'unhealthy',
      },
    };
  }

  @Get('ready')
  async ready() {
    const dbHealthy = this.dataSource.isInitialized;

    return {
      ready: dbHealthy,
      timestamp: new Date(),
    };
  }
}
