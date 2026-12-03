export type DangerLevel = 'clear' | 'caution' | 'danger' | 'critical';
export interface DangerLevelChangedEvent { readonly level: DangerLevel; readonly zombieCount: number; }
export interface ZombieRunningConfig { readonly maxZombies: number; }
