import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Navigation } from './Navigation';
import { Home } from './Home';
import { QuizModeSelector } from './QuizModeSelector';
import { QuizEngine } from './QuizEngine';
import { QuizResults } from './QuizResults';
import { StudyMode } from './StudyMode';
import { ProgressDashboard } from './ProgressDashboard';
import { Settings } from './Settings';
import { useWineData } from '../hooks/useWineData';
import { PronunciationContext } from '../hooks/usePronunciation';
import { useProgress } from '../hooks/useProgress';
import { DAILY_COUNT } from '../quiz/daily';
import { formatLocalDateKey } from '../utils/progressMetrics';
import { selectDueWines } from '../utils/spacedRepetition';

function createSessionId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `quiz-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function App() {
  const contentRef = useRef(null);
  const [currentView, setCurrentView] = useState('home');
  const [quizState, setQuizState] = useState('idle'); // idle, configuring, playing, results
  const [quizConfig, setQuizConfig] = useState({
    selectedModes: [],
    selectedCategories: [],
    questionCount: 10,
    sessionKind: 'practice',
    sessionId: null,
    targetWineNames: []
  });
  const [quizResults, setQuizResults] = useState(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  const {
    wineData,
    pronunciations,
    loading,
    error,
    lastUpdated,
    refresh,
    getAllStyles,
    getAllWines
  } = useWineData();

  const {
    progress,
    isReadOnly,
    saveFailed,
    recordQuizAnswer,
    completeQuiz,
    updateSettings,
    toggleDarkMode,
    resetProgress,
    exportProgress,
    importProgress,
    markWineStudyStatus
  } = useProgress();
  const allWines = useMemo(() => getAllWines(), [getAllWines]);

  // Monitor online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Apply dark mode to document
  useEffect(() => {
    document.body.classList.toggle('dark-mode', progress.settings.darkMode);
  }, [progress.settings.darkMode]);

  useEffect(() => {
    if (currentView === 'quiz' && quizState === 'playing') return;
    contentRef.current?.focus({ preventScroll: true });
    document.documentElement.scrollTop = 0;
  }, [currentView, quizState]);

  const practiceConfig = () => ({
    selectedModes: [...progress.settings.enabledModes],
    selectedCategories: getAllStyles().map(style => style.id),
    questionCount: progress.settings.questionsPerSession,
    sessionKind: 'practice'
  });

  const openQuizConfigurator = () => {
    setQuizConfig(practiceConfig());
    setCurrentView('quiz');
    setQuizState('configuring');
  };

  const handleNavigate = (view) => {
    if (view === 'quiz') {
      openQuizConfigurator();
      return;
    }

    setCurrentView(view);
    setQuizState('idle');
  };

  const startSession = (config) => {
    if (isReadOnly) return;
    setQuizConfig({ ...config, sessionId: createSessionId() });
    setQuizResults(null);
    setCurrentView('quiz');
    setQuizState('playing');
  };

  const startDaily = () => startSession({
    ...practiceConfig(),
    sessionKind: 'daily',
    dailyDate: formatLocalDateKey(new Date()),
    questionCount: DAILY_COUNT
  });

  const startMode = (mode) => startSession({ ...practiceConfig(), selectedModes: [mode] });

  const startStyleReview = (wineNames) => {
    if (wineNames.length === 0) return;
    startSession({
      selectedModes: ['category-match'],
      selectedCategories: [],
      questionCount: wineNames.length,
      sessionKind: 'review',
      targetWineNames: wineNames
    });
  };

  const handleStartReview = () => {
    const due = selectDueWines(progress.wineProgress, allWines, new Date());
    startStyleReview(due.slice(0, progress.settings.questionsPerSession).map(wine => wine.name));
  };

  const retryQuestions = (questions) => startSession({
    ...practiceConfig(),
    sessionKind: 'retry',
    questionCount: questions.length,
    retryQuestions: questions
  });

  const handleQuizAnswer = useCallback((outcome) => {
    recordQuizAnswer(outcome);
  }, [recordQuizAnswer]);

  const handleQuizComplete = useCallback((results) => {
    setQuizResults(results);
    setQuizState('results');
    completeQuiz({
      sessionId: results.sessionId,
      kind: results.sessionKind,
      dailyDate: quizConfig.dailyDate,
      score: results.score,
      total: results.total,
      completedAt: new Date().toISOString()
    });
  }, [completeQuiz, quizConfig.dailyDate]);

  const handleExitQuiz = () => handleNavigate('home');

  const renderContent = () => {
    if (loading && !wineData) {
      return (
        <div className="loading-screen">
          <div className="loading-spinner" />
          <p>Loading wine data...</p>
        </div>
      );
    }

    if (error && !wineData) {
      return (
        <div className="error-screen">
          <h1>Unable to load the wine library</h1>
          <p role="alert">{error}</p>
          <button className="primary-btn" onClick={refresh}>Retry</button>
        </div>
      );
    }

    // Quiz flow
    if (currentView === 'quiz') {
      if (quizState === 'configuring') {
        return (
          <QuizModeSelector
            enabledModes={progress.settings.enabledModes}
            selectedModes={quizConfig.selectedModes}
            onModesChange={(modes) => setQuizConfig(prev => ({ ...prev, selectedModes: modes }))}
            categories={getAllStyles()}
            selectedCategories={quizConfig.selectedCategories}
            onCategoriesChange={(cats) => setQuizConfig(prev => ({ ...prev, selectedCategories: cats }))}
            questionCount={quizConfig.questionCount}
            onQuestionCountChange={(count) => setQuizConfig(prev => ({ ...prev, questionCount: count }))}
            onStartQuiz={() => startSession(quizConfig)}
            darkMode={progress.settings.darkMode}
          />
        );
      }

      if (quizState === 'playing') {
        return (
          <QuizEngine
            selectedModes={quizConfig.selectedModes}
            selectedCategories={quizConfig.selectedCategories}
            questionCount={quizConfig.questionCount}
            wineData={wineData}
            difficulty={progress.settings.difficulty}
            sessionKind={quizConfig.sessionKind}
            sessionId={quizConfig.sessionId}
            targetWineNames={quizConfig.targetWineNames}
            dailyDate={quizConfig.dailyDate}
            retryQuestions={quizConfig.retryQuestions}
            onAnswer={handleQuizAnswer}
            onComplete={handleQuizComplete}
            onExit={handleExitQuiz}
            onReconfigure={openQuizConfigurator}
            darkMode={progress.settings.darkMode}
            onToggleDarkMode={toggleDarkMode}
          />
        );
      }

      if (quizState === 'results') {
        return (
          <QuizResults
            results={quizResults}
            wineProgress={progress.wineProgress}
            onMarkStudyStatus={markWineStudyStatus}
            isReadOnly={isReadOnly}
            onPlayAgain={() => startSession(quizConfig)}
            onRetryMistakes={startStyleReview}
            onRetryQuestions={retryQuestions}
            onGoHome={handleExitQuiz}
            sessionKind={quizResults.sessionKind}
          />
        );
      }
    }

    switch (currentView) {
      case 'study':
        return (
          <StudyMode
            wineData={wineData}
            progress={progress}
            onMarkStudyStatus={markWineStudyStatus}
            isReadOnly={isReadOnly}
            onReview={startStyleReview}
          />
        );

      case 'progress':
        return (
          <ProgressDashboard
            onStartReview={handleStartReview}
            onPracticeMode={startMode}
            isReadOnly={isReadOnly}
            progress={progress}
            wineData={wineData}
          />
        );

      case 'settings':
        return (
          <Settings
            lastUpdated={lastUpdated}
            refreshing={loading}
            onRefresh={isOnline ? refresh : null}
            settings={progress.settings}
            isReadOnly={isReadOnly}
            onUpdateSettings={updateSettings}
            onResetProgress={resetProgress}
            onExportProgress={exportProgress}
            onImportProgress={importProgress}
            onToggleDarkMode={toggleDarkMode}
            darkMode={progress.settings.darkMode}
          />
        );

      default:
        return (
          <Home
            progress={progress}
            wineData={wineData}
            isReadOnly={isReadOnly}
            onStartQuiz={openQuizConfigurator}
            onStartDaily={startDaily}
            onPracticeMode={startMode}
            onStartReview={handleStartReview}
            onNavigate={handleNavigate}
          />
        );
    }
  };

  return (
    <div className={`app ${progress.settings.darkMode ? 'dark' : ''}`}>
      {isReadOnly && (
        <div className="offline-banner" role="status">
          Progress was created by a newer app version. This copy is read-only to keep it safe.
        </div>
      )}
      {saveFailed && !isReadOnly && (
        <div className="offline-banner" role="status">
          This browser couldn’t save your changes. Export your progress before leaving.
          <button className="text-btn" onClick={exportProgress}>Export now</button>
        </div>
      )}
      {wineData && (!isOnline || error) && (
        <div className="offline-banner" role="status">
          {isOnline ? 'Could not refresh. Using the saved wine library.' : 'Offline · Using the saved wine library.'}
          {isOnline && <button className="text-btn" onClick={refresh}>Retry</button>}
        </div>
      )}

      {quizState !== 'playing' && (
        <Navigation
          isReadOnly={isReadOnly}
          currentView={currentView}
          onNavigate={handleNavigate}
          darkMode={progress.settings.darkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      )}

      <main ref={contentRef} tabIndex={-1} className={quizState === 'playing' ? 'playing' : 'main-content'}>
        <PronunciationContext value={pronunciations}>
          {renderContent()}
        </PronunciationContext>
      </main>
    </div>
  );
}
