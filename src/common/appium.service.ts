import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { remote, Browser, attach } from 'webdriverio';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import type { Capabilities } from '@wdio/types';
import { ProtocolCommandResponse } from '@wdio/protocols/build/types';

@Injectable()
export class AppiumService implements OnModuleInit, OnModuleDestroy {
  @Inject(ConfigService)
  private readonly configService!: ConfigService;
  @Inject(HttpService)
  private readonly httpService!: HttpService;

  public browser!: Browser;

  private path!: string;
  private hostname!: string;
  private port!: number;
  private streamHostname!: string;
  private streamPort!: number;

  onModuleInit() {
    this.path = this.configService.getOrThrow<string>('APPIUM_PATH');
    this.hostname = this.configService.getOrThrow<string>('APPIUM_HOSTNAME');
    this.port = Number(this.configService.getOrThrow<number>('APPIUM_PORT'));
    this.streamHostname =
      this.configService.getOrThrow<string>('STREAM_HOSTNAME');
    this.streamPort = Number(
      this.configService.getOrThrow<number>('STREAM_PORT'),
    );
  }

  async isSessionAlive(): Promise<ProtocolCommandResponse | null> {
    try {
      return await this.browser.getSession();
    } catch (err) {
      Logger.error(err);
      return null;
    }
  }

  async activateApp(appId: string) {
    this.browser.activateApp(appId);
  }

  public async getNodeUrl(): Promise<URL> {
    const { data } = await this.httpService.axiosRef.post(
      `http://${this.hostname}:${this.port}/graphql`,
      {
        query: `{ session(id: "${this.browser.sessionId}") { id nodeId nodeUri } }`,
      },
      {
        headers: { 'Content-Type': 'application/json' },
      },
    );

    return new URL(data.data.session.nodeUri);
  }

  async createBrowser(
    capabilities: Capabilities.RequestedStandaloneCapabilities,
  ): Promise<WebdriverIO.Browser> {
    this.browser = await remote({
      path: this.path,
      hostname: this.hostname,
      port: this.port,
      capabilities,
    });

    return this.browser;
  }

  async attachBrowser(sessionId: string): Promise<WebdriverIO.Browser> {
    if (!(this.browser?.sessionId === sessionId) || !this.browser) {
      this.browser = await attach({
        options: {
          path: this.path,
          hostname: this.hostname,
          port: this.port,
        },
        sessionId,
      });
    }

    return this.browser;
  }

  async scroll(
    from: { x: number; y: number },
    to: { x: number; y: number },
    duration?: number,
  ) {
    return await this.browser
      .action('pointer')
      .move({ duration: 0, ...from })
      .down({ button: 0 })
      .move({ duration, ...to })
      .up({ button: 0 })
      .perform();
  }

  async dragDrop(
    from: { x: number; y: number },
    to: { x: number; y: number },
    duration?: number,
  ): Promise<void> {
    return await this.browser
      .action('pointer')
      .move({ duration: 0, ...from })
      .down({ button: 0 })
      .pause(100)
      .move({ duration, ...to })
      .up({ button: 0 })
      .perform();
  }

  async getSessions(): Promise<any[]> {
    return (await this.getDevices()).map(
      (slot: { session: any }) => slot.session,
    );
  }

  async getDevices(): Promise<any[]> {
    return (
      await this.httpService.axiosRef.get(
        `http://${this.hostname}:${this.port}/status`,
      )
    ).data.value.nodes
      .flatMap((node: { slots: any[] }) => node.slots)
      .map((e: any) => {
        const udid = e?.stereotype['appium:udid'];
        return {
          ...e,
          streamUrl: `http://${this.streamHostname}:${this.streamPort}/#!action=stream&udid=${udid}&player=mse&ws=ws%3A%2F%2F${this.streamHostname}%3A${this.streamPort}%2F%3Faction%3Dproxy-adb%26remote%3Dtcp%253A8886%26udid%3D${udid}`,
        };
      });
  }

  async getSessionScreenshot() {
    return Buffer.from(await this.browser.takeScreenshot(), 'base64');
  }

  async getSessionDetail() {
    return (
      await this.httpService.axiosRef.get(
        `http://${this.hostname}:${this.port}/session/${this.browser.sessionId}`,
      )
    ).data.value;
  }

  async deleteSession(sessionId: string) {
    await this.httpService.axiosRef.delete(
      `http://${this.hostname}:${this.port}/session/${sessionId}`,
    );
  }

  async onModuleDestroy() {
    if (this.browser) {
      await this.browser.deleteSession();
    }
  }
}
