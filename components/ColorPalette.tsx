import React, { useState, useEffect } from 'react';
import PlusIcon from './icons/PlusIcon';

interface ColorPaletteProps {
  palette: string[];
  activeColorIndex: number;
  setActiveColorIndex: (index: number) => void;
  onAddColor: (color: string) => void;
  onUpdateColor: (index: number, color: string) => void;
  onRemoveColor: (index: number) => void;
}

const ColorPalette: React.FC<ColorPaletteProps> = ({
  palette,
  activeColorIndex,
  setActiveColorIndex,
  onAddColor,
  onUpdateColor,
  onRemoveColor,
}) => {
  // State for the color being edited in the inputs
  const [editorColor, setEditorColor] = useState(palette[activeColorIndex] || '#000000');
  const [isUpdatingFromPicker, setIsUpdatingFromPicker] = useState(false);

  // When the active color changes, update the editor's color.
  useEffect(() => {
    if (activeColorIndex >= 0 && activeColorIndex < palette.length) {
      setEditorColor(palette[activeColorIndex]);
    }
  }, [activeColorIndex, palette]);

  const handleColorInputChange = (newColor: string) => {
    setEditorColor(newColor);
    setIsUpdatingFromPicker(true);
  };
  
  const handleColorInputBlur = () => {
      if (isUpdatingFromPicker && activeColorIndex >= 0 && activeColorIndex < palette.length && /^#[0-9A-F]{6}$/i.test(editorColor)) {
          onUpdateColor(activeColorIndex, editorColor);
      }
      setIsUpdatingFromPicker(false);
  };

  const handleHexInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newColor = e.target.value;
    setEditorColor(newColor);
    if (activeColorIndex >= 0 && activeColorIndex < palette.length && /^#[0-9A-F]{6}$/i.test(newColor)) {
      onUpdateColor(activeColorIndex, newColor);
    }
  };
  
  const handleAddColor = () => {
    if (/^#[0-9A-F]{6}$/i.test(editorColor)) {
      onAddColor(editorColor);
    } else {
      alert('Please enter a valid hex color to add.');
    }
  };

  return (
    <div className="w-64 bg-gray-800 p-4 border-l border-gray-700 flex flex-col">
      <h2 className="text-lg font-bold mb-3 text-gray-300">Color Palette</h2>
      <div className="grid grid-cols-6 gap-2 mb-4">
        {palette.map((color, index) => (
          <button
            key={index}
            onClick={() => setActiveColorIndex(index)}
            className={`w-8 h-8 rounded-full border-2 transition-transform duration-150 transform hover:scale-110 ${
              index === activeColorIndex ? 'border-white scale-110' : 'border-transparent'
            }`}
            style={{ backgroundColor: color }}
            title={color}
            aria-label={`Select color ${color}`}
          />
        ))}
        <button
          onClick={handleAddColor}
          className="w-8 h-8 rounded-full border-2 border-dashed border-gray-500 flex items-center justify-center text-gray-400 hover:bg-gray-700 hover:text-white transition-colors duration-150 transform hover:scale-110"
          title="Add new color"
          aria-label="Add new color"
        >
          <PlusIcon className="w-5 h-5" />
        </button>
      </div>
      
      <div className="mt-auto pt-4 border-t border-gray-700 space-y-3">
         <h3 className="text-md font-semibold text-gray-300">Manage Color</h3>
         <div className="flex items-center space-x-2">
            <input
                type="color"
                value={editorColor}
                onChange={(e) => handleColorInputChange(e.target.value)}
                onBlur={handleColorInputBlur}
                className="w-10 h-10 p-1 bg-gray-700 border border-gray-600 rounded cursor-pointer"
                title="Select color"
                aria-label="Color picker"
            />
            <input
                type="text"
                value={editorColor}
                onChange={handleHexInputChange}
                className="flex-grow px-2 py-1 bg-gray-900 border border-gray-600 rounded-md font-mono text-sm"
                maxLength={7}
                placeholder="#RRGGBB"
                aria-label="Hex color code"
            />
         </div>
         <button
            onClick={() => onRemoveColor(activeColorIndex)}
            disabled={palette.length <= 1}
            className="w-full px-4 py-2 text-sm font-medium rounded-md transition-colors duration-200 bg-red-800 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed"
          >
            Remove Selected Color
          </button>
      </div>
    </div>
  );
};

export default ColorPalette;