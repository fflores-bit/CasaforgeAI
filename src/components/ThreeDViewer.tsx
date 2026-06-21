/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Project, Furniture } from '../types';

interface ThreeDViewerProps {
  project: Project;
  constructionPhase: 'idle' | 'foundation' | 'structure' | 'walls_roof' | 'completed';
  progress: number;
}

export default function ThreeDViewer({ project, constructionPhase, progress }: ThreeDViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [cameraAngle, setCameraAngle] = useState({ phi: Math.PI / 4, theta: Math.PI / 4 });
  const [isRotating, setIsRotating] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  // Handle resizing / container changes
  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Create Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a'); // slate-900 ambient dark color
    sceneRef.current = scene;

    // 2. Setup Camera
    const aspect = containerRef.current.clientWidth / containerRef.current.clientHeight;
    const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
    cameraRef.current = camera;
    updateCameraPosition(camera, cameraAngle.phi, cameraAngle.theta);

    // 3. Setup Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // Clear previous children
    while (containerRef.current.firstChild) {
      containerRef.current.removeChild(containerRef.current.firstChild);
    }
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(20, 40, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 100;
    const d = 25;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // Grid Helper relative to base size
    const gridHelper = new THREE.GridHelper(30, 30, '#475569', '#334155');
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // 5. Render loop
    let animationFrameId: number;
    const render = () => {
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
      animationFrameId = requestAnimationFrame(render);
    };
    render();

    // Resize observer
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Update object tree inside scene whenever project state changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Remove any user-constructed parts
    const toRemove: THREE.Object3D[] = [];
    scene.traverse((child) => {
      if (child.name === 'houseGroup') {
        toRemove.push(child);
      }
    });
    toRemove.forEach((obj) => scene.remove(obj));

    // Create houseGroup container
    const houseGroup = new THREE.Group();
    houseGroup.name = 'houseGroup';

    // Helper dimension mappings
    // 2D pixels (400x400) translate roughly to 20x20 in Three.js scene (scale = 0.05)
    // We center the coordinates (substracting 200, multiplying by scale)
    const scale = 0.05;
    const convertCoords = (x: number, y: number) => {
      return {
        x: (x - 200) * scale,
        z: (y - 200) * scale,
      };
    };

    // Calculate dimensions of the house floor based on shape
    let floorMesh: THREE.Mesh | null = null;
    const w = project.width;
    const l = project.length;
    const h = project.height;

    // Phase threshold check
    const isPhaseFoundation = constructionPhase === 'foundation' || constructionPhase === 'structure' || constructionPhase === 'walls_roof' || constructionPhase === 'completed' || constructionPhase === 'idle';
    const isPhaseStructure = constructionPhase === 'structure' || constructionPhase === 'walls_roof' || constructionPhase === 'completed' || constructionPhase === 'idle';
    const isPhaseWallsRoof = constructionPhase === 'walls_roof' || constructionPhase === 'completed' || constructionPhase === 'idle';
    const isPhaseCompleted = constructionPhase === 'completed' || constructionPhase === 'idle';

    // 1. FLOOR & FOUNDATION
    if (isPhaseFoundation) {
      // Choose floor color and material
      let floorColor = project.floorColor;
      if (constructionPhase === 'foundation') {
        floorColor = '#64748b'; // standard grey concrete slab for foundations
      }

      const floorMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(floorColor),
        roughness: 0.7,
        metalness: 0.1,
      });

      let floorGeom: THREE.BufferGeometry;

      if (project.shape === 'rectangular' || project.shape === 'square') {
        const fw = project.shape === 'square' ? Math.min(w, l) : w;
        const fl = project.shape === 'square' ? Math.min(w, l) : l;
        floorGeom = new THREE.BoxGeometry(fw, 0.1, fl);
        floorMesh = new THREE.Mesh(floorGeom, floorMat);
        floorMesh.position.set(0, 0.05, 0);
        floorMesh.receiveShadow = true;
        houseGroup.add(floorMesh);
      } else if (project.shape === 'l-shape') {
        // Compose floor with 2 boxes
        const group = new THREE.Group();
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, l * 0.5), floorMat);
        b1.position.set(0, 0.05, -l * 0.25);
        b1.receiveShadow = true;
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 0.1, l * 0.5), floorMat);
        b2.position.set(-w * 0.25, 0.05, l * 0.25);
        b2.receiveShadow = true;
        group.add(b1, b2);
        houseGroup.add(group);
      } else if (project.shape === 'u-shape') {
        // Compose floor with 3 boxes
        const group = new THREE.Group();
        // Base plate (bottom bar of U)
        const bBase = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, l * 0.35), floorMat);
        bBase.position.set(0, 0.05, l * 0.325);
        bBase.receiveShadow = true;
        // Left arm
        const bLeft = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3, 0.1, l * 0.65), floorMat);
        bLeft.position.set(-w * 0.35, 0.05, -l * 0.175);
        bLeft.receiveShadow = true;
        // Right arm
        const bRight = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3, 0.1, l * 0.65), floorMat);
        bRight.position.set(w * 0.35, 0.05, -l * 0.175);
        bRight.receiveShadow = true;
        group.add(bBase, bLeft, bRight);
        houseGroup.add(group);
      } else {
        // Custom polygon from custom drawing
        if (project.customPoints.length >= 3) {
          const shape = new THREE.Shape();
          // Scale down coordinates and center them
          const p0 = convertCoords(project.customPoints[0].x, project.customPoints[0].y);
          shape.moveTo(p0.x, -p0.z); // use Z as Y for extrusion shape
          for (let i = 1; i < project.customPoints.length; i++) {
            const pi = convertCoords(project.customPoints[i].x, project.customPoints[i].y);
            shape.lineTo(pi.x, -pi.z);
          }
          shape.closePath();

          const extrudeSettings = { depth: 0.1, bevelEnabled: false };
          const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
          geom.rotateX(Math.PI / 2); // Lay flat
          floorMesh = new THREE.Mesh(geom, floorMat);
          floorMesh.position.y = 0.05;
          floorMesh.receiveShadow = true;
          houseGroup.add(floorMesh);
        } else {
          // Fallback box
          floorGeom = new THREE.BoxGeometry(w, 0.1, l);
          floorMesh = new THREE.Mesh(floorGeom, floorMat);
          floorMesh.position.set(0, 0.05, 0);
          houseGroup.add(floorMesh);
        }
      }
    }

    // 2. WALLS & COLUMNS (STRUCTURE / WALLS PHASES)
    if (isPhaseStructure) {
      // Define colors and transparency
      let wallColor = project.wallColor;
      let opacity = 1.0;
      let transparent = false;
      let wallMaterialStrString = project.wallMaterial;

      let wallMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(wallColor),
        roughness: 0.6,
        metalness: 0.1,
      });

      if (wallMaterialStrString === 'glass') {
        wallMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#93c5fd'),
          roughness: 0.1,
          metalness: 0.9,
          transparent: true,
          opacity: 0.5,
        });
      } else if (wallMaterialStrString === 'wood') {
        // Wood texture simulation
        wallMat.roughness = 0.8;
      } else if (wallMaterialStrString === 'adobe') {
        wallMat.roughness = 0.95;
      }

      // If we are in STRUCTURE phase only, let's draw glowing architectural columns and empty beam lines
      if (constructionPhase === 'structure') {
        const metalMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#38bdf8'),
          emissive: new THREE.Color('#0369a1'),
          roughness: 0.2,
          metalness: 0.8,
        });

        // Add 3D structural posts around the frame
        const addColumn = (x: number, z: number) => {
          const colGeom = new THREE.CylinderGeometry(0.12, 0.12, h, 8);
          const col = new THREE.Mesh(colGeom, metalMat);
          col.position.set(x, h / 2, z);
          houseGroup.add(col);
        };

        if (project.shape === 'rectangular' || project.shape === 'square') {
          const fw = project.shape === 'square' ? Math.min(w, l) : w;
          const fl = project.shape === 'square' ? Math.min(w, l) : l;
          addColumn(-fw/2, -fl/2);
          addColumn(fw/2, -fl/2);
          addColumn(-fw/2, fl/2);
          addColumn(fw/2, fl/2);
          // Mid-span columns
          addColumn(-fw/2, 0);
          addColumn(fw/2, 0);
          addColumn(0, -fl/2);
          addColumn(0, fl/2);
        } else if (project.shape === 'l-shape') {
          // L-shape boundary vertices
          addColumn(-w/2, -l/2);
          addColumn(w/2, -l/2);
          addColumn(w/2, 0);
          addColumn(0, 0);
          addColumn(0, l/2);
          addColumn(-w/2, l/2);
        } else if (project.shape === 'u-shape') {
          addColumn(-w/2, -l/2);
          addColumn(-w*0.2, -l/2);
          addColumn(-w*0.2, l*0.15);
          addColumn(w*0.2, l*0.15);
          addColumn(w*0.2, -l/2);
          addColumn(w/2, -l/2);
          addColumn(w/2, l/2);
          addColumn(-w/2, l/2);
        } else {
          // Custom points
          project.customPoints.forEach((p) => {
            const pt = convertCoords(p.x, p.y);
            addColumn(pt.x, pt.z);
          });
        }
      } else if (isPhaseWallsRoof) {
        // Render Full Solid Walls
        const wallThickness = 0.25;

        const createWallBox = (startX: number, startZ: number, endX: number, endZ: number) => {
          const dx = endX - startX;
          const dz = endZ - startZ;
          const length = Math.sqrt(dx * dx + dz * dz);
          const angle = Math.atan2(dz, dx);

          const wallGeom = new THREE.BoxGeometry(length, h, wallThickness);
          const wall = new THREE.Mesh(wallGeom, wallMat);
          
          // Place mesh middle point
          wall.position.set(startX + dx / 2, h / 2, startZ + dz / 2);
          wall.rotation.y = -angle;
          wall.castShadow = true;
          wall.receiveShadow = true;
          houseGroup.add(wall);
        };

        if (project.shape === 'rectangular' || project.shape === 'square') {
          const fw = project.shape === 'square' ? Math.min(w, l) : w;
          const fl = project.shape === 'square' ? Math.min(w, l) : l;
          const x2 = fw / 2;
          const z2 = fl / 2;
          
          // Outer rectangle walls
          createWallBox(-x2, -z2, x2, -z2); // North
          createWallBox(x2, -z2, x2, z2);   // East
          createWallBox(x2, z2, -x2, z2);   // South
          createWallBox(-x2, z2, -x2, -z2); // West

          // Interior separator wall representation
          const separatorMaterial = new THREE.MeshStandardMaterial({ color: '#f8fafc', opacity: 0.3, transparent: true });
          const innerWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, fl), separatorMaterial);
          innerWall.position.set(0, h/2, 0);
          houseGroup.add(innerWall);

        } else if (project.shape === 'l-shape') {
          const x2 = w / 2;
          const z2 = l / 2;
          // Outer L boundary walls
          createWallBox(-x2, -z2, x2, -z2);
          createWallBox(x2, -z2, x2, 0);
          createWallBox(x2, 0, 0, 0);
          createWallBox(0, 0, 0, z2);
          createWallBox(0, z2, -x2, z2);
          createWallBox(-x2, z2, -x2, -z2);
        } else if (project.shape === 'u-shape') {
          const x2 = w / 2;
          const z2 = l / 2;
          const mx = w * 0.2; // inner indent
          const mz = l * 0.15; // inner depth

          // U boundaries
          createWallBox(-x2, -z2, -mx, -z2); // West wing tip top
          createWallBox(-mx, -z2, -mx, mz); // West interior wall
          createWallBox(-mx, mz, mx, mz); // Core bottom interior wall
          createWallBox(mx, mz, mx, -z2); // East interior wall
          createWallBox(mx, -z2, x2, -z2); // East wing tip top
          createWallBox(x2, -z2, x2, z2); // East facade outer
          createWallBox(x2, z2, -x2, z2); // South facade outer
          createWallBox(-x2, z2, -x2, -z2); // West facade outer
        } else {
          // Custom Wall segments from points polyline
          if (project.customPoints.length >= 2) {
            for (let i = 0; i < project.customPoints.length; i++) {
              const pA = convertCoords(project.customPoints[i].x, project.customPoints[i].y);
              const nextIdx = (i + 1) % project.customPoints.length;
              const pB = convertCoords(project.customPoints[nextIdx].x, project.customPoints[nextIdx].y);
              createWallBox(pA.x, pA.z, pB.x, pB.z);
            }
          }
        }
      }
    }

    // 3. ROOF DESIGN (WALLS & ROOF PHASES)
    if (isPhaseWallsRoof) {
      // Create roof meshes
      let roofColorStr = project.roofColor;
      let roofMaterialStr = project.roofMaterial;
      
      const roofMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(roofColorStr),
        roughness: 0.6,
        metalness: 0.1,
      });

      if (roofMaterialStr === 'green') {
        roofMat.roughness = 0.9;
      } else if (roofMaterialStr === 'zinc') {
        roofMat.metalness = 0.8;
        roofMat.roughness = 0.3;
      }

      // Gabled triangular roof or flat roof block depending on type
      let roofGeom: THREE.BufferGeometry;
      
      if (project.shape === 'rectangular' || project.shape === 'square') {
        const rw = project.shape === 'square' ? Math.min(w, l) : w;
        const rl = project.shape === 'square' ? Math.min(w, l) : l;

        if (roofMaterialStr === 'green' || roofMaterialStr === 'concrete') {
          // Flat slab roof
          roofGeom = new THREE.BoxGeometry(rw + 0.6, 0.25, rl + 0.6);
          const roofMesh = new THREE.Mesh(roofGeom, roofMat);
          roofMesh.position.set(0, h + 0.125, 0);
          roofMesh.castShadow = true;
          houseGroup.add(roofMesh);

          if (roofMaterialStr === 'green') {
            // Grass grass-green top layer
            const grassMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.9 });
            const grassSlab = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.5, 0.05, rl + 0.5), grassMat);
            grassSlab.position.set(0, h + 0.25, 0);
            houseGroup.add(grassSlab);
          }
        } else {
          // Standard traditional pitched/triangle Gabled Roof
          const group = new THREE.Group();
          
          // Prism shape
          const shape = new THREE.Shape();
          shape.moveTo(-rw / 2 - 0.3, 0);
          shape.lineTo(0, 1.8); // Peak height
          shape.lineTo(rw / 2 + 0.3, 0);
          shape.closePath();

          const extrudeSettings = { depth: rl + 0.4, bevelEnabled: false };
          const roofPrismGeom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
          // Rotate to align with length
          roofPrismGeom.translate(0, 0, -rl / 2 - 0.2);
          const prism = new THREE.Mesh(roofPrismGeom, roofMat);
          prism.position.set(0, h, 0);
          prism.castShadow = true;
          group.add(prism);
          houseGroup.add(group);
        }
      } else {
        // Flat roof covers for L/U-shape/Custom shapes as standard approximation
        if (project.shape === 'l-shape') {
          // Box 1
          const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.2, l * 0.5 + 0.4), roofMat);
          r1.position.set(0, h + 0.1, -l * 0.25);
          r1.castShadow = true;
          // Box 2
          const r2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5 + 0.4, 0.2, l * 0.5 + 0.4), roofMat);
          r2.position.set(-w * 0.25, h + 0.1, l * 0.25);
          r2.castShadow = true;
          houseGroup.add(r1, r2);
        } else if (project.shape === 'u-shape') {
          const rBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.2, l * 0.35 + 0.4), roofMat);
          rBase.position.set(0, h + 0.1, l * 0.325);
          rBase.castShadow = true;
          const rLeft = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3 + 0.4, 0.2, l * 0.65 + 0.4), roofMat);
          rLeft.position.set(-w * 0.35, h + 0.1, -l * 0.175);
          rLeft.castShadow = true;
          const rRight = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3 + 0.4, 0.2, l * 0.65 + 0.4), roofMat);
          rRight.position.set(w * 0.35, h + 0.1, -l * 0.175);
          rRight.castShadow = true;
          houseGroup.add(rBase, rLeft, rRight);
        } else {
          // Custom shape flat cap
          if (project.customPoints.length >= 3) {
            const shapeObj = new THREE.Shape();
            const p0 = convertCoords(project.customPoints[0].x, project.customPoints[0].y);
            shapeObj.moveTo(p0.x, -p0.z);
            for (let i = 1; i < project.customPoints.length; i++) {
              const pi = convertCoords(project.customPoints[i].x, project.customPoints[i].y);
              shapeObj.lineTo(pi.x, -pi.z);
            }
            shapeObj.closePath();

            const geom = new THREE.ExtrudeGeometry(shapeObj, { depth: 0.2, bevelEnabled: false });
            geom.rotateX(Math.PI / 2);
            const rMesh = new THREE.Mesh(geom, roofMat);
            rMesh.position.y = h;
            rMesh.castShadow = true;
            houseGroup.add(rMesh);
          }
        }
      }
    }

    // 4. FURNITURE (COMPLETED INTERIORS)
    if (isPhaseCompleted) {
      project.furniture.forEach((f) => {
        const itemGroup = new THREE.Group();
        const pt = convertCoords(f.x, f.y);

        // Convert dimensions from pixels/ratio to Three.js units (width * scale, depth * scale)
        // Standard furniture pixel width (e.g. 50px) -> ~2.5 meters in Three.js, which fits perfectly
        const fw = f.width * scale * 0.8;
        const fd = f.depth * scale * 0.8;
        const fyHeight = 0.5 * scale * 25; // standard height of desk/bed

        const furMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(f.color),
          roughness: 0.6,
          metalness: 0.1,
        });

        if (f.material === 'wood') {
          furMat.roughness = 0.85;
        } else if (f.material === 'metal') {
          furMat.metalness = 0.8;
          furMat.roughness = 0.2;
        } else if (f.material === 'glass') {
          furMat.roughness = 0.1;
          furMat.metalness = 0.9;
          furMat.transparent = true;
          furMat.opacity = 0.6;
        }

        // Generate customized geometric shapes based on type of furniture
        if (f.type === 'cama') {
          // Pillow + Bed Base
          const bedBase = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.3, fd), furMat);
          bedBase.position.y = 0.15;
          bedBase.castShadow = true;
          itemGroup.add(bedBase);

          // Mattress top (white)
          const matMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.8 });
          const mattress = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.95, 0.15, fd * 0.95), matMat);
          mattress.position.y = 0.3 + 0.075;
          mattress.castShadow = true;
          itemGroup.add(mattress);

          // Pillow
          const pilMat = new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.8 });
          const pillow = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.25, 0.1, fd * 0.8), pilMat);
          pillow.position.set(-fw * 0.35, 0.4, 0);
          itemGroup.add(pillow);

        } else if (f.type === 'sofa') {
          // Sofa Bottom Seat
          const base = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.3, fd), furMat);
          base.position.y = 0.15;
          base.castShadow = true;
          itemGroup.add(base);

          // Backrest
          const backrest = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.6, fd * 0.25), furMat);
          backrest.position.set(0, 0.3, -fd * 0.375);
          backrest.castShadow = true;
          itemGroup.add(backrest);

          // Armrests (sides)
          const armLeft = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.2, 0.45, fd), furMat);
          armLeft.position.set(-fw * 0.45, 0.225, 0);
          const armRight = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.2, 0.45, fd), furMat);
          armRight.position.set(fw * 0.45, 0.225, 0);
          itemGroup.add(armLeft, armRight);

        } else if (f.type === 'mesa') {
          // Dining Table Plate
          const plate = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.1, fd), furMat);
          plate.position.y = 0.75;
          plate.castShadow = true;
          itemGroup.add(plate);

          // Table Legs (4)
          const legGeom = new THREE.CylinderGeometry(0.04, 0.04, 0.7);
          const addLeg = (lx: number, lz: number) => {
            const leg = new THREE.Mesh(legGeom, furMat);
            leg.position.set(lx, 0.35, lz);
            leg.castShadow = true;
            itemGroup.add(leg);
          };
          addLeg(-fw * 0.4, -fd * 0.4);
          addLeg(fw * 0.4, -fd * 0.4);
          addLeg(-fw * 0.4, fd * 0.4);
          addLeg(fw * 0.4, fd * 0.4);

        } else if (f.type === 'cocina') {
          // Kitchen Counter with sink representation
          const counter = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.85, fd), furMat);
          counter.position.y = 0.425;
          counter.castShadow = true;
          itemGroup.add(counter);

          // Metal Stove burners (details)
          const metalMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.9 });
          const burnerVal = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.4, 0.02, fd * 0.6), metalMat);
          burnerVal.position.set(fw * 0.2, 0.86, 0);
          itemGroup.add(burnerVal);

        } else if (f.type === 'bano') {
          // Bathroom sink or tub
          const sinkBase = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.8, fd), furMat);
          sinkBase.position.y = 0.4;
          sinkBase.castShadow = true;
          itemGroup.add(sinkBase);

          // Water Basin
          const basinMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1 });
          const basin = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.8, 0.1, fd * 0.8), basinMat);
          basin.position.set(0, 0.8, 0);
          itemGroup.add(basin);

        } else if (f.type === 'planta') {
          // Flower Pot (brown) + Green Leaves (spheres)
          const potMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.9 });
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.4, 12), potMat);
          pot.position.y = 0.2;
          pot.castShadow = true;
          itemGroup.add(pot);

          // Green leaves
          const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.9 });
          const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), leafMat);
          leaves.position.set(0, 0.5, 0);
          leaves.castShadow = true;
          itemGroup.add(leaves);

        } else if (f.type === 'puerta') {
          // Rotating door panel
          const frameMat = new THREE.MeshStandardMaterial({ color: '#78350f' });
          const frame = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.8, 0.12), frameMat);
          frame.position.y = 0.9;
          itemGroup.add(frame);

          // Handle
          const handleMat = new THREE.MeshStandardMaterial({ color: '#ca8a04', metalness: 0.8 });
          const handle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), handleMat);
          handle.position.set(fw * 0.35, 0.9, 0.08);
          itemGroup.add(handle);

        } else if (f.type === 'ventana') {
          // Grid-style window panel
          const glassMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.4 });
          const borderMat = new THREE.MeshStandardMaterial({ color: '#334155' });

          const border = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.2, 0.08), borderMat);
          border.position.y = 1.0;
          itemGroup.add(border);

          const pane = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.85, 1.0, 0.09), glassMat);
          pane.position.y = 1.0;
          itemGroup.add(pane);

        } else {
          // Custom / Generic box block
          const customMesh = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.4, fd), furMat);
          customMesh.position.y = 0.2;
          customMesh.castShadow = true;
          itemGroup.add(customMesh);

          // Text label / crown indicator for custom items
          const indicatorMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308' });
          const star = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.1, 0.15, 6), indicatorMat);
          star.position.set(0, 0.5, 0);
          itemGroup.add(star);
        }

        // Apply item relative coordinates on the 3D plane
        itemGroup.position.set(pt.x, 0, pt.z);
        itemGroup.rotation.y = (f.rotation * Math.PI) / 180;
        houseGroup.add(itemGroup);
      });
    }

    // Finally, add all elements to the scene
    scene.add(houseGroup);

  }, [project, constructionPhase]);

  // Update cameras on slide actions
  const updateCameraPosition = (cam: THREE.PerspectiveCamera, p: number, t: number) => {
    const radius = 18;
    const x = radius * Math.sin(p) * Math.cos(t);
    const y = radius * Math.cos(p) + 4.5; // push vertical offset
    const z = radius * Math.sin(p) * Math.sin(t);
    cam.position.set(x, y, z);
    cam.lookAt(0, 1.2, 0);
  };

  // Mouse camera drag interactions
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsRotating(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isRotating || !cameraRef.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;

    let newTheta = cameraAngle.theta - dx * 0.01;
    let newPhi = cameraAngle.phi - dy * 0.01;

    // Limit phi coordinate to avoid flipping completely values
    newPhi = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, newPhi));

    setCameraAngle({ phi: newPhi, theta: newTheta });
    updateCameraPosition(cameraRef.current, newPhi, newTheta);
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    setIsRotating(false);
  };

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
      {/* 3D Container viewport */}
      <div 
        ref={containerRef} 
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Floating coordinates indicator */}
      <div className="absolute top-4 left-4 pointer-events-none bg-slate-900/90 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-300 font-mono flex items-center gap-1.5 shadow-xl select-none">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>Vista 3D Interactiva: {project.width}m × {project.length}m</span>
      </div>

      {/* Helper text display bottom */}
      <div className="absolute bottom-4 left-4 right-4 pointer-events-none bg-slate-900/85 backdrop-blur-sm border border-slate-700/50 rounded-xl p-3 text-xs text-slate-400 font-sans flex items-center justify-between select-none shadow-lg">
        <span className="flex items-center gap-1">
          <span className="text-amber-500 font-bold">✨ Tip:</span>
          <span>Arrastra con el mouse para rotar el modelo en 3D.</span>
        </span>
        <span className="font-mono text-[10px] uppercase text-emerald-400">WebGL Habilitado</span>
      </div>
    </div>
  );
}
