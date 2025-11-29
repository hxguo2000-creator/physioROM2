import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, useParams } from 'react-router-dom';
import { PatientListScreen, PatientDetailScreen } from './screens/PatientScreens';
import { AssessmentDetailScreen, ReportScreen } from './screens/AssessmentScreens';

// Wrapper components to extract params
const PatientDetailWrapper = () => {
    const { id } = useParams<{ id: string }>();
    return <PatientDetailScreen patientId={id!} />;
};

const AssessmentDetailWrapper = () => {
    const { id } = useParams<{ id: string }>();
    return <AssessmentDetailScreen assessmentId={id!} />;
};

const ReportWrapper = () => {
    const { id } = useParams<{ id: string }>();
    return <ReportScreen assessmentId={id!} />;
};

const App = () => {
  return (
    <HashRouter>
      <div className="max-w-md mx-auto min-h-screen bg-gray-50 shadow-2xl overflow-hidden relative">
        <Routes>
          <Route path="/" element={<PatientListScreen />} />
          <Route path="/patient/:id" element={<PatientDetailWrapper />} />
          <Route path="/assessment/:id" element={<AssessmentDetailWrapper />} />
          <Route path="/report/:id" element={<ReportWrapper />} />
        </Routes>
      </div>
    </HashRouter>
  );
};

export default App;