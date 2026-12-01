import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { RedirectIfAuthed, RequireAuth, RequireRole } from './auth/guards';
import Profile from './pages/Profile';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { PageTransition } from './components/motion';
import { ClinicGate } from './pages/doctor/ClinicSetup';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { Forbidden, NotFound } from './pages/StatusPages';
import FindDoctors from './pages/patient/FindDoctors';
import SearchClinics from './pages/patient/SearchClinics';
import ClinicDetail from './pages/patient/ClinicDetail';
import MyAppointments from './pages/patient/MyAppointments';
import Dashboard from './pages/doctor/Dashboard';
import Bookings from './pages/doctor/Bookings';
import PastAppointments from './pages/doctor/PastAppointments';
import EditClinic from './pages/doctor/EditClinic';

export default function App() {
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[2000] focus:rounded focus:bg-paper focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1" tabIndex={-1}>
        <AnimatePresence mode="wait" initial={false}>
          <PageTransition key={location.pathname}>
            <Routes location={location}>
              <Route path="/" element={<Landing />} />

              <Route element={<RedirectIfAuthed />}>
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
              </Route>

              <Route element={<RequireAuth />}>
                <Route path="/profile" element={<Profile />} />
              </Route>

              <Route element={<RequireRole role="PATIENT" />}>
                <Route path="/patient" element={<Navigate to="/patient/find" replace />} />
                <Route path="/patient/find" element={<FindDoctors />} />
                <Route path="/patient/search" element={<SearchClinics />} />
                <Route path="/patient/clinic/:doctorId" element={<ClinicDetail />} />
                <Route path="/patient/appointments" element={<MyAppointments />} />
              </Route>

              <Route element={<RequireRole role="DOCTOR" />}>
                <Route element={<ClinicGate />}>
                  <Route path="/doctor" element={<Dashboard />} />
                  <Route path="/doctor/bookings" element={<Bookings />} />
                  <Route path="/doctor/past" element={<PastAppointments />} />
                  <Route path="/doctor/clinic" element={<EditClinic />} />
                </Route>
                <Route path="/doctor/setup" element={<Navigate to="/doctor" replace />} />
              </Route>

              <Route path="/forbidden" element={<Forbidden />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </PageTransition>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  );
}
