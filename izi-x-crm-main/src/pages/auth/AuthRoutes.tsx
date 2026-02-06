import React from 'react';
import type { FC } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTE_PATHS } from '@/src/core';
import { PublicLayoutView } from './views/PublicLayoutView';
import { AuthGuard } from './AuthGuard';
import { EmailGuard } from './EmailGuard';
import { Intro } from './routes/intro/Intro';
import { Register } from './routes/register/Register';
import { LoginPassword } from './routes/login-password/LoginPassword';
import { LoginOtp } from './routes/login-otp/LoginOtp';
import { CreateOrganization } from './routes/onboarding/CreateOrganization';

export const AuthRoutes: FC = () => {
  return (
    <PublicLayoutView>
      <Routes>
        <Route index element={<Intro />} />
        <Route element={<EmailGuard />}>
          <Route path={ROUTE_PATHS.auth.relative.register} element={<Register />} />
          <Route path={ROUTE_PATHS.auth.relative.password} element={<LoginPassword />} />
          <Route path={ROUTE_PATHS.auth.relative.otp} element={<LoginOtp />} />
        </Route>
        <Route element={<AuthGuard />}>
          <Route path={ROUTE_PATHS.auth.relative.onboarding} element={<CreateOrganization />} />
        </Route>
        <Route path="*" element={<Navigate to={ROUTE_PATHS.auth.base} replace />} />
      </Routes>
    </PublicLayoutView>
  );
};
