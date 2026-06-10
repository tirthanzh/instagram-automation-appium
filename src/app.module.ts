import { DynamicModule, Module, ValidationPipe } from '@nestjs/common';
import { AppService } from './app.service';
import { CommonModule } from './common/common.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RabbitMQModule } from '@golevelup/nestjs-rabbitmq';
import { AppProduce } from './app.produce';
import { AppController } from './app.controller';
import { APP_PIPE } from '@nestjs/core';

@Module({})
export class AppModule {
  static forRoot(options: { mode?: string } = {}): DynamicModule {
    const conditionalProviders: any[] = [];
    const conditionalControllers: any[] = [];

    switch (options.mode) {
      case 'api':
        conditionalControllers.push(AppController);
        break;
      case 'producer':
        conditionalProviders.push(AppProduce);
        break;
      case 'consumer':
        conditionalProviders.push(AppService);
        break;
      default:
        conditionalControllers.push(AppController);
        conditionalProviders.push(AppProduce);
        break;
    }
    return {
      module: AppModule,
      imports: [
        CommonModule,
        RabbitMQModule.forRootAsync({
          useFactory: (configService: ConfigService) => ({
            exchanges: [
              {
                name: configService.getOrThrow<string>('RABBITMQ_EXCHANGE'),
                type: 'topic',
              },
            ],
            uri: configService.getOrThrow<string>('RABBITMQ_URL'),
            connectionInitOptions: { wait: true },
            prefetchCount: 1,
          }),
          inject: [ConfigService],
          imports: [ConfigModule],
        }),
      ],
      controllers: conditionalControllers,
      providers: [
        ...conditionalProviders,
        {
          provide: APP_PIPE,
          useFactory: () =>
            new ValidationPipe({
              whitelist: true,
              forbidNonWhitelisted: true,
            }),
        },
      ],
    };
  }
}
