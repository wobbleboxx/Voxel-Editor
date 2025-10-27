
import React, { useState, useRef } from 'react';
import { Tool } from './types';
import { useVoxelEngine } from './hooks/useVoxelEngine';
import Toolbar from './components/Toolbar';
import ColorPalette from './components/ColorPalette';
import VoxelCanvas, { VoxelCanvasHandle } from './components/VoxelCanvas';

const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState<Tool>(Tool.HAND);
  const [activeColorIndex, setActiveColorIndex] = useState(0);
  const voxelCanvasRef = useRef<VoxelCanvasHandle>(null);

  const {
    voxels,
    palette,
    isProcessing,
    addVoxel,
    removeVoxel,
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
  } = useVoxelEngine();

  const handleRemoveColor = (indexToRemove: number) => {
    const success = removePaletteColor(indexToRemove);
    if (success) {
      setActiveColorIndex(prev => {
        if (prev === indexToRemove) {
          return 0; // Reset to the first color if the active one was removed
        }
        if (prev > indexToRemove) {
          return prev - 1; // Shift index down if a color before it was removed
        }
        return prev; // No change needed
      });
    }
  };

  const handleExportPNG = () => {
    voxelCanvasRef.current?.exportPNG();
  };

  return (
    <div className="flex h-screen w-screen bg-gray-900 text-white">
      {isProcessing && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="text-xl font-bold">Processing...</div>
        </div>
      )}
      <Toolbar
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        saveScene={saveScene}
        loadScene={loadScene}
        clearScene={clearScene}
        optimizeScene={optimize}
        undo={undo}
        exportPNG={handleExportPNG}
      />
      <main className="flex-grow h-full">
        <VoxelCanvas
          ref={voxelCanvasRef}
          voxels={voxels}
          palette={palette}
          activeTool={activeTool}
          activeColorIndex={activeColorIndex}
          onAdd={addVoxel}
          onRemove={removeVoxel}
          onColor={colorVoxel}
          onFill={fill}
          onRemoveArea={removeArea}
          onExtrude={extrude}
          onGrow={grow}
        />
      </main>
      <ColorPalette
        palette={palette}
        activeColorIndex={activeColorIndex}
        setActiveColorIndex={setActiveColorIndex}
        onAddColor={addPaletteColor}
        onUpdateColor={updatePaletteColor}
        onRemoveColor={handleRemoveColor}
      />
    </div>
  );
};

export default App;
