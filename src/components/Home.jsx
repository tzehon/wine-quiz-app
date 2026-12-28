import { useMemo } from 'react';
import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, ChevronRight, Flame,
  Play, RotateCcw, SlidersHorizontal, Target, Wine
} from 'lucide-react';
import { useCurrentTime } from '../hooks/useCurrentTime';
import { formatLocalDateKey, getProgressSummary } from '../utils/progressMetrics';
import { DAILY_COUNT } from '../quiz/daily';
import { QUIZ_MODES } from '../quiz/quizModes';

export function Home({
  progress,
  wineData,
  isReadOnly = false,
  onStartQuiz,
  onStartDaily,
  onPracticeMode,
  onStartReview,
  onNavigate
}) {
  const now = useCurrentTime();
  const stats = useMemo(
    () => getProgressSummary(progress, wineData, now),
    [now, progress, wineData]
  );
  const lastDaily = progress.stats.lastDaily;
  const playedToday = lastDaily?.date === formatLocalDateKey(now);
  const modes = QUIZ_MODES.filter(mode => progress.settings.enabledModes.includes(mode.id));
  const questions = progress.settings.questionsPerSession;

  return (
    <div className="home">
      <section className="hero">
        <div className="eyebrow">
          {playedToday ? <CheckCircle2 /> : <CalendarDays />}
          {playedToday ? 'Challenge complete' : 'Daily challenge'}
        </div>
        <h1>The Daily <em>Pour</em></h1>
        <p>
          {playedToday
            ? `Your first score today was ${lastDaily.score}/${lastDaily.total}. Try again for practice.`
            : `A fresh set of ${DAILY_COUNT} wine questions every day.`}
        </p>
        <div className="hero-actions">
          <button className="primary-btn" onClick={onStartDaily} disabled={isReadOnly}>
            {playedToday ? <RotateCcw /> : <Play fill="currentColor" />}
            {playedToday ? 'Play again' : 'Start daily quiz'}
          </button>
          <button className="secondary-btn" onClick={onStartQuiz} disabled={isReadOnly}>
            <SlidersHorizontal /> Custom quiz
          </button>
        </div>
      </section>

      <section className="quick-stats" aria-label="Your progress">
        <div className="stat-item">
          <span className="stat-icon flame"><Flame /></span>
          <span className="stat-value">{stats.streak.current}</span>
          <span className="stat-label">Day streak</span>
        </div>
        <div className="stat-item">
          <span className="stat-icon"><Wine /></span>
          <span className="stat-value">{stats.practicedCount}/{stats.catalogTotal}</span>
          <span className="stat-label">Wines practiced</span>
        </div>
        <div className="stat-item">
          <span className="stat-icon accuracy"><Target /></span>
          <span className="stat-value">
            {stats.accuracyPercent === null ? '—' : `${stats.accuracyPercent}%`}
          </span>
          <span className="stat-label">Accuracy</span>
        </div>
        <button className="text-btn" onClick={() => onNavigate('progress')}>
          View progress <ArrowRight />
        </button>
      </section>

      {stats.dueCount > 0 && (
        <button className="review-reminder" onClick={onStartReview} disabled={isReadOnly}>
          <RotateCcw /> Review {stats.dueCount} wine style{stats.dueCount === 1 ? '' : 's'}
          <ArrowRight />
        </button>
      )}

      <section className="practice-section">
        <div className="section-header">
          <h2>Practice by mode</h2>
          <button className="text-btn" onClick={() => onNavigate('study')} disabled={isReadOnly}>
            <BookOpen /> Study mode
          </button>
        </div>
        <div className="mode-grid">
          {modes.map(mode => (
            <button key={mode.id} className="mode-card" disabled={isReadOnly}
              onClick={() => onPracticeMode(mode.id)}>
              <span className={`mode-image ${mode.id}`} aria-hidden="true" />
              <span className="mode-copy">
                <span className="mode-name">{mode.name}</span>
                <span className="mode-desc">{mode.description}</span>
              </span>
              <ChevronRight />
            </button>
          ))}
        </div>
        <p className="round-length">{questions} questions per practice round</p>
      </section>
    </div>
  );
}
