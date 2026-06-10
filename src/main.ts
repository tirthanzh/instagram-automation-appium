process.loadEnvFile();
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AppProduce } from './app.produce';
import * as minimist from 'minimist';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

console.log(process.env);

async function bootstrap() {
  const args = minimist(process.argv.slice(2));
  const mode = (args.mode as string) || process.env.MODE;

  const app = await NestFactory.create(AppModule.forRoot({ mode }));

  const configService: ConfigService = app.get<ConfigService>(ConfigService);

  if (mode === 'api' || !mode) {
    app.setGlobalPrefix(configService.getOrThrow<string>('APP_PATH'));
    SwaggerModule.setup(
      configService.getOrThrow<string>('APP_PATH_DOCS'),
      app,
      SwaggerModule.createDocument(
        app,
        new DocumentBuilder()
          .setTitle(configService.getOrThrow<string>('APP_TITLE'))
          .setDescription(configService.getOrThrow<string>('APP_DESCRIPTION'))
          .setVersion(configService.getOrThrow<string>('APP_VERSION'))
          .addApiKey(
            { type: 'apiKey', name: 'x-api-key', in: 'header' },
            'api-key',
          )
          .build(),
      ),
    );
  }

  switch (mode as string) {
    case 'consumer':
      await app.init();
      await app.startAllMicroservices();
      break;
    case 'producer':
      const appProduce = app.get(AppProduce, { strict: false });
      await appProduce.main();
      await app.close();
      break;
    case 'api':
      await app.listen(configService.getOrThrow<string>('APP_PORT') || 3000);
      Logger.log(
        `HTTP server running on port ${configService.getOrThrow<string>('APP_PORT') || 3000}`,
      );
      break;
    default:
      Logger.log('no mode selected');
      await app.close();
      break;
  }

  const gracefulShutdown = async (signal: string) => {
    Logger.log(`${signal} received, closing app gracefully...`);
    try {
      await app.close();
      Logger.log('App closed successfully');
      process.exit(0);
    } catch (error) {
      console.error('Error during shutdown:', error);
      process.exit(1);
    }
  };

  process.on('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });
}
void bootstrap();
