import { CAR_VIEWER_SCENE_CONFIG } from './car-viewer-scene.config';

describe('CAR_VIEWER_SCENE_CONFIG', () => {
  it('defines cameraPosition with x, y, z numbers', () => {
    const { cameraPosition } = CAR_VIEWER_SCENE_CONFIG;
    expect(typeof cameraPosition?.x).toBe('number');
    expect(typeof cameraPosition?.y).toBe('number');
    expect(typeof cameraPosition?.z).toBe('number');
  });
  it('enables shadow maps', () => { expect(CAR_VIEWER_SCENE_CONFIG.enableShadows).toBe(true); });
  it('sets ambient intensity to 0.35', () => { expect(CAR_VIEWER_SCENE_CONFIG.lighting?.ambientIntensity).toBe(0.35); });
  it('sets directional intensity to 1.6', () => { expect(CAR_VIEWER_SCENE_CONFIG.lighting?.directionalIntensity).toBe(1.6); });
  it('enables image-based lighting', () => { expect(CAR_VIEWER_SCENE_CONFIG.environment?.intensity).toBeGreaterThan(0); });
  it('positions key light above and to the side', () => {
    const pos = CAR_VIEWER_SCENE_CONFIG.lighting?.directionalPosition;
    expect(pos?.y).toBeGreaterThan(0);
  });
});
