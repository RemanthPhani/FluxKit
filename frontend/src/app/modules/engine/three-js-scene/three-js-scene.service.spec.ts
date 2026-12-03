import * as THREE from 'three';
import { ThreeJsSceneService } from './three-js-scene.service';

function makeService(): ThreeJsSceneService { return new ThreeJsSceneService(); }

describe('ThreeJsSceneService', () => {
  it('addObject does not throw before setScene', () => {
    expect(() => makeService().addObject(new THREE.Object3D())).not.toThrow();
  });

  it('addObject adds to the scene', () => {
    const service = makeService();
    const scene = new THREE.Scene();
    service.setScene(scene);
    const obj = new THREE.Object3D(); obj.name = 'player-mesh';
    service.addObject(obj);
    expect(scene.getObjectByName('player-mesh')).toBe(obj);
  });

  it('removeObject removes from the scene', () => {
    const service = makeService();
    const scene = new THREE.Scene();
    service.setScene(scene);
    const obj = new THREE.Object3D(); obj.name = 'removable'; scene.add(obj);
    service.removeObject(obj);
    expect(scene.getObjectByName('removable')).toBeUndefined();
  });

  it('updateMaterial updates color of a named mesh', () => {
    const service = makeService();
    const scene = new THREE.Scene();
    service.setScene(scene);
    const material = new THREE.MeshStandardMaterial({ color: '#ffffff' });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material); mesh.name = 'car-body'; scene.add(mesh);
    service.updateMaterial('car-body', '#ff0000');
    expect(material.color.getHexString()).toBe('ff0000');
  });

  it('setLighting updates ambient intensity', () => {
    const service = makeService();
    const scene = new THREE.Scene();
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);
    service.setScene(scene);
    service.setLighting({ ambientIntensity: 0.3 });
    expect(ambient.intensity).toBeCloseTo(0.3);
  });
});
