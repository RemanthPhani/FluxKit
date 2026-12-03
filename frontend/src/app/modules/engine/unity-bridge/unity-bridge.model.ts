export interface UnityBridgeConfig {
  readonly buildPath: string;
  readonly canvasId: string;
  readonly sceneDescription: string;
  readonly companyName?: string;
  readonly productName?: string;
  readonly productVersion?: string;
}

export interface UnityMessage {
  readonly gameObjectName: string;
  readonly methodName: string;
  readonly value: string;
}

export interface UnityInstance {
  SendMessage: (gameObjectName: string, methodName: string, value: string) => void;
  Quit: () => Promise<void>;
}

export interface UnityInstanceConfig {
  readonly dataUrl: string;
  readonly frameworkUrl: string;
  readonly codeUrl: string;
  readonly streamingAssetsUrl?: string;
  readonly companyName?: string;
  readonly productName?: string;
  readonly productVersion?: string;
}

export type CreateUnityInstanceFn = (
  canvas: HTMLCanvasElement,
  config: UnityInstanceConfig,
  onProgress?: (progress: number) => void,
) => Promise<UnityInstance>;
