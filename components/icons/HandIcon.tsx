
import React from 'react';

const HandIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18.18 10.39A2.5 2.5 0 0 0 16.36 9h-5.83a2.5 2.5 0 0 0-2.21 1.25l-2.67 5.25a.5.5 0 0 0 .42.75h11.25a.5.5 0 0 0 .42-.75l-2.67-5.25z"/>
    <path d="M14.83 9a2.5 2.5 0 0 0-2-2.5h-.16a2.5 2.5 0 0 0-2.34 2.5"/>
    <path d="M5 14.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4.5"/>
  </svg>
);

export default HandIcon;