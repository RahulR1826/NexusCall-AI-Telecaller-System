import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import AppLayout from './components/Layout/WorkspaceLayout';
import Landing          from './pages/Welcome';
import Dashboard        from './pages/Overview';
import SignIn from './pages/SignIn';
import WorkspaceSettings from './pages/WorkspaceSettings';
import {AuthProvider,useAuth} from './context/AuthContext';
import {Loader2} from 'lucide-react';
import Campaign         from './pages/Campaign';
import PhoneCall        from './pages/PhoneCall';
import LiveCall         from './pages/LiveCall';
import Analytics        from './pages/Insights';
import CustomerFeedback from './pages/Feedback';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
      <Routes>
        {/* Landing page — no sidebar */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<SignIn/>}/>

        {/* App pages — inside sidebar layout */}
        <Route element={<ProtectedWorkspace />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/campaign"  element={<Campaign />} />
          <Route path="/live"      element={<LiveCall />} />
          <Route path="/phone"     element={<PhoneCall />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/feedback"  element={<CustomerFeedback />} />
          <Route path="/settings" element={<WorkspaceSettings/>}/>
          {/* Catch-all → dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
function ProtectedWorkspace(){const {user,loading}=useAuth(),location=useLocation();if(loading)return <div className="vi-loading vi-full-loading"><Loader2 className="animate-spin"/> Opening workspace…</div>;if(!user)return <Navigate to="/login" state={{from:location.pathname+location.search}} replace/>;return <AppLayout/>;}
