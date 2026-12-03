import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, Input, OnDestroy, ViewChild, inject } from '@angular/core';
import type { CreateUnityInstanceFn, UnityBridgeConfig, UnityInstance, UnityInstanceConfig } from './unity-bridge.model';
import { UnityBridgeService } from './unity-bridge.service';

type UnityWindow = Window & typeof globalThis & { createUnityInstance?: CreateUnityInstanceFn; unityInstance?: UnityInstance; };

@Component({
  selector: 'fk-unity-bridge',
  standalone: true,
  templateUrl: './unity-bridge.component.html',
  styleUrls: ['./unity-bridge.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [UnityBridgeService],
})
export class UnityBridgeComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) config!: UnityBridgeConfig;

  @ViewChild('unityCanvas', { static: true })
  private readonly canvasRef!: ElementRef<HTMLCanvasElement>;

  private loaderScript: HTMLScriptElement | null = null;
  private readonly unityBridgeService = inject(UnityBridgeService);

  ngAfterViewInit(): void { this.unityBridgeService.init(); this.loadUnityLoader(); }
  ngOnDestroy(): void { this.cleanup(); this.unityBridgeService.destroy(); }

  private loadUnityLoader(): void {
    const { buildPath } = this.config;
    const buildName = this.extractBuildName(buildPath);
    const loaderSrc = `${buildPath}/Build/${buildName}.loader.js`;
    const script = document.createElement('script');
    script.src = loaderSrc;
    script.onload = (): void => { this.initializeUnity(buildPath, buildName); };
    script.onerror = (): void => { console.error(`[UnityBridgeComponent] Failed to load Unity loader script: ${loaderSrc}`); };
    document.head.appendChild(script);
    this.loaderScript = script;
  }

  private initializeUnity(buildPath: string, buildName: string): void {
    const canvas = this.canvasRef.nativeElement;
    const unityWindow = window as UnityWindow;
    const createFn = unityWindow.createUnityInstance;
    if (typeof createFn !== 'function') { console.error('[UnityBridgeComponent] createUnityInstance is not available.'); return; }
    const instanceConfig: UnityInstanceConfig = {
      dataUrl: `${buildPath}/Build/${buildName}.data`,
      frameworkUrl: `${buildPath}/Build/${buildName}.framework.js`,
      codeUrl: `${buildPath}/Build/${buildName}.wasm`,
      streamingAssetsUrl: `${buildPath}/StreamingAssets`,
      companyName: this.config.companyName, productName: this.config.productName, productVersion: this.config.productVersion,
    };
    createFn(canvas, instanceConfig).then((instance: UnityInstance) => { unityWindow.unityInstance = instance; }).catch((error: unknown) => { console.error('[UnityBridgeComponent] Unity instance initialisation failed:', error); });
  }

  private cleanup(): void {
    if (this.loaderScript?.parentNode) { this.loaderScript.parentNode.removeChild(this.loaderScript); this.loaderScript = null; }
    const unityWindow = window as UnityWindow;
    if (unityWindow.unityInstance) { if (typeof unityWindow.unityInstance.Quit === 'function') void unityWindow.unityInstance.Quit(); unityWindow.unityInstance = undefined; }
  }

  private extractBuildName(buildPath: string): string {
    return buildPath.split('/').filter((segment) => segment.length > 0).pop() ?? buildPath;
  }
}
