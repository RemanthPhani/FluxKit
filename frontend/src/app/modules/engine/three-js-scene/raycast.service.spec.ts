import * as THREE from 'three';
import { RaycastService } from './raycast.service';

function makeService(): RaycastService { return new RaycastService(); }
function makeCanvas(left = 0, top = 0, width = 100, height = 100): HTMLCanvasElement {
  return { getBoundingClientRect: () => ({ left, top, width, height, right: left + width, bottom: top + height }) } as unknown as HTMLCanvasElement;
}
function makePointerEvent(clientX: number, clientY: number): PointerEvent { return { clientX, clientY } as PointerEvent; }
function addMesh(scene: THREE.Scene, name: string, userData: Record<string, unknown> = {}): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  mesh.name = name; mesh.userData = userData; scene.add(mesh); return mesh;
}

describe('RaycastService', () => {
  it('returns null before initRaycaster()', () => {
    expect(makeService().performRaycast(makePointerEvent(50, 50))).toBeNull();
  });

  it('returns null for empty scene after init', () => {
    const service = makeService();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.set(0, 0, 5); camera.lookAt(0, 0, 0);
    service.initRaycaster(new THREE.Scene(), camera, makeCanvas());
    expect(service.performRaycast(makePointerEvent(50, 50))).toBeNull();
  });

  it('hits a mesh at the origin from center click', () => {
    const service = makeService();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.set(0, 0, 5); camera.lookAt(0, 0, 0);
    addMesh(scene, 'center-target', { zone: 'body' });
    service.initRaycaster(scene, camera, makeCanvas(0, 0, 100, 100));
    const hit = service.performRaycast(makePointerEvent(50, 50));
    expect(hit).not.toBeNull();
    expect(hit!.meshName).toBe('center-target');
    expect(hit!.userData['zone']).toBe('body');
  });

  it('returns the closest mesh when multiple overlap', () => {
    const service = makeService();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.set(0, 0, 10); camera.lookAt(0, 0, 0);
    const near = addMesh(scene, 'near-mesh', {});
    near.position.set(0, 0, 2);
    const far = addMesh(scene, 'far-mesh', {});
    far.position.set(0, 0, -2);
    service.initRaycaster(scene, camera, makeCanvas());
    expect(service.performRaycast(makePointerEvent(50, 50))!.meshName).toBe('near-mesh');
  });
});
