import { StrictMode, Suspense } from 'react';
import type { FC, ReactNode } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import {
  ROUTE_PATHS,
  MultiregionProvider,
  LocaleProvider,
  ThemeProvider,
  AntdConfigProvider,
  ErrorBoundary,
  AuthRoutes,
  CrmRoutes,
  AuthProvider,
} from '@/src/core';
import { SnackbarProvider, AppLoading } from '@/src/components';

const AppRoutes: FC = () => {
  return (
    <Routes>
      <Route path={`${ROUTE_PATHS.auth.base}/*`} element={<AuthRoutes />} />
      <Route path="/*" element={<CrmRoutes />} />
    </Routes>
  );
};

function AppContent(): ReactNode {
  return (
    <Suspense fallback={<AppLoading />}>
      <MultiregionProvider>
        <SnackbarProvider>
          <AntdConfigProvider>
            <AppRoutes />
          </AntdConfigProvider>
        </SnackbarProvider>
      </MultiregionProvider>
    </Suspense>
  );
}

export const App: FC = () => (
  <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <LocaleProvider>
            <ErrorBoundary>
              <AppContent />
            </ErrorBoundary>
          </LocaleProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>
);
