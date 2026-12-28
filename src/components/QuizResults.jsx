import { Bookmark, BookmarkCheck, Home, RotateCcw, Trophy } from 'lucide-react';
import { QUIZ_MODES_BY_ID } from '../quiz/quizModes';

function answerLabel({ answer, question }) {
  if (answer === null) return 'Out of time';
  if (typeof answer === 'boolean') return answer ? 'Yes' : 'No';
  if (Array.isArray(answer)) return answer.join(', ');
  return question.options?.find(option => option.id === answer)?.name ?? answer;
}

function StudyLinks({ question, answer, wineProgress, onMarkStudyStatus, isReadOnly }) {
  const wines = question.mode === 'wine-selection'
    ? question.options.filter(option => option.isCorrect !== answer.includes(option.name)).map(option => option.name)
    : [question.wine?.name || question.oddWine].filter(Boolean);

  return wines.map(name => {
    const saved = wineProgress[name]?.studyStatus === 'needs-study';
    return (
      <button key={name} className="text-btn save-wine" aria-pressed={saved} disabled={isReadOnly}
        onClick={() => onMarkStudyStatus(name, saved ? null : 'needs-study')}>
        {saved ? <BookmarkCheck /> : <Bookmark />}
        {saved ? 'On study list' : 'Add to study list'}
        {question.mode === 'wine-selection' && ` · ${name}`}
      </button>
    );
  });
}

export function QuizResults({
  wineProgress, onMarkStudyStatus, isReadOnly,
  results, sessionKind = 'practice', onPlayAgain, onRetryMistakes, onRetryQuestions, onGoHome
}) {
  const percentage = results.total > 0 ? Math.round((results.score / results.total) * 100) : 0;
  const heading = {
    daily: 'Daily quiz complete',
    retry: 'Retry complete',
    review: 'Review Complete'
  }[sessionKind] || (percentage === 100 ? 'Perfect score!' : 'Quiz complete');
  const missed = results.answers.filter(answer => !answer.isCorrect);
  const handleRetry = () => {
    if (sessionKind === 'review') {
      onRetryMistakes([...new Set(missed.map(({ question }) => question.wine.name))]);
    } else {
      onRetryQuestions(missed.map(({ question }) => question));
    }
  };

  return (
    <div className="quiz-results">
      <div className="results-header">
        <Trophy />
        <h1>{heading}</h1>
        <div className="score-display">
          <span className="score-value">{results.score}</span> / {results.total}
          <span className="score-percentage">{percentage}%</span>
        </div>
        <div className="results-actions">
          {missed.length > 0 && (
            <button className="primary-btn" onClick={handleRetry}>
              <RotateCcw /> Retry Mistakes
            </button>
          )}
          {sessionKind === 'practice' && (
            <button className={missed.length ? 'secondary-btn' : 'primary-btn'} onClick={onPlayAgain}>
              Play Again
            </button>
          )}
          <button className="secondary-btn" onClick={onGoHome}>
            <Home /> Go Home
          </button>
        </div>
      </div>
      {missed.length > 0 && (
        <section className="review-section">
          <h2>Review your mistakes</h2>
          {missed.map(({ question, details, answer }) => (
            <article key={question.id} className="review-item">
              <span className="eyebrow">{QUIZ_MODES_BY_ID[question.mode]?.name}</span>
              <h3>{question.statement || question.wine?.name || question.description ||
                question.oddWine || question.style?.name}</h3>
              {answer !== undefined && <p className="your-answer">Your answer · {answerLabel({ question, answer })}</p>}
              {details?.explanation && <p>{details.explanation}</p>}
              {onMarkStudyStatus && (
                <StudyLinks answer={answer} question={question} wineProgress={wineProgress}
                  isReadOnly={isReadOnly} onMarkStudyStatus={onMarkStudyStatus} />
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
