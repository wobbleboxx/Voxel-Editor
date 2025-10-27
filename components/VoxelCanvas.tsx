
import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Tool, Vec3 } from '../types';
import { GRID_SIZE, GRID_DIVISIONS } from '../constants';

const MAX_VOXELS = 100000;

interface VoxelCanvasProps {
  voxels: Map<string, number>;
  palette: string[];
  activeTool: Tool;
  activeColorIndex: number;
  onAdd: (pos: Vec3, colorIndex: number) => void;
  onRemove: (pos: Vec3) => void;
  onColor: (pos: Vec3, colorIndex: number) => void;
  onFill: (pos: Vec3, colorIndex: number) => void;
  onRemoveArea: (pos: Vec3) => void;
  onExtrude: (pos: Vec3, normal: Vec3) => void;
  onGrow: (pos: Vec3) => void;
}

export interface VoxelCanvasHandle {
  exportPNG: () => void;
}

const VoxelCanvas: React.ForwardRefRenderFunction<VoxelCanvasHandle, VoxelCanvasProps> = ({
  voxels,
  palette,
  activeTool,
  activeColorIndex,
  onAdd,
  onRemove,
  onColor,
  onFill,
  onRemoveArea,
  onExtrude,
  onGrow,
}, ref) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const instancedMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const previewCubeRef = useRef<THREE.Mesh | null>(null);
  const previewFaceRef = useRef<THREE.Mesh | null>(null);
  const groundPlaneRef = useRef<THREE.Mesh | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const raycaster = useRef(new THREE.Raycaster());

  useImperativeHandle(ref, () => ({
    exportPNG: () => {
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const gridHelper = gridHelperRef.current;
      const instancedMesh = instancedMeshRef.current;

      if (!renderer || !scene || !instancedMesh || !gridHelper) return;
      if (voxels.size === 0) {
        alert("Cannot export an empty scene.");
        return;
      }

      // 1. Save original state
      const originalState = {
        size: new THREE.Vector2(),
        clearColor: new THREE.Color(),
        clearAlpha: renderer.getClearAlpha(),
        gridVisible: gridHelper.visible,
        sceneBackground: scene.background,
      };
      renderer.getSize(originalState.size);
      renderer.getClearColor(originalState.clearColor);
      
      // 2. Prep scene for render
      gridHelper.visible = false;
      scene.background = null; // Set background to null for transparency
      
      // 3. Calculate model bounding box in world space
      instancedMesh.computeBoundingBox();
      const modelBBox = instancedMesh.boundingBox;
      if (!modelBBox) return;

      const center = modelBBox.getCenter(new THREE.Vector3());
      const sphere = modelBBox.getBoundingSphere(new THREE.Sphere());

      // 4. Set up the isometric camera
      const isometricCamera = new THREE.OrthographicCamera();
      const cameraPosition = new THREE.Vector3().addVectors(center, new THREE.Vector3(1, 1, 1).setLength(sphere.radius * 2.5));
      isometricCamera.position.copy(cameraPosition);
      isometricCamera.lookAt(center);
      isometricCamera.updateMatrixWorld();

      // 5. Calculate the bounding box of the model in the camera's local view space
      const viewSpaceBBox = new THREE.Box3().makeEmpty();
      const corners = [
        new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(),
        new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(),
      ];
      corners[0].set(modelBBox.min.x, modelBBox.min.y, modelBBox.min.z);
      corners[1].set(modelBBox.min.x, modelBBox.min.y, modelBBox.max.z);
      corners[2].set(modelBBox.min.x, modelBBox.max.y, modelBBox.min.z);
      corners[3].set(modelBBox.min.x, modelBBox.max.y, modelBBox.max.z);
      corners[4].set(modelBBox.max.x, modelBBox.min.y, modelBBox.min.z);
      corners[5].set(modelBBox.max.x, modelBBox.min.y, modelBBox.max.z);
      corners[6].set(modelBBox.max.x, modelBBox.max.y, modelBBox.min.z);
      corners[7].set(modelBBox.max.x, modelBBox.max.y, modelBBox.max.z);
      
      for(const corner of corners) {
          viewSpaceBBox.expandByPoint(corner.applyMatrix4(isometricCamera.matrixWorldInverse));
      }

      // 6. Set the camera frustum to tightly fit this view-space bounding box
      const padding = 0;
      isometricCamera.left = viewSpaceBBox.min.x - padding;
      isometricCamera.right = viewSpaceBBox.max.x + padding;
      isometricCamera.top = viewSpaceBBox.max.y + padding;
      isometricCamera.bottom = viewSpaceBBox.min.y - padding;
      isometricCamera.near = -viewSpaceBBox.max.z - padding;
      isometricCamera.far = -viewSpaceBBox.min.z + padding;
      isometricCamera.updateProjectionMatrix();

      // 7. Resize renderer to match the model's aspect ratio for a tight crop
      const imageWidth = isometricCamera.right - isometricCamera.left;
      const imageHeight = isometricCamera.top - isometricCamera.bottom;
      const aspect = imageWidth / imageHeight;
      
      const MAX_DIM = 4096;
      let outputWidth, outputHeight;

      if (aspect >= 1) {
          outputWidth = MAX_DIM;
          outputHeight = Math.round(MAX_DIM / aspect);
      } else {
          outputHeight = MAX_DIM;
          outputWidth = Math.round(MAX_DIM * aspect);
      }
      
      renderer.setSize(outputWidth, outputHeight, false);

      // 8. Render the scene
      renderer.setClearColor(0x000000, 0); // This will now be effective
      renderer.render(scene, isometricCamera);

      // 9. Create and download the image
      const dataURL = renderer.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataURL;
      a.download = 'voxel-scene.png';
      a.click();
      
      // 10. Restore original state
      gridHelper.visible = originalState.gridVisible;
      scene.background = originalState.sceneBackground; // Restore scene background
      renderer.setClearColor(originalState.clearColor, originalState.clearAlpha);
      renderer.setSize(originalState.size.x, originalState.size.y, false);
      if (cameraRef.current) {
        renderer.render(scene, cameraRef.current);
      }
    }
  }));

  // Scene Setup
  useEffect(() => {
    if (!mountRef.current) return;

    const currentMount = mountRef.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a202c);
    sceneRef.current = scene;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6); // Soft white light
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(GRID_SIZE * 0.75, GRID_SIZE * 1.5, GRID_SIZE * 0.5);
    directionalLight.target.position.set(GRID_SIZE / 2, 0, GRID_SIZE / 2);
    scene.add(directionalLight);
    scene.add(directionalLight.target);

    const camera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 1000);
    camera.position.set(GRID_SIZE / 2, GRID_SIZE / 2, GRID_SIZE);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    rendererRef.current = renderer;
    currentMount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(GRID_SIZE / 2, 0, GRID_SIZE / 2);
    controls.update();
    controlsRef.current = controls;

    const gridHelper = new THREE.GridHelper(GRID_SIZE, GRID_DIVISIONS, 0x4a5568, 0x2d3748);
    gridHelper.position.set(GRID_SIZE / 2 - 0.5, -0.5, GRID_SIZE / 2 - 0.5);
    gridHelperRef.current = gridHelper;
    scene.add(gridHelper);

    const planeGeometry = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE);
    planeGeometry.rotateX(-Math.PI / 2);
    const planeMaterial = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
    const groundPlane = new THREE.Mesh(planeGeometry, planeMaterial);
    groundPlane.position.set(GRID_SIZE / 2 - 0.5, -0.5, GRID_SIZE / 2 - 0.5);
    scene.add(groundPlane);
    groundPlaneRef.current = groundPlane;

    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshLambertMaterial();
    const instancedMesh = new THREE.InstancedMesh(geometry, material, MAX_VOXELS);
    instancedMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOXELS * 3), 3);
    instancedMesh.count = 0;
    instancedMesh.frustumCulled = false;
    scene.add(instancedMesh);
    instancedMeshRef.current = instancedMesh;
    
    const previewGeometry = new THREE.BoxGeometry(1, 1, 1);
    const previewMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, opacity: 0.5, transparent: true });
    const previewCube = new THREE.Mesh(previewGeometry, previewMaterial);
    previewCube.visible = false;
    scene.add(previewCube);
    previewCubeRef.current = previewCube;

    const previewFaceGeometry = new THREE.PlaneGeometry(1, 1);
    const previewFaceMaterial = new THREE.MeshBasicMaterial({ color: 0x00ffff, opacity: 0.7, transparent: true, side: THREE.DoubleSide });
    const previewFace = new THREE.Mesh(previewFaceGeometry, previewFaceMaterial);
    previewFace.visible = false;
    scene.add(previewFace);
    previewFaceRef.current = previewFace;

    const animate = () => {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (currentMount && rendererRef.current && cameraRef.current) {
        cameraRef.current.aspect = currentMount.clientWidth / currentMount.clientHeight;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(currentMount.clientWidth, currentMount.clientHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      currentMount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Configure controls based on active tool
  useEffect(() => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;

    if (activeTool === Tool.HAND) {
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
      if (previewCubeRef.current) previewCubeRef.current.visible = false;
      if (previewFaceRef.current) previewFaceRef.current.visible = false;
    } else {
      controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
    }
  }, [activeTool]);

  // Update InstancedMesh when voxels change
  useEffect(() => {
    if (!instancedMeshRef.current || !instancedMeshRef.current.instanceColor) return;

    const mesh = instancedMeshRef.current;
    const tempMatrix = new THREE.Matrix4();
    const tempColor = new THREE.Color();
    
    let i = 0;
    for (const [key, colorIndex] of voxels.entries()) {
      if (i >= MAX_VOXELS) break;
      const [x, y, z] = key.split(',').map(Number);
      tempMatrix.setPosition(x, y, z);
      mesh.setMatrixAt(i, tempMatrix);
      
      const colorHex = palette[colorIndex] || '#ffffff';
      tempColor.set(colorHex);
      mesh.instanceColor.setXYZ(i, tempColor.r, tempColor.g, tempColor.b);
      i++;
    }
    
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;

    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();

  }, [voxels, palette]);

  const getVoxelPositionFromIntersection = (point: THREE.Vector3, normal: THREE.Vector3, place: boolean): Vec3 => {
    const v = point.clone().addScaledVector(normal, place ? 0.5 : -0.5).floor();
    return [v.x, v.y, v.z];
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!mountRef.current || !cameraRef.current || !previewCubeRef.current || !previewFaceRef.current || !instancedMeshRef.current || !groundPlaneRef.current) return;

    previewCubeRef.current.visible = false;
    previewFaceRef.current.visible = false;
    if (activeTool === Tool.HAND) return;

    const rect = mountRef.current.getBoundingClientRect();
    const pointer = new THREE.Vector2();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    raycaster.current.setFromCamera(pointer, cameraRef.current);
    const intersects = raycaster.current.intersectObjects([instancedMeshRef.current, groundPlaneRef.current]);

    if (intersects.length > 0) {
        const intersection = intersects[0];
        if (!intersection.face || !intersection.point) return;
        
        const normal = intersection.face.normal;
        const onVoxel = intersection.object === instancedMeshRef.current;

        if (activeTool === Tool.EXTRUDE && onVoxel) {
            const pos = getVoxelPositionFromIntersection(intersection.point, normal, false);
            const voxelCenter = new THREE.Vector3(pos[0], pos[1], pos[2]);
            previewFaceRef.current.position.copy(voxelCenter).addScaledVector(normal, 0.501);
            previewFaceRef.current.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
            previewFaceRef.current.visible = true;
        } else if (activeTool === Tool.ADD) {
            const pos = getVoxelPositionFromIntersection(intersection.point, normal, true);
            previewCubeRef.current.position.set(pos[0], pos[1], pos[2]);
            previewCubeRef.current.scale.set(1, 1, 1);
            const material = previewCubeRef.current.material as THREE.MeshBasicMaterial;
            material.color.set(palette[activeColorIndex] || '#ffffff');
            material.opacity = 0.5;
            previewCubeRef.current.visible = true;
        } else { // REMOVE, COLOR, FILL, GROW, REMOVE_AREA
            if (onVoxel) {
                const pos = getVoxelPositionFromIntersection(intersection.point, normal, false);
                previewCubeRef.current.position.set(pos[0], pos[1], pos[2]);
                previewCubeRef.current.scale.set(1.01, 1.01, 1.01);
                const material = previewCubeRef.current.material as THREE.MeshBasicMaterial;
                material.color.set(0xffff00);
                material.opacity = 0.7;
                previewCubeRef.current.visible = true;
            }
        }
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool === Tool.HAND) return;
    if (!mountRef.current || !cameraRef.current || !instancedMeshRef.current || !groundPlaneRef.current) return;
    
    const rect = mountRef.current.getBoundingClientRect();
    const pointer = new THREE.Vector2();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.current.setFromCamera(pointer, cameraRef.current);
    const intersects = raycaster.current.intersectObjects([instancedMeshRef.current, groundPlaneRef.current]);

    if (intersects.length > 0) {
      const intersection = intersects[0];
       if (!intersection.point || !intersection.face || (intersection.object === groundPlaneRef.current && activeTool !== Tool.ADD)) return;

      const pos = getVoxelPositionFromIntersection(intersection.point, intersection.face.normal, false);
      const normal = intersection.face.normal.toArray() as Vec3;

      switch (activeTool) {
        case Tool.ADD:
          const placePos = getVoxelPositionFromIntersection(intersection.point, intersection.face.normal, true);
          onAdd(placePos, activeColorIndex);
          break;
        case Tool.REMOVE:
          onRemove(pos);
          break;
        case Tool.COLOR:
          onColor(pos, activeColorIndex);
          break;
        case Tool.FILL:
          onFill(pos, activeColorIndex);
          break;
        case Tool.REMOVE_AREA:
          onRemoveArea(pos);
          break;
        case Tool.EXTRUDE:
          onExtrude(pos, normal);
          break;
        case Tool.GROW:
          onGrow(pos);
          break;
        default:
          break;
      }
    }
  };

  return <div ref={mountRef} className="w-full h-full" onClick={handleClick} onPointerMove={handlePointerMove} />;
};

export default forwardRef(VoxelCanvas);
