import { useState, useRef } from 'react';
import { QUIZ_MODES, QUIZ_QUESTION_COUNTS } from '../quiz/quizModes';

const difficultyOptions = [
  { id: 'easy', name: 'Easy', description: '3 choices' },
  { id: 'medium', name: 'Medium', description: '4 choices' },
  { id: 'hard', name: 'Hard', description: '5 choices' }
];

export function Settings({
  settings,
  lastUpdated,
  onRefresh,
  refreshing,
  isReadOnly = false,
  onUpdateSettings,
  onResetProgress,
  onExportProgress,
  onImportProgress,
  onToggleDarkMode,
  darkMode
}) {
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [dataError, setDataError] = useState(null);
  const [importSuccess, setImportSuccess] = useState(false);
  const fileInputRef = useRef(null);

  const handleModeToggle = (modeId) => {
    const newModes = settings.enabledModes.includes(modeId)
      ? settings.enabledModes.filter(m => m !== modeId)
      : [...settings.enabledModes, modeId];

    // Ensure at least one mode is enabled
    if (newModes.length > 0) {
      onUpdateSettings({ enabledModes: newModes });
    }
  };

  const handleDifficultyChange = (difficulty) => {
    onUpdateSettings({ difficulty });
  };

  const handleQuestionCountChange = (count) => {
    onUpdateSettings({ questionsPerSession: count });
  };

  const handleReset = () => {
    setDataError(null);
    setImportSuccess(false);
    try {
      onResetProgress();
    } catch {
      setDataError('Couldn’t reset progress. Your saved progress is unchanged.');
    }
    setShowResetConfirm(false);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDataError(null);
    setImportSuccess(false);
    const reader = new FileReader();
    reader.onerror = () => setDataError('Failed to read progress file');
    reader.onload = (event) => {
      try {
        const result = onImportProgress(event.target.result);
        if (result) {
          setImportSuccess(true);
          setDataError(null);
          setTimeout(() => setImportSuccess(false), 3000);
        } else {
          setDataError('Invalid progress file format');
        }
      } catch {
        setDataError('Couldn’t save this backup. Your current progress is unchanged.');
      }
    };
    reader.readAsText(file);

    // Reset input
    e.target.value = '';
  };

  return (
    <div className={`settings ${darkMode ? 'dark' : ''}`}>
      <h1>Settings</h1>

      <section className="settings-section">
        <h2>Appearance</h2>
        <div className="setting-item">
          <label className="setting-label">
            <span>Dark Mode</span>
            <button
              className={`toggle-btn ${darkMode ? 'active' : ''}`}
              onClick={onToggleDarkMode}
              disabled={isReadOnly}
              aria-pressed={darkMode}
              aria-label="Dark mode"
            >
              <span className="toggle-track">
                <span className="toggle-thumb" />
              </span>
            </button>
          </label>
        </div>
      </section>

      <section className="settings-section">
        <h2>Quiz Modes</h2>
        <p className="section-description">Enable or disable quiz modes</p>
        <div className="mode-toggles">
          {QUIZ_MODES.map(mode => (
            <label key={mode.id} className="setting-item checkbox-item">
              <input
                type="checkbox"
                checked={settings.enabledModes.includes(mode.id)}
                onChange={() => handleModeToggle(mode.id)}
                disabled={isReadOnly}
              />
              <span>{mode.name}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h2>Difficulty</h2>
        <p className="section-description">Applies to Category Match, Description Match, Origin Match and style reviews.</p>
        <div className="difficulty-options">
          {difficultyOptions.map(option => (
            <button
              key={option.id}
              className={`difficulty-btn ${settings.difficulty === option.id ? 'selected' : ''}`}
              onClick={() => handleDifficultyChange(option.id)}
              disabled={isReadOnly}
              aria-pressed={settings.difficulty === option.id}
            >
              <span className="difficulty-name">{option.name}</span>
              <span className="difficulty-desc">{option.description}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h2>Default Questions per Session</h2>
        <div className="question-count-options">
          {QUIZ_QUESTION_COUNTS.map(count => (
            <button
              key={count}
              className={`count-btn ${settings.questionsPerSession === count ? 'selected' : ''}`}
              onClick={() => handleQuestionCountChange(count)}
              disabled={isReadOnly}
              aria-pressed={settings.questionsPerSession === count}
            >
              {count}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h2>Data Management</h2>

        <p className="section-description">Progress stays on this device. Importing a backup replaces your current progress.</p>
        <div className="data-actions">
          <button className="action-btn export" onClick={onExportProgress}>
            Export Progress
          </button>

          <button className="action-btn import" onClick={handleImportClick}>
            Import Progress
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          {isReadOnly && (
            <p className="tracking-note">
              Export this newer progress file before importing or resetting it.
            </p>
          )}

          {dataError && (
            <p role="alert" className="error-message">{dataError}</p>
          )}
          {importSuccess && (
            <p role="status" className="success-message">Progress imported successfully!</p>
          )}
        </div>

        <div className="danger-zone">
          {!showResetConfirm ? (
            <button
              className="action-btn danger"
              onClick={() => setShowResetConfirm(true)}
            >
              Reset All Progress
            </button>
          ) : (
            <div className="confirm-reset">
              <p>Are you sure? This cannot be undone.</p>
              <div className="confirm-buttons">
                <button className="action-btn danger" onClick={handleReset}>
                  Yes, Reset
                </button>
                <button
                  className="action-btn cancel"
                  onClick={() => setShowResetConfirm(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="settings-section about">
        <h2>About</h2>
        <p>Wine Quiz App - Learn wine categories and varietals</p>
        <p className="version">Version 1.0</p>
        {lastUpdated && (
          <div className="section-header">
            <span>Wine data updated {lastUpdated}</span>
            {onRefresh && (
              <button className="text-btn" disabled={refreshing} onClick={onRefresh}>
                {refreshing ? 'Refreshing…' : 'Refresh'}
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
