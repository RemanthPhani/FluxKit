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

  it('resolves with gltf.scene on successful load', async () => {
    const scene = new THREE.Object3D();
    mockLoad.mockImplementation((_url: string, onLoad: OnLoadFn) => { onLoad(fakeGltf(scene)); });
    expect(await service.loadModel('/models/car.glb')).toBe(scene);
  });

  it('returns cached Object3D on second call without invoking GLTFLoader again', async () => {
    const scene = new THREE.Object3D();
    mockLoad.mockImplementation((_url: string, onLoad: OnLoadFn) => { onLoad(fakeGltf(scene)); });
    await service.loadModel('/models/car.glb');
    await service.loadModel('/models/car.glb');
    expect(mockLoad).toHaveBeenCalledTimes(1);
  });

  it('returns the same Promise for concurrent calls to the same URL', async () => {
    const scene = new THREE.Object3D();
    let capturedOnLoad: OnLoadFn | undefined;
    mockLoad.mockImplementation((_url: string, onLoad: OnLoadFn) => { capturedOnLoad = onLoad; });
    const p1 = service.loadModel('/models/car.glb');
    const p2 = service.loadModel('/models/car.glb');
    expect(p1).toBe(p2);
    capturedOnLoad!(fakeGltf(scene));
    await p1;
  });

  it('rejects with descriptive timeout error after 15 seconds', async () => {
    jest.useFakeTimers();
    mockLoad.mockImplementation(() => { /* noop */ });
    const promise = service.loadModel('/models/slow.glb');
    jest.advanceTimersByTime(15_000);
    await expect(promise).rejects.toThrow(/timed out after 15 seconds/i);
    jest.useRealTimers();
  });

  it('rejects when GLTFLoader calls onError', async () => {
    mockLoad.mockImplementation((_url: string, _onLoad: OnLoadFn, _onProgress: undefined, onError: OnErrorFn) => { onError(new Error('File not found')); });
    await expect(service.loadModel('/models/missing.glb')).rejects.toThrow('File not found');
  });
});
