import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import LeadManagement from './pages/LeadManagement';
import CampaignGenerator from './pages/CampaignGenerator';
import Settings from './pages/Settings';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Auth Endpoint */}
          <Route path="/login" element={<Login />} />

          {/* Secure Private Workspace Layout Wrapper */}
          <Route path="/" element={<Layout><Dashboard /></Layout>} />
          <Route path="/upload" element={<Layout><Upload /></Layout>} />
          <Route path="/leads" element={<Layout><LeadManagement /></Layout>} />
          <Route path="/campaign" element={<Layout><CampaignGenerator /></Layout>} />
          <Route path="/settings" element={<Layout><Settings /></Layout>} />

          {/* Default Routing Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
