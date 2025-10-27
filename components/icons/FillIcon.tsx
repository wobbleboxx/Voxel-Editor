
import React from 'react';

const FillIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5.25A.75.75 0 0 1 12.75 6v1.5h3.5a.75.75 0 0 1 0 1.5h-13a.75.75 0 0 1 0-1.5h3.5V6A.75.75 0 0 1 12 5.25z"/>
    <path d="M6 10v6a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3v-6"/>
    <path d="M15 10l-3-3-3 3"/>
  </svg>
);

export default FillIcon;