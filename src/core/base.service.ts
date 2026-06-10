import { HttpService } from '@nestjs/axios';
import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppiumService } from 'src/common/appium.service';
import { Position } from 'src/types/action.type';
import { KeyCode } from 'src/types/keycode.type';

@Injectable()
export class BaseService implements OnModuleInit, OnModuleDestroy {
  private readonly SESSION_KEEPALIVE_INTERVAL = 6000;
  private sessionKeepAliveInterval: NodeJS.Timeout;

  @Inject(AppiumService)
  private readonly appiumService: AppiumService;

  @Inject(ConfigService)
  private readonly configService: ConfigService;

  @Inject(HttpService)
  private readonly httpService: HttpService;

  async onModuleInit() {
    await this.initializeSession();
    this.startSessionKeepAlive();
  }

  async onModuleDestroy() {
    if (this.sessionKeepAliveInterval) {
      clearInterval(this.sessionKeepAliveInterval);
    }
  }

  private async initializeSession() {
    await this.appiumService.createBrowser({
      platformName: 'Android',
      'appium:noReset': true,
      'appium:label': this.configService.getOrThrow<string>(
        'APPIUM_DEVICE_LABEL',
      ),
      'appium:newCommandTimeout': 300,
      'appium:sessionOverride': true,
      'appium:keepAliveTime': 600,
      'appium:udid': 'R9CW700S3GV',
    } as any);
  }

  private async restartFrida() {
    const cap = this.appiumService.browser.capabilities;

    await this.httpService.axiosRef.post(
      cap['adbServiceUrl'] + '/api/v1/frida/start',
      {
        scriptPath: cap['scriptPath'],
        applicationTarget:
          this.configService.getOrThrow<string>('APPIUM_APP_PACKAGE'),
        device: cap['udid'],
        timeout: 1,
      },
      {
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  private startSessionKeepAlive(): void {
    this.sessionKeepAliveInterval = setInterval(async () => {
      try {
        const cap = await this.appiumService.isSessionAlive();
        if (cap) {
          if (
            (await this.appiumService.browser.getCurrentPackage()) !==
            this.configService.getOrThrow<string>('APPIUM_APP_PACKAGE')
          ) {
            await this.restartFrida();
          }
          Logger.log('Session keep-alive ping sent');
        } else {
          Logger.warn('Session detected as dead, attempting to recreate...');
          await this.recreateSession();
        }
      } catch (error) {
        Logger.error('Keep-alive failed:', error);
        await this.recreateSession();
      }
    }, this.SESSION_KEEPALIVE_INTERVAL);
  }

  private async recreateSession(): Promise<void> {
    try {
      Logger.log('Recreating Appium session...');
      try {
        // await this.appiumService.browser.deleteSession();
      } catch (error) { }

      await this.initializeSession();
      Logger.log('Session successfully recreated');
    } catch (error) {
      Logger.error('Failed to recreate session:', error);
      throw error;
    }
  }

  private async randomDelay(min: number, max: number): Promise<void> {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  private async scrollDown(duration: number = 500) {
    const { width, height } = await this.appiumService.browser.getWindowSize();

    const startX = width / 2;
    const startY = height * 0.8;
    const endY = height * 0.2;

    await this.appiumService.scroll(
      { x: startX, y: startY },
      { x: startX, y: endY },
      duration,
    );

    return;
  }

  private async uploadImage(image: string) {
    const devicePath = '/sdcard/Download/temp_post.jpg';
    await this.appiumService.browser.pushFile(devicePath, image);

    await this.appiumService.browser.execute('mobile: shell', {
      command:
        'am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:/' +
        devicePath,
    });
  }

  protected async refresh({ scroll }: { scroll: number; }): Promise<void> {
    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/feed_tab"]')
      .click();
    await this.randomDelay(500, 2000);

    for (let index = 0;index < scroll;index++) {
      await this.scrollDown(1000);
      await this.randomDelay(500, 2000);
    }

    return;
  }

  protected async openProfile(
    { scroll }: { scroll: number; } = { scroll: 10 },
  ): Promise<void> {
    await this.appiumService.browser
      .$(
        '//*[@resource-id="com.instagram.android:id/row_feed_photo_profile_name"]',
      )
      .click();
    await this.randomDelay(500, 2000);

    for (let index = 0;index < scroll;index++) {
      await this.scrollDown(1000);
      await this.randomDelay(500, 2000);
    }

    await this.appiumService.browser.sendKeyEvent(KeyCode.KEYCODE_BACK);

    return;
  }

  protected async searchPost({
    keyword,
    scroll,
  }: {
    keyword: string;
    scroll: number;
  }): Promise<void> {
    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/search_tab"]')
      .click();

    await this.randomDelay(500, 2000);

    const searchBar = this.appiumService.browser.$(
      '//*[@resource-id="com.instagram.android:id/action_bar_search_edit_text"]',
    );

    await this.randomDelay(500, 2000);

    await searchBar.click();
    await this.randomDelay(500, 2000);

    await searchBar.sendKeys([keyword]);
    await this.randomDelay(500, 2000);

    for (let index = 0;index < (scroll || 10);index++) {
      await this.scrollDown(1000);
      await this.randomDelay(500, 2000);
    }

    await searchBar.sendKeyEvent(KeyCode.KEYCODE_ENTER);

    return;
  }

  protected async openExplore({ scroll }: { scroll: number; }): Promise<void> {
    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/search_tab"]')
      .click();
    await this.randomDelay(2000, 3000);

    for (let index = 0;index < (scroll || 10);index++) {
      await this.scrollDown(1000);

      const posts = this.appiumService.browser.$$(
        '//*[@resource-id="com.instagram.android:id/image_button"]',
      );

      await posts[Math.floor(Math.random() * (await posts.length))].click();

      await this.randomDelay(2000, 4000);
      if (Math.random() * 100 > 65) {
        await this.appiumService.browser
          .$(
            '//*[@resource-id="com.instagram.android:id/row_feed_button_like"]',
          )
          .click();
      }

      await this.randomDelay(500, 1000);

      if (Math.random() * 100 > 30) {
        await this.appiumService.browser
          .$('//*[@content-desc="Komentar"]')
          .click();
        try {
          const commentSection = this.appiumService.browser.$(
            '//*[@resource-id="com.instagram.android:id/layout_comment_thread_edittext"]',
          );
          await commentSection.click();
          await commentSection.sendKeys(['🔥']);
          await this.randomDelay(500, 1000);
          await this.appiumService.browser
            .$(
              '//*[@resource-id="com.instagram.android:id/layout_comment_thread_post_button_icon"]',
            )
            .click();
        } catch (err) { }

        await this.appiumService.browser.sendKeyEvent(KeyCode.KEYCODE_BACK);
        await this.appiumService.browser.sendKeyEvent(KeyCode.KEYCODE_BACK);
        await this.appiumService.browser.sendKeyEvent(KeyCode.KEYCODE_BACK);
      }
    }

    await this.appiumService.browser.sendKeyEvent(KeyCode.KEYCODE_BACK);
    return;
  }

  protected async openReels(
    { scroll }: { scroll: number; } = { scroll: 10 },
  ): Promise<void> {
    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/clips_tab"]')
      .click();

    await this.randomDelay(3000, 8000);

    for (let index = 0;index < scroll;index++) {
      await this.scrollDown(1000);
      await this.randomDelay(3000, 15000);
      if (Math.random() * 100 < 65) {
        await this.appiumService.browser
          .$('//*[@resource-id="com.instagram.android:id/like_button"]')
          .click();
      }

      await this.randomDelay(500, 1000);

      if (Math.random() * 100 < 30) {
        await this.appiumService.browser
          .$('//*[@content-desc="Komentar"]')
          .click();

        try {
          const commentSection = this.appiumService.browser.$(
            '//*[@resource-id="com.instagram.android:id/layout_comment_thread_edittext"]',
          );
          await commentSection.click();
          await commentSection.sendKeys(['🔥']);
          await this.randomDelay(500, 1000);
          await this.appiumService.browser
            .$(
              '//*[@resource-id="com.instagram.android:id/layout_comment_thread_post_button_icon"]',
            )
            .click();
        } catch (err) { }

        await this.appiumService.browser.sendKeyEvent(KeyCode.KEYCODE_BACK);
        await this.appiumService.browser.sendKeyEvent(KeyCode.KEYCODE_BACK);
      }

      await this.randomDelay(500, 1000);
    }
    await this.appiumService.browser.sendKeyEvent(KeyCode.KEYCODE_BACK);

    return;
  }

  protected async createPost({
    caption,
    image,
    hashtags,
  }: {
    caption: string;
    image: string;
    hashtags: string[];
  }) {
    await this.uploadImage(image);

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/creation_tab"]')
      .click();
    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/next_button_textview"]')
      .click();
    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/creation_next_button"]')
      .click();
    await this.randomDelay(1000, 2000);

    let fullCaption = caption || '';

    if (hashtags && hashtags.length > 0) {
      const hashtagText = hashtags
        .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
        .join(' ');

      fullCaption += `\n\n${hashtagText}`;
    }

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/caption_input_text_view"]')
      .sendKeys([fullCaption]);
    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/share_footer_button"]')
      .click();

    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$(
        '//*[@resource-id="com.instagram.android:id/dial_ar_effect_picker_left_side_button_container"]',
      )
      .click();

    await this.randomDelay(1000, 2000);
  }

  protected async createStory({
    image,
    caption: { position, text },
  }: {
    image: string;
    caption: {
      text: string;
      position:
      | 'top-left'
      | 'top-right'
      | 'bottom-left'
      | 'bottom-right'
      | 'center';
    };
  }) {
    await this.uploadImage(image);

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/creation_tab"]')
      .click();
    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/cam_dest_story"]')
      .click();
    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$(
        '//*[@resource-id="com.instagram.android:id/dial_ar_effect_picker_left_side_button_container"]',
      )
      .click();
    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$(
        '//*[@resource-id="com.instagram.android:id/gallery_grid_item_thumbnail"]',
      )
      .click();
    await this.randomDelay(1000, 2000);

    const { width, height } = await this.appiumService.browser
      .$(
        '//*[@resource-id="com.instagram.android:id/post_capture_interactive_drawable_container_holder"]',
      )
      .getSize();

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/add_text_button"]')
      .click();
    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/text_overlay_edit_text"]')
      .sendKeys([text]);
    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/done_button"]')
      .click();
    await this.randomDelay(1000, 2000);

    const captionSticker = this.appiumService.browser.$(
      '//*[@content-desc="Stiker"]',
    );

    const location = await captionSticker.getLocation();
    const size = await captionSticker.getSize();

    const { x: newX, y: newY } =
      Position[position.replaceAll('-', '_').toUpperCase()];

    await this.appiumService.dragDrop(
      { x: location.x + size.width / 2, y: location.y + size.height / 2 },
      { x: width * newX, y: height * newY },
      1500,
    );

    await this.appiumService.browser
      .$(
        '//*[@resource-id="com.instagram.android:id/story_share_controls_action_bar"]//android.widget.Button[3]',
      )
      .click();
    await this.randomDelay(1000, 2000);

    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/share_story_button"]')
      .click();
    await this.randomDelay(1000, 2000);

    return;
  }

  protected async getComment({
    link,
    scroll,
  }: {
    link: string;
    scroll: number;
  }) {
    //  am start -W -a android.intent.action.VIEW -d "https://www.instagram.com/p/DLCDPKNiWJW/" -n com.instagram.android/com.instagram.url.UrlHandlerLauncherActivity

    await this.appiumService.browser.execute('mobile: shell', {
      command: 'am',
      args: [
        'start',
        '-a',
        'android.intent.action.VIEW',
        '-d',
        link,
        '-n',
        'com.instagram.android/com.instagram.mainactivity.LauncherActivity',
      ],
    });
    await this.appiumService.browser
      .$('//*[@resource-id="com.instagram.android:id/row_feed_button_comment"]')
      .click();

    await this.randomDelay(1000, 2000);
    await this.appiumService.browser.sendKeyEvent(KeyCode.KEYCODE_BACK);

    for (let index = 0;index < scroll;index++) {
      await this.scrollDown(1000);
      await this.randomDelay(500, 2000);
    }
  }

  protected async openPost({ link }: { link: string; }) {
    await this.appiumService.browser.execute('mobile: shell', {
      command: 'am',
      args: [
        'start',
        '-a',
        'android.intent.action.VIEW',
        '-d',
        link,
        '-n',
        'com.instagram.android/com.instagram.mainactivity.LauncherActivity',
      ],
    });
  }
}
