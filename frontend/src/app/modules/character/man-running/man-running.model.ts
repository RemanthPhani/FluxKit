export interface MovementDirection {
  readonly forward: boolean;
  readonly backward: boolean;
  readonly left: boolean;
  readonly right: boolean;
}

export interface ManRunningConfig {
  readonly speed: number;
}
