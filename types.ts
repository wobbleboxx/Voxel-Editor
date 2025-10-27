
export enum Tool {
  HAND = 'HAND',
  ADD = 'ADD',
  REMOVE = 'REMOVE',
  COLOR = 'COLOR',
  FILL = 'FILL',
  REMOVE_AREA = 'REMOVE_AREA',
  EXTRUDE = 'EXTRUDE',
  GROW = 'GROW',
}

export type Voxel = {
  pos: [number, number, number];
  colorIndex: number;
};

export type Vec3 = [number, number, number];