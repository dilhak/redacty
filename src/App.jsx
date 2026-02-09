import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HomePage } from './HomePage';
import { UploadScreen } from './UploadScreen';
import { RedactViewer } from './RedactViewer';
import { InspectPage } from './InspectPage';
import { HowItWorks } from './HowItWorks';
import { PrivacyPolicy } from './PrivacyPolicy';

const WARNING = 'Redactions are permanent. The exported PDF contains images only and cannot be searched or reversed.';

function RedactFlow() {
  const [session, setSession] = useState(null);
  if (session) {
    return <RedactViewer session={session} onClose={() => setSession(null)} warningText={WARNING} />;
  }
  return <UploadScreen onUploaded={setSession} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/redact" element={<RedactFlow />} />
        <Route path="/inspect" element={<InspectPage />} />
      </Routes>
    </BrowserRouter>
  );
}
