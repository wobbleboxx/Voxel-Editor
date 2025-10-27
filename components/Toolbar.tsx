
import React, { useRef } from 'react';
import { Tool } from '../types';

interface ToolbarProps {
  activeTool: Tool;
  setActiveTool: (tool: Tool) => void;
  saveScene: () => void;
  loadScene: (file: File) => void;
  clearScene: () => void;
  optimizeScene: () => void;
  undo: () => void;
  exportPNG: () => void;
}

const ToolButton: React.FC<{
  label: string;
  isActive: boolean;
  onClick: () => void;
}> = ({ label, isActive, onClick }) => (
  <button
    onClick={onClick}
    title={label}
    className={`p-2 rounded-md text-sm font-medium transition-colors duration-200 ${
      isActive ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600'
    }`}
  >
    {label}
  </button>
);

const ActionButton: React.FC<{
  label: string;
  onClick: () => void;
  className?: string;
}> = ({ label, onClick, className }) => (
    <button
        onClick={onClick}
        className={`w-full px-4 py-2 text-sm font-medium rounded-md transition-colors duration-200 bg-gray-700 hover:bg-gray-600 ${className}`}
    >
        {label}
    </button>
);


const Toolbar: React.FC<ToolbarProps> = ({
  activeTool,
  setActiveTool,
  saveScene,
  loadScene,
  clearScene,
  optimizeScene,
  undo,
  exportPNG,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      loadScene(file);
    }
  };
  
  const toolData = [
    { tool: Tool.HAND, label: 'Pan' },
    { tool: Tool.ADD, label: 'Add' },
    { tool: Tool.REMOVE, label: 'Remove' },
    { tool: Tool.COLOR, label: 'Color' },
    { tool: Tool.FILL, label: 'Fill' },
    { tool: Tool.REMOVE_AREA, label: 'Erase Area' },
    { tool: Tool.EXTRUDE, label: 'Extrude' },
    { tool: Tool.GROW, label: 'Grow' },
  ];

  return (
    <div className="w-64 bg-gray-800 p-4 flex flex-col space-y-6">
      <div>
        <h2 className="text-lg font-bold mb-3 text-gray-300">Tools</h2>
        <div className="grid grid-cols-2 gap-2">
          {toolData.map(({ tool, label }) => (
            <ToolButton
              key={tool}
              label={label}
              isActive={activeTool === tool}
              onClick={() => setActiveTool(tool)}
            />
          ))}
        </div>
      </div>
      <div>
        <h2 className="text-lg font-bold mb-3 text-gray-300">Actions</h2>
        <div className="space-y-2">
            <ActionButton label="Undo" onClick={undo} />
            <ActionButton label="Save Scene" onClick={saveScene} />
            <ActionButton label="Load Scene" onClick={handleLoadClick} />
            <ActionButton label="Export PNG" onClick={exportPNG} />
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".json"
                className="hidden"
            />
        </div>
      </div>
       <div>
        <h2 className="text-lg font-bold mb-3 text-gray-300">Scene Operations</h2>
        <div className="space-y-2">
          <ActionButton label="Optimize" onClick={optimizeScene} />
          <ActionButton label="Clear All" onClick={clearScene} className="bg-red-800 hover:bg-red-700"/>
        </div>
      </div>
    </div>
  );
};

export default Toolbar;
