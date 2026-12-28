import { ChevronRight } from 'lucide-react';
import { QUIZ_MODES } from '../quiz/quizModes';
import { useMemo } from 'react';
import { useCurrentTime } from '../hooks/useCurrentTime';
import {
  buildActivityCalendar,
  getProgressSummary
} from '../utils/progressMetrics';

export function ProgressDashboard({ progress, wineData, onStartReview, onPracticeMode, isReadOnly }) {
  const now = useCurrentTime();
  const stats = useMemo(
    () => getProgressSummary(progress, wineData, now),
    [now, progress, wineData]
  );
  const streakCalendar = useMemo(
    () => buildActivityCalendar(progress.streakData.activityDates, now),
    [now, progress.streakData.activityDates]
  );
  const firstDay = new Date(`${streakCalendar[0].date}T12:00:00`);
  const dateFormat = { month: 'short', day: 'numeric' };
  const practicedModes = QUIZ_MODES.filter(mode => progress.stats.byMode?.[mode.id]?.answered > 0);
  const trackedQuestions = stats.totalQuestions - stats.untrackedQuestionCount;

  return (
    <div className="progress-dashboard">
      <h1>Your Progress</h1>

      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-value">
            {stats.accuracyPercent === null ? '—' : `${stats.accuracyPercent}%`}
          </div>
          <div className="stat-label">Tracked Accuracy</div>
          <div className="stat-sublabel">
            {stats.accuracyPercent === null
              ? 'Answer a quiz to begin accuracy tracking'
              : 'Accuracy since tracking began'}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{stats.practicedCount}/{stats.catalogTotal}</div>
          <div className="stat-label">Wines Practiced</div>
        </div>

        <div className="stat-card streak">
          <div className="stat-value">{stats.streak.current}</div>
          <div className="stat-label">Day Streak</div>
          <div className="stat-sublabel">Best: {stats.streak.longest}</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{stats.dueCount}</div>
          <div className="stat-label">Style Reviews Due</div>
          <div className="stat-sublabel">{stats.scheduledCount} scheduled</div>
          {stats.dueCount > 0 && (
            <button className="text-btn" disabled={isReadOnly} onClick={onStartReview}>Review now <ChevronRight /></button>
          )}
        </div>
      </div>

      {practicedModes.length > 0 && (
        <section className="progress-section">
          <h2>Accuracy by mode</h2>
          {practicedModes.map(mode => {
            const { correct, answered } = progress.stats.byMode[mode.id];
            const enabled = progress.settings.enabledModes.includes(mode.id);
            return (
              <div key={mode.id} className="mode-stats">
                <span aria-hidden="true" className={`mode-image ${mode.id}`} />
                <span>{mode.name}<small>{correct} of {answered} correct</small></span>
                <strong>{Math.round(correct / answered * 100)}%</strong>
                {enabled && (
                  <button className="text-btn" disabled={isReadOnly} onClick={() => onPracticeMode(mode.id)}
                    aria-label={`Practice ${mode.name}`}>Practice <ChevronRight /></button>
                )}
              </div>
            );
          })}
        </section>
      )}

      <section className="progress-section">
        <h2>Category Practice</h2>
        <div className="category-progress-list">
          {stats.categoryCoverage.map(category => {
            const practicePercent = category.total > 0
              ? Math.round((category.practiced / category.total) * 100)
              : 0;
            const answerStats = progress.categoryProgress[category.id];

            return (
              <div key={category.id} className="category-progress-item">
                <div className="category-header">
                  <span
                    className="category-dot"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="category-name">{category.name}</span>
                  <span className="category-stats">
                    {category.practiced}/{category.total} {category.total === 1 ? 'wine' : 'wines'}
                  </span>
                </div>
                <div className="progress-bar-container">
                  <div
                    className="progress-bar-fill"
                    style={{
                      width: `${practicePercent}%`,
                      backgroundColor: `color-mix(in srgb, ${category.color} 55%, var(--ink))`
                    }}
                  />
                </div>
                <div className="category-footer">
                  <span className="mastery-percent">{practicePercent}% practiced</span>
                  <span className="answer-stats">
                    {answerStats?.timesCorrect || 0} correct / {answerStats?.timesIncorrect || 0} incorrect
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="progress-section">
        <div className="section-header calendar-header">
          <h2>Activity Calendar</h2>
          <span className="calendar-range">
            {firstDay.toLocaleDateString('en', dateFormat)} – {now.toLocaleDateString('en', dateFormat)}
          </span>
        </div>
        <div className="streak-calendar">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day =>
            <span key={day} className="weekday" aria-hidden="true">{day}</span>
          )}
          {streakCalendar.map((day, index) => (
            <div
              key={day.date}
              className={`calendar-day ${day.isActive ? 'active' : ''} ${day.isToday ? 'today' : ''}`}
              style={index === 0 ? { gridColumnStart: firstDay.getDay() || 7 } : undefined}
              title={day.date}
              aria-label={`${day.date}, ${day.isActive ? 'active' : 'no activity'}${day.isToday ? ', today' : ''}`}
              role="img"
            >
              {day.day}
            </div>
          ))}
        </div>
      </section>

      <section className="progress-section">
        <h2>Quiz Statistics</h2>
        <div className="quiz-stats">
          <div className="quiz-stat">
            <span className="quiz-stat-value">{progress.stats.totalQuizzes}</span>
            <span className="quiz-stat-label">Completed Sessions</span>
          </div>
          <div className="quiz-stat">
            <span className="quiz-stat-value">{stats.totalQuestions}</span>
            <span className="quiz-stat-label">Questions Answered</span>
          </div>
          <div className="quiz-stat">
            <span className="quiz-stat-value">{trackedQuestions}</span>
            <span className="quiz-stat-label">Accuracy Tracked</span>
          </div>
        </div>
        {stats.untrackedQuestionCount > 0 && (
          <p className="tracking-note">
            {stats.untrackedQuestionCount} earlier question{stats.untrackedQuestionCount === 1 ? '' : 's'} predate accuracy tracking.
          </p>
        )}
      </section>
    </div>
  );
}
