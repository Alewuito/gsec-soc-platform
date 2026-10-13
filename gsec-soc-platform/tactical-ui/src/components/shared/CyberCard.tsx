import React from 'react';

export const CyberCard = ({
  children,
  className = '',
  isAlert = false,
}: {
  children: React.ReactNode;
  className?: string;
  isAlert?: boolean;
}) => {
  return (
    <div
      className={`relative rounded-none border transition-colors duration-200 ${
        isAlert
          ? 'bg-dark-900/95 border-alert-red/70 shadow-[0_0_24px_rgba(239,68,68,0.12)]'
          : 'bg-dark-900/90 border-dark-700/80 hover:border-dark-600'
      } p-4 ${className}`}
    >
      {children}
    </div>
  );
};
