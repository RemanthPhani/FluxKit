import { TestBed } from '@angular/core/testing';
import * as THREE from 'three';
import { ModelCacheService } from './model-cache.service';

jest.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({ GLTFLoader: jest.fn() }));
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface FakeGltf { scene: THREE.Object3D; }
type OnLoadFn = (gltf: FakeGltf) => void;
type OnErrorFn = (err: unknown) => void;

function setupService(): ModelCacheService { TestBed.configureTestingModule({}); return TestBed.inject(ModelCacheService); }
function fakeGltf(scene: THREE.Object3D): FakeGltf { return { scene }; }

describe('ModelCacheService', () => {
  let service: ModelCacheService;
  let mockLoad: jest.Mock;

  beforeEach(() => {
    mockLoad = jest.fn();
    (GLTFLoader as jest.Mock).mockImplementation(() => ({ load: mockLoad }));
    service = setupService();
  });

  afterEach(() => { service.clearCache(); jest.restoreAllMocks(); TestBed.resetTestingModule(); });

  describe('loadModel() — successful load', () => {
    it('resolves with gltf.scene', async () => {
      const scene = new THREE.Object3D();
      mockLoad.mockImplementation((_url: string, onLoad: OnLoadFn) => onLoad(fakeGltf(scene)));
      const result = await service.loadModel('/models/car.glb');
      expect(result).toBe(scene);
    });
  });

  describe('loadModel() — caching', () => {
    it('returns cached Object3D without invoking GLTFLoader again', async () => {
      const scene = new THREE.Object3D();
      mockLoad.mockImplementation((_url: string, onLoad: OnLoadFn) => onLoad(fakeGltf(scene)));
      const first = await service.loadModel('/models/car.glb');
      const second = await service.loadModel('/models/car.glb');
      expect(second).toBe(first);
      expect(mockLoad).toHaveBeenCalledTimes(1);
    });
  });

  describe('loadModel() — timeout', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('rejects with timeout error after 15 seconds', async () => {
      mockLoad.mockImplementation(() => {});
      const promise = service.loadModel('/models/slow.glb');
      jest.advanceTimersByTime(15_000);
      await expect(promise).rejects.toThrow(/timed out after 15 seconds/i);
    });
  });

  describe('loadModel() — load errors', () => {
    it('rejects with original Error when GLTFLoader calls onError', async () => {
      const loadError = new Error('File not found');
      mockLoad.mockImplementation((_url: string, _onLoad: OnLoadFn, _onProgress: undefined, onError: OnErrorFn) => onError(loadError));
      await expect(service.loadModel('/models/missing.glb')).rejects.toThrow('File not found');
    });
  });
});
