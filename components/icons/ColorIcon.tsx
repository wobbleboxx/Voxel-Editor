
import React from 'react';

const ColorIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.7 4.3a2.15 2.15 0 0 0-3 0L7 15l-4 4 4-1 11-11.2a2.15 2.15 0 0 0 0-3z"/>
    <path d="M6 14l-2 2"/>
    <path d="M19 8l-2 2"/>
  </svg>
);

export default ColorIcon;