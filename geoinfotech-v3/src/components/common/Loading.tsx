import React from 'react';

interface LoadingProps {
  message?: string;
  fullScreen?: boolean;
}

export default function Loading({ message = 'Loading...', fullScreen = false }: LoadingProps) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-4">
      <div className="relative">
        <div className="w-10 h-10 border-2 border-geo-dark-600 rounded-full" />
        <div className="absolute inset-0 w-10 h-10 border-2 border-transparent border-t-geo-500 rounded-full animate-spin" />
      </div>
      <p className="text-sm text-geo-dark-400 font-body">{message}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-geo-dark-950 flex items-center justify-center z-50">
        {content}
      </div>
    );
  }

  return <div className="flex items-center justify-center py-20">{content}</div>;
}
