import { Body, Controller, Inject, Logger, Post } from '@nestjs/common';
import {
  GetCommentPostDto,
  GetProfileDto,
  OpenPostDto,
} from './model/job.model';
import { AmqpConnection } from '@golevelup/nestjs-rabbitmq';
import { ConfigService } from '@nestjs/config';
import { Action } from './types/action.type';

@Controller('instagram')
export class AppController {
  @Inject(AmqpConnection)
  private readonly amqpConnection: AmqpConnection;

  @Inject(ConfigService)
  private readonly configService: ConfigService;

  private async sendMessage(message: any, priority: number = 0) {
    const success = await this.amqpConnection.publish(
      this.configService.getOrThrow<string>('RABBITMQ_EXCHANGE'),
      this.configService.getOrThrow<string>('RABBITMQ_ROUTING_KEY'),
      message,
      { priority },
    );
    Logger[success ? 'log' : 'error'](
      `${success ? 'success' : 'failed'} send message ${JSON.stringify(message)}`,
    );
  }

  @Post('comment')
  async getCommentPost(@Body() getCommentDto: GetCommentPostDto): Promise<any> {
    await this.sendMessage(
      {
        action: Action.GET_COMMENT,
        params: {
          link: getCommentDto.link,
          scroll: getCommentDto.scrool,
        },
      },
      getCommentDto.priority,
    );
    return getCommentDto;
  }

  @Post('profile')
  async getProfile(@Body() getCommentDto: GetProfileDto): Promise<any> {
    await this.sendMessage(
      {
        action: Action.GET_COMMENT,
        params: {
          link: getCommentDto.link,
          scroll: getCommentDto.scrool,
        },
      },
      getCommentDto.priority,
    );
    return getCommentDto;
  }

  @Post('post')
  async openPost(@Body() openPostDto: OpenPostDto): Promise<any> {
    await this.sendMessage(
      {
        action: Action.OPEN_POST,
        params: {
          link: openPostDto.link,
        },
      },
      openPostDto.priority,
    );
    return openPostDto;
  }
}
