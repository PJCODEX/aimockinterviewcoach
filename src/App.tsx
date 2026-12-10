import { useState } from 'react';
import { AppView, InterviewSetup, PerformanceReport, PracticeMode } from './types/interview';
import {
  clearReports,
  DEFAULT_SETUP,
  loadReports,
  loadSavedProfile,
  saveProfileDefaults,
  saveReport,
} from './utils/storage';
import { parseResumeText } from './utils/resumeParser';
import { useMediaDevices } from './hooks/useMediaDevices';
import { DashboardView } from './components/DashboardView';
import { SetupView } from './components/SetupView';
import { GreenRoomView } from './components/GreenRoomView';
import { InterviewRoomView } from './components/InterviewRoomView';
import { PerformanceView } from './components/PerformanceView';

export function App() {
  const [view, setView] = useState<AppView>('dashboard');
  const [setup, setSetup] = useState<InterviewSetup>(() => {
    const saved = loadSavedProfile();
    const merged: InterviewSetup = {
      ...DEFAULT_SETUP,
      ...saved,
    };
    if (merged.resumeText) {
      merged.parsedResume = parseResumeText(merged.resumeText);
    }
    return merged;
  });

  const [reports, setReports] = useState<PerformanceReport[]>(() => loadReports());
  const [activeReport, setActiveReport] = useState<PerformanceReport | null>(null);

  const media = useMediaDevices();

  const handleSelectMode = (mode: PracticeMode) => {
    setSetup((prev) => ({
      ...prev,
      mode,
      category:
        mode === 'resume'
          ? 'Resume-Based Interview'
          : prev.category === 'Resume-Based Interview'
            ? 'General Interview'
            : prev.category,
    }));
    setView('setup');
  };

  const handleSetupContinue = () => {
    saveProfileDefaults(setup);
    setView('greenroom');
  };

  const handleFinishReport = (report: PerformanceReport) => {
    media.stopAllMedia();
    saveReport(report);
    setReports(loadReports());
    setActiveReport(report);
    setView('report');
  };

  const handleClearHistory = () => {
    clearReports();
    setReports([]);
    setActiveReport(null);
  };

  if (view === 'setup') {
    return (
      <SetupView
        setup={setup}
        onChange={setSetup}
        onBack={() => setView('dashboard')}
        onContinue={handleSetupContinue}
      />
    );
  }

  if (view === 'greenroom') {
    return (
      <GreenRoomView
        setup={setup}
        stream={media.stream}
        cameraEnabled={media.cameraEnabled}
        micEnabled={media.micEnabled}
        permissionState={media.permissionState}
        errorMessage={media.errorMessage}
        audioLevel={media.audioLevel}
        onRequestPermissions={media.requestPermissions}
        onToggleCamera={media.toggleCamera}
        onToggleMic={media.toggleMic}
        onBack={() => {
          media.stopAllMedia();
          setView('setup');
        }}
        onJoinInterview={() => setView('interview')}
      />
    );
  }

  if (view === 'interview') {
    return (
      <InterviewRoomView
        setup={setup}
        stream={media.stream}
        cameraEnabled={media.cameraEnabled}
        micEnabled={media.micEnabled}
        audioLevel={media.audioLevel}
        onToggleCamera={media.toggleCamera}
        onToggleMic={media.toggleMic}
        onFinishReport={handleFinishReport}
      />
    );
  }

  if (view === 'report' || view === 'performance') {
    return (
      <PerformanceView
        activeReport={activeReport}
        allReports={reports}
        onSelectReport={(rep) => setActiveReport(rep)}
        onBackDashboard={() => setView('dashboard')}
        onPracticeAgain={() => setView('setup')}
        onClearHistory={handleClearHistory}
      />
    );
  }

  return (
    <DashboardView
      studentName={setup.studentName}
      reports={reports}
      onSelectMode={handleSelectMode}
      onOpenPerformance={() => {
        setActiveReport(reports[0] || null);
        setView('performance');
      }}
    />
  );
}

export default App;
