import React from 'react';
import type { FC } from 'react';
import { Spin } from 'antd';

interface AppLoadingProps {
  fullscreen?: boolean;
}

export const AppLoading: FC<AppLoadingProps> = ({ fullscreen = true }) => {
  if (fullscreen) {
    return <Spin spinning={true} fullscreen={true} size="large" />;
  }

  return (
    <div className="flex-1 flex items-center justify-center w-full h-full">
      <Spin spinning={true} size="default" />
    </div>
  );
};
