import { Nack, RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { Injectable, Logger } from '@nestjs/common';
import { Action } from './types/action.type';
import { BaseService } from './core/base.service';

@Injectable()
export class AppService extends BaseService {
  @RabbitSubscribe({
    exchange: process.env.RABBITMQ_EXCHANGE, // || 'appium.instagram',
    routingKey: process.env.RABBITMQ_ROUTING_KEY, // || 'appium.instagram.action',
    queue: process.env.RABBITMQ_QUEUE, // || 'appium-instagram-action',
    queueOptions: {
      arguments: {
        'x-max-priority': 10,
      },
    },
  })
  async handler({ action, params }: { action: Action; params: any; }) {
    Logger.log(`process action: ${action} params: ${JSON.stringify(params)}`);
    if (!params) return;
    try {
      switch (action) {
        case Action.REFRESH:
          return await this.refresh(params);
        case Action.OPEN_PROFILE:
          return await this.openProfile(params);
        case Action.OPEN_EXPLORE:
          return await this.openExplore(params);
        case Action.OPEN_REELS:
          return await this.openReels(params);
        case Action.SEARCH_POST:
          return await this.searchPost(params);
        case Action.CREATE_POST:
          return await this.createPost(params);
        case Action.CREATE_STORY:
          return await this.createStory(params);
        case Action.GET_COMMENT:
          return await this.getComment(params);
        case Action.OPEN_POST:
          return await this.openPost(params);
        default:
          Logger.log('action not found !!');
          return;
      }
    } catch (err) {
      Logger.error(err);
      Logger.log(`release action: ${action} params: ${JSON.stringify(params)}`);
      return new Nack(true);
    } finally {
      Logger.log(
        `done process action: ${action} params: ${JSON.stringify(params)}`,
      );
    }
  }
}

// example job
//
// refresh
// {"action": "refresh", "params": {"scroll": 0}}
//
// open profile
// {"action": "open profile", "params": {"scroll": 0}}
//
// open explore
// {"action": "open explore", "params": {"scroll": 0}}
//
// open reels
// {"action": "pen reels", "params": {"scroll": 0}}
//
// search post
// {"action": "search post", "params": {"scroll": 0, "keyword": ""}}
//
// create post
// {"action": "create post", "params": {"caption": "", "image": "base64"}}
//
// create story
// {"action": "create story", "params": {"caption": {"text": "", "position": "top-left|top-right|bottom-left|bottom-right|center"}, "image": "base64"}}
//
// get comment
// {"action": "get comment", "params": {"link": "", "scroll": 0}}
//
// open post
// {"action": "open post", "params": {"link": "https://www.instagram.com/p/DO-JcqKkeoz"}}
