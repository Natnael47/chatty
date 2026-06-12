import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseProvider } from './database.provider';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const uri = configService.get<string>('database.uri') as string;
        return {
          uri,
          connectionFactory: (connection) => {
            connection.on('connected', () => {
              // Connection successful - using Logger instead of console.log
            });
            connection.on('error', (err: Error) => {
              console.error('❌ MongoDB connection error:', err.message);
            });
            connection.on('disconnected', () => {
              console.warn('⚠️ MongoDB disconnected');
            });
            return connection;
          },
          retryAttempts: 3,
          retryDelay: 3000,
        };
      },
    }),
  ],
  providers: [DatabaseProvider],
  exports: [MongooseModule, DatabaseProvider],
})
export class DatabaseModule {}
