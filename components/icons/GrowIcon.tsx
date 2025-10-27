
import React from 'react';

const GrowIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 21h-6m6 0v-6m0 6l-7-7M3 3h6M3 3v6m0-6l7 7"/>
  </svg>
);

export default GrowIcon;
