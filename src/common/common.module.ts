import { Module } from '@nestjs/common';
import { AppiumService } from './appium.service';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HttpModule.register({ global: true }),
  ],
  exports: [AppiumService],
  providers: [AppiumService],
})
export class CommonModule {}
