import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, ConnectionStates } from 'mongoose';

@Injectable()
export class DatabaseProvider implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseProvider.name);

  constructor(@InjectConnection() private readonly connection: Connection) {}

  onModuleInit(): void {
    const stateMap: Record<number, string> = {
      [ConnectionStates.disconnected]: 'Disconnected',
      [ConnectionStates.connected]: 'Connected',
      [ConnectionStates.connecting]: 'Connecting',
      [ConnectionStates.disconnecting]: 'Disconnecting',
    };
    this.logger.log(
      `📦 MongoDB State: ${stateMap[this.connection.readyState] ?? 'Unknown'}`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connection.readyState === ConnectionStates.connected) {
      await this.connection.close();
      this.logger.log('📦 MongoDB connection closed');
    }
  }

  getConnection(): Connection {
    return this.connection;
  }

  isConnected(): boolean {
    return this.connection.readyState === ConnectionStates.connected;
  }
}
