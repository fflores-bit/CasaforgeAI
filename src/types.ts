/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type WallMaterial = 'brick' | 'concrete' | 'wood' | 'glass' | 'adobe';
export type RoofMaterial = 'tile' | 'zinc' | 'concrete' | 'green';
export type FloorMaterial = 'ceramic' | 'wood' | 'porcelain' | 'carpet';

export type HouseShape = 'rectangular' | 'square' | 'l-shape' | 'u-shape' | 'custom';

export interface Point {
  x: number;
  y: number;
}

export interface Furniture {
  id: string;
  type: string; // e.g. 'cama', 'sofa', 'mesa', 'cocina', 'bano', 'planta', 'puerta', 'ventana'
  label: string;
  x: number; // grid percentage or relative standard canvas coords (0 to 400)
  y: number;
  width: number; // in pixels of representation
  depth: number;
  rotation: number; // 0 to 360 degrees
  color: string;
  material: string; // 'wood' | 'metal' | 'fabric' | 'glass' | 'plastic'
}

export interface CoTStep {
  id: string;
  timestamp: string;
  phase: string; // 'Forma' | 'Materiales' | 'Equipamiento' | 'Sostenibilidad'
  title: string;
  content: string[];
}

export interface Project {
  id: string;
  name: string;
  date: string;
  shape: HouseShape;
  customPoints: Point[]; // if 'custom' is selected
  width: number; // in meters
  length: number; // in meters
  height: number; // in meters (floors/levels)
  wallMaterial: WallMaterial;
  wallColor: string;
  roofMaterial: RoofMaterial;
  roofColor: string;
  floorMaterial: FloorMaterial;
  floorColor: string;
  furniture: Furniture[];
}

export interface HelpExample {
  title: string;
  input: string;
  reasoning: string[];
  output: string;
  ecoImpact: string;
}

export interface ConsistencyValidation {
  status: 'optimal' | 'warning' | 'alert';
  title: string;
  message: string;
  recommendation: string;
}
