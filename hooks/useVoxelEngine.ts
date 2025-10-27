
import { useState, useCallback } from 'react';
import { INITIAL_PALETTE } from '../constants';
import { Vec3 } from '../types';

const HISTORY_LIMIT = 50;

type HistoryState = {
  voxels: Map<string, number>;
  palette: string[];
};

export const useVoxelEngine = () => {
  const [voxels, setVoxels] = useState<Map<string, number>>(new Map());
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [palette, setPalette] = useState<string[]>(INITIAL_PALETTE);
  const [isProcessing, setIsProcessing] = useState(false);

  const posToKey = useCallback((pos: Vec3) => `${pos[0]},${pos[1]},${pos[2]}`, []);
  const keyToPos = useCallback((key: string): Vec3 => key.split(',').map(Number) as Vec3, []);

  const pushToHistory = useCallback((v: Map<string, number>, p: string[]) => {
    setHistory(h => [...h.slice(-HISTORY_LIMIT + 1), { voxels: v, palette: p }]);
  }, []);

  const addVoxel = useCallback((pos: Vec3, colorIndex: number) => {
    pushToHistory(voxels, palette);
    setVoxels(prev => new Map(prev).set(posToKey(pos), colorIndex));
  }, [voxels, palette, posToKey, pushToHistory]);

  const removeVoxel = useCallback((pos: Vec3) => {
    const key = posToKey(pos);
    if (voxels.has(key)) {
      pushToHistory(voxels, palette);
      setVoxels(prev => {
        const next = new Map(prev);
        next.delete(key);
        return next;
      });
    }
  }, [voxels, palette, posToKey, pushToHistory]);

  const getVoxel = useCallback((pos: Vec3) => voxels.get(posToKey(pos)), [voxels, posToKey]);

  const colorVoxel = useCallback((pos: Vec3, colorIndex: number) => {
    const key = posToKey(pos);
    if (voxels.has(key) && voxels.get(key) !== colorIndex) {
      pushToHistory(voxels, palette);
      setVoxels(prev => new Map(prev).set(key, colorIndex));
    }
  }, [voxels, palette, posToKey, pushToHistory]);

  const fill = useCallback((startPos: Vec3, newColorIndex: number) => {
    setIsProcessing(true);
    setTimeout(() => { 
      const targetColorIndex = getVoxel(startPos);
      if (targetColorIndex === undefined || targetColorIndex === newColorIndex) {
        setIsProcessing(false);
        return;
      }

      pushToHistory(voxels, palette);
      const newVoxels = new Map(voxels);
      const queue: Vec3[] = [startPos];
      const visited = new Set<string>([posToKey(startPos)]);

      while (queue.length > 0) {
        const currentPos = queue.shift()!;
        newVoxels.set(posToKey(currentPos), newColorIndex);

        const neighbors: Vec3[] = [
          [currentPos[0] + 1, currentPos[1], currentPos[2]],
          [currentPos[0] - 1, currentPos[1], currentPos[2]],
          [currentPos[0], currentPos[1] + 1, currentPos[2]],
          [currentPos[0], currentPos[1] - 1, currentPos[2]],
          [currentPos[0], currentPos[1], currentPos[2] + 1],
          [currentPos[0], currentPos[1], currentPos[2] - 1],
        ];

        for (const neighborPos of neighbors) {
          const key = posToKey(neighborPos);
          if (!visited.has(key) && newVoxels.get(key) === targetColorIndex) {
            visited.add(key);
            queue.push(neighborPos);
          }
        }
      }
      setVoxels(newVoxels);
      setIsProcessing(false);
    }, 10);
  }, [voxels, palette, getVoxel, posToKey, pushToHistory]);

  const removeArea = useCallback((startPos: Vec3) => {
    setIsProcessing(true);
    setTimeout(() => { 
      const targetColorIndex = getVoxel(startPos);
      if (targetColorIndex === undefined) {
        setIsProcessing(false);
        return;
      }
      
      pushToHistory(voxels, palette);
      const originalVoxels = voxels;
      const newVoxels = new Map(originalVoxels);
      const queue: Vec3[] = [startPos];
      const visited = new Set<string>([posToKey(startPos)]);

      while (queue.length > 0) {
        const currentPos = queue.shift()!;
        const currentKey = posToKey(currentPos);
        
        newVoxels.delete(currentKey);

        const neighbors: Vec3[] = [
          [currentPos[0] + 1, currentPos[1], currentPos[2]],
          [currentPos[0] - 1, currentPos[1], currentPos[2]],
          [currentPos[0], currentPos[1] + 1, currentPos[2]],
          [currentPos[0], currentPos[1] - 1, currentPos[2]],
          [currentPos[0], currentPos[1], currentPos[2] + 1],
          [currentPos[0], currentPos[1], currentPos[2] - 1],
        ];

        for (const neighborPos of neighbors) {
          const key = posToKey(neighborPos);
          if (!visited.has(key) && originalVoxels.get(key) === targetColorIndex) {
            visited.add(key);
            queue.push(neighborPos);
          }
        }
      }
      setVoxels(newVoxels);
      setIsProcessing(false);
    }, 10);
  }, [voxels, palette, getVoxel, posToKey, pushToHistory]);

  const extrude = useCallback((startPos: Vec3, normal: Vec3) => {
    setIsProcessing(true);
    setTimeout(() => {
        const startColorIndex = getVoxel(startPos);
        if (startColorIndex === undefined) {
            setIsProcessing(false);
            return;
        }

        const planarGroup: Vec3[] = [];
        const queue: Vec3[] = [startPos];
        const visited = new Set<string>([posToKey(startPos)]);
        
        const searchAxesIndices = [0, 1, 2].filter(i => normal[i] === 0);

        while (queue.length > 0) {
            const currentPos = queue.shift()!;
            planarGroup.push(currentPos);

            for (const axisIndex of searchAxesIndices) {
                 for (const direction of [-1, 1]) {
                    const neighborPos = [...currentPos] as Vec3;
                    neighborPos[axisIndex] += direction;

                    const key = posToKey(neighborPos);
                    if (!visited.has(key) && getVoxel(neighborPos) === startColorIndex) {
                        visited.add(key);
                        queue.push(neighborPos);
                    }
                 }
            }
        }
        
        const newVoxels = new Map(voxels);
        let extrudedCount = 0;
        for (const pos of planarGroup) {
            const newPos: Vec3 = [
                pos[0] + normal[0],
                pos[1] + normal[1],
                pos[2] + normal[2]
            ];
            const newPosKey = posToKey(newPos);
            
            if (!voxels.has(newPosKey)) {
                newVoxels.set(newPosKey, startColorIndex);
                extrudedCount++;
            }
        }
        
        if (extrudedCount > 0) {
            pushToHistory(voxels, palette);
            setVoxels(newVoxels);
        }

        setIsProcessing(false);
    }, 10);
  }, [voxels, palette, getVoxel, posToKey, pushToHistory]);

  const grow = useCallback((startPos: Vec3) => {
    setIsProcessing(true);
    setTimeout(() => {
      const targetColorIndex = getVoxel(startPos);
      if (targetColorIndex === undefined) {
        setIsProcessing(false);
        return;
      }
      
      const newVoxels = new Map(voxels);
      const voxelsToAdd = new Map<string, number>();

      const queue: Vec3[] = [startPos];
      const visited = new Set<string>([posToKey(startPos)]);
      const area = new Set<string>([posToKey(startPos)]);

      while (queue.length > 0) {
        const currentPos = queue.shift()!;
        const neighbors: Vec3[] = [
          [currentPos[0] + 1, currentPos[1], currentPos[2]], [currentPos[0] - 1, currentPos[1], currentPos[2]],
          [currentPos[0], currentPos[1] + 1, currentPos[2]], [currentPos[0], currentPos[1] - 1, currentPos[2]],
          [currentPos[0], currentPos[1], currentPos[2] + 1], [currentPos[0], currentPos[1], currentPos[2] - 1],
        ];
        for (const neighborPos of neighbors) {
          const key = posToKey(neighborPos);
          if (!visited.has(key) && voxels.get(key) === targetColorIndex) {
            visited.add(key);
            area.add(key);
            queue.push(neighborPos);
          }
        }
      }

      area.forEach(key => {
        const pos = keyToPos(key);
        const neighbors: Vec3[] = [
            [pos[0] + 1, pos[1], pos[2]], [pos[0] - 1, pos[1], pos[2]],
            [pos[0], pos[1] + 1, pos[2]], [pos[0], pos[1] - 1, pos[2]],
            [pos[0], pos[1], pos[2] + 1], [pos[0], pos[1], pos[2] - 1],
        ];
        for(const neighborPos of neighbors){
            const neighborKey = posToKey(neighborPos);
            if(!voxels.has(neighborKey)){
                voxelsToAdd.set(neighborKey, targetColorIndex);
            }
        }
      });
      
      if(voxelsToAdd.size > 0){
        pushToHistory(voxels, palette);
        voxelsToAdd.forEach((color, key) => newVoxels.set(key, color));
        setVoxels(newVoxels);
      }
      
      setIsProcessing(false);
    }, 10);
  }, [voxels, palette, getVoxel, posToKey, keyToPos, pushToHistory]);

  const optimize = useCallback(() => {
    setIsProcessing(true);
    setTimeout(() => {
      const originalVoxelCount = voxels.size;
      const newVoxels = new Map<string, number>();
      for (const [key, colorIndex] of voxels.entries()) {
        const pos = keyToPos(key);
        const neighbors = [
          getVoxel([pos[0] + 1, pos[1], pos[2]]), getVoxel([pos[0] - 1, pos[1], pos[2]]),
          getVoxel([pos[0], pos[1] + 1, pos[2]]), getVoxel([pos[0], pos[1] - 1, pos[2]]),
          getVoxel([pos[0], pos[1], pos[2] + 1]), getVoxel([pos[0], pos[1], pos[2] - 1]),
        ];
        if (neighbors.some(n => n === undefined)) {
          newVoxels.set(key, colorIndex);
        }
      }
      const newVoxelCount = newVoxels.size;
      const removedCount = originalVoxelCount - newVoxelCount;
      console.log(`Optimization removed ${removedCount} hidden voxels.`);
      setVoxels(newVoxels);
      setIsProcessing(false);
    }, 10);
  }, [voxels, getVoxel, keyToPos]);

  const saveScene = useCallback(() => {
    const sceneData = {
      palette: palette,
      voxels: Array.from(voxels.entries()).map(([key, colorIndex]) => {
        const [x, y, z] = keyToPos(key);
        return { x, y, z, c: colorIndex };
      }),
    };

    const data = JSON.stringify(sceneData, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'voxel-scene.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [voxels, palette, keyToPos]);

  const loadScene = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content) {
          alert("Failed to read file.");
          return;
      };
      
      try {
        const sceneData = JSON.parse(content);
        if (sceneData.palette && Array.isArray(sceneData.palette) && sceneData.voxels && Array.isArray(sceneData.voxels)) {
            setPalette(sceneData.palette);
            const newVoxels = new Map<string, number>();
            sceneData.voxels.forEach((voxel: { x: number; y: number; z: number; c: number }) => {
                if (typeof voxel.x === 'number' && typeof voxel.y === 'number' && typeof voxel.z === 'number' && typeof voxel.c === 'number') {
                    newVoxels.set(posToKey([voxel.x, voxel.y, voxel.z]), voxel.c);
                }
            });
            setHistory([]);
            setVoxels(newVoxels);
        } else {
            throw new Error("Invalid scene file format. Missing palette or voxels array.");
        }
      } catch (error) {
        console.error("Failed to load scene:", error);
        alert("Failed to load scene. The file must be a valid JSON scene file.");
      }
    };
    reader.readAsText(file);
  }, [posToKey]);
  
  const clearScene = useCallback(() => {
    if (voxels.size > 0) {
      pushToHistory(voxels, palette);
      setVoxels(new Map());
    }
  }, [voxels, palette, pushToHistory]);

  const undo = useCallback(() => {
    if (history.length === 0) return;
    const lastState = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setVoxels(lastState.voxels);
    setPalette(lastState.palette);
  }, [history]);

  const addPaletteColor = useCallback((color: string) => {
    pushToHistory(voxels, palette);
    setPalette(prev => [...prev, color]);
  }, [palette, voxels, pushToHistory]);

  const updatePaletteColor = useCallback((index: number, color: string) => {
    pushToHistory(voxels, palette);
    setPalette(prev => {
      const next = [...prev];
      if (index < next.length) {
        next[index] = color;
      }
      return next;
    });
  }, [palette, voxels, pushToHistory]);
  
  const removePaletteColor = useCallback((indexToRemove: number) => {
    const isColorInUse = Array.from(voxels.values()).includes(indexToRemove);
    if (isColorInUse) {
      alert('This color is in use. Re-color the voxels using it before removing it.');
      return false;
    }

    if (palette.length <= 1) {
      alert('Cannot remove the last color from the palette.');
      return false;
    }

    pushToHistory(voxels, palette);

    const newVoxels = new Map<string, number>();
    voxels.forEach((colorIndex, key) => {
      if (colorIndex > indexToRemove) {
        newVoxels.set(key, colorIndex - 1);
      } else {
        newVoxels.set(key, colorIndex);
      }
    });
    setVoxels(newVoxels);

    const newPalette = palette.filter((_, i) => i !== indexToRemove);
    setPalette(newPalette);
    
    return true;
  }, [voxels, palette, pushToHistory]);

  return {
    voxels,
    palette,
    isProcessing,
    addVoxel,
    removeVoxel,
    getVoxel,
    colorVoxel,
    fill,
    removeArea,
    extrude,
    grow,
    optimize,
    saveScene,
    loadScene,
    clearScene,
    undo,
    addPaletteColor,
    updatePaletteColor,
    removePaletteColor,
  };
};
