import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AppShell } from '@/components/AppShell';
import { DemoAppProvider } from '@/context/DemoAppProvider';
import { useDemoApp } from '@/context/demoAppContext';
import { queryClient } from '@/lib/api';
import { ChatPage } from '@/pages/ChatPage';
import { CameraTestPage } from '@/pages/CameraTestPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';

function AppRoutes() {
  const { authenticated } = useDemoApp();

  if (!authenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/chat" element={<ChatPage />} />
      </Route>
      <Route path="/camera-test" element={<CameraTestPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <DemoAppProvider>
          <AppRoutes />
        </DemoAppProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
