import { ComponentFixture, TestBed } from '@angular/core/testing';
import * as THREE from 'three';
import { ThreeJsSceneComponent } from './three-js-scene.component';

describe('ThreeJsSceneComponent — ngOnDestroy disposal', () => {
  let fixture: ComponentFixture<ThreeJsSceneComponent>;
  let component: ThreeJsSceneComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ThreeJsSceneComponent] });
    fixture = TestBed.createComponent(ThreeJsSceneComponent);
    component = fixture.componentInstance;
    // detectChanges() NOT called — prevents WebGL init in JSDOM
  });
  afterEach(() => TestBed.resetTestingModule());

  it('calls renderer.dispose() once when destroyed', () => {
    const disposeRenderer = jest.fn();
    (component as any).renderer = { dispose: disposeRenderer };
    (component as any).scene = new THREE.Scene();
    component.ngOnDestroy();
    expect(disposeRenderer).toHaveBeenCalledTimes(1);
  });

  it('does not throw when renderer is undefined', () => {
    delete (component as any).renderer;
    (component as any).scene = new THREE.Scene();
    expect(() => component.ngOnDestroy()).not.toThrow();
  });

  it('disposes geometries and materials of all meshes in the scene', () => {
    (component as any).renderer = { dispose: jest.fn() };
    const geo = new THREE.BufferGeometry();
    const geoDispose = jest.spyOn(geo, 'dispose');
    const mat = new THREE.MeshStandardMaterial();
    const matDispose = jest.spyOn(mat, 'dispose');
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(geo, mat));
    (component as any).scene = scene;
    component.ngOnDestroy();
    expect(geoDispose).toHaveBeenCalledTimes(1);
    expect(matDispose).toHaveBeenCalledTimes(1);
  });

  it('does not throw when both renderer and scene are undefined', () => {
    delete (component as any).renderer;
    delete (component as any).scene;
    expect(() => component.ngOnDestroy()).not.toThrow();
  });
});
