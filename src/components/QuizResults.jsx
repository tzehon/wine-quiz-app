import { Bookmark, BookmarkCheck, Home, RotateCcw, Trophy } from 'lucide-react';
import { answerLabel } from '../quiz/answers';
import { QUIZ_MODES_BY_ID } from '../quiz/quizModes';
import { exampleLocation, originQuestion } from '../quiz/wineFacts';

function ReviewQuestion({ question }) {
  const { mode, wine, options } = question;
  if (mode === 'quick-fire') return <h3>True or false? {question.statement}</h3>;
  if (mode === 'odd-one-out') {
    return (
      <>
        <h3>Which wine doesn't belong?</h3>
        <p className="review-context">{options.map(option => option.name).join(' · ')}</p>
      </>
    );
  }
  const context = mode === 'origin-match' ? originQuestion(wine)
    : mode === 'category-match' ? exampleLocation(wine) : null;
  return (
    <>
      <h3>{wine?.name || question.description || question.oddWine || question.style?.name}</h3>
      {context && <p className="review-context">{context}</p>}
    </>
  );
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
              <ReviewQuestion question={question} />
              {answer !== undefined && <p className="your-answer">Your answer · {answerLabel(question, answer)}</p>}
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
