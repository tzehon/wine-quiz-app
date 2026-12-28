import { useState, useEffect, useRef } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import {
  generateQuizQuestions,
  generateReviewQuestions,
  QuizConfigurationError
} from '../quiz/generateQuizQuestions';
import { getAnswerOutcome } from '../quiz/getAnswerOutcome';
import { QUIZ_MODES_BY_ID } from '../quiz/quizModes';
import { dailyRandom } from '../quiz/daily';
import { shuffleArray } from '../utils/shuffleArray';
import { CategoryMatch } from '../quizModes/CategoryMatch';
import { WineSelection } from '../quizModes/WineSelection';
import { QuickFire } from '../quizModes/QuickFire';
import { DescriptionMatch } from '../quizModes/DescriptionMatch';
import { OddOneOut } from '../quizModes/OddOneOut';
import { OriginMatch } from '../quizModes/OriginMatch';
import { ThemeButton } from './Navigation';
import { Dialog } from './Dialog';

const modes = {
  'category-match': CategoryMatch,
  'wine-selection': WineSelection,
  'quick-fire': QuickFire,
  'description-match': DescriptionMatch,
  'odd-one-out': OddOneOut,
  'origin-match': OriginMatch
};

function sessionQuestions(config) {
  const { sessionKind, retryQuestions, targetWineNames, wineData, difficulty, dailyDate } = config;
  if (sessionKind === 'retry') {
    return retryQuestions.map(question => question.options
      ? { ...question, options: shuffleArray(question.options) }
      : question);
  }
  if (sessionKind === 'review') {
    return generateReviewQuestions({ wineNames: targetWineNames, wineData, difficulty });
  }
  return generateQuizQuestions({
    selectedModes: config.selectedModes,
    selectedCategories: config.selectedCategories,
    questionCount: config.questionCount,
    wineData,
    difficulty,
    rng: sessionKind === 'daily' ? dailyRandom(dailyDate) : Math.random
  });
}

export function QuizEngine(props) {
  const {
    sessionKind = 'practice', sessionId, onAnswer, onComplete, onExit,
    onReconfigure, darkMode, onToggleDarkMode
  } = props;
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [confirmExit, setConfirmExit] = useState(false);
  const questionRef = useRef(null);
  const nextRef = useRef(null);
  const [{ questions, generationError }] = useState(() => {
    try {
      return { questions: sessionQuestions(props) };
    } catch (error) {
      return {
        questions: [],
        generationError: error instanceof QuizConfigurationError
          ? error.errors.join(' ')
          : 'Questions could not be generated. Please change the quiz settings and try again.'
      };
    }
  });

  const question = questions[currentQuestion];
  const lastAnswer = answers[currentQuestion];
  const showFeedback = Boolean(lastAnswer);
  const score = answers.filter(answer => answer.isCorrect).length;

  useEffect(() => {
    if (showFeedback) {
      nextRef.current?.focus({ preventScroll: true });
      nextRef.current?.scrollIntoView?.({ block: 'nearest' });
    } else {
      questionRef.current?.focus({ preventScroll: true });
      document.documentElement.scrollTop = 0;
    }
  }, [currentQuestion, showFeedback]);

  const handleAnswer = (answer, isCorrect, details) => {
    if (showFeedback || confirmExit) return;
    setAnswers(previous => [...previous, { question, answer, isCorrect, details }]);
    onAnswer({
      ...getAnswerOutcome(question, answer, isCorrect, details),
      answeredAt: new Date().toISOString()
    });
  };

  const handleNext = () => {
    if (currentQuestion + 1 >= questions.length) {
      onComplete({ score, total: questions.length, answers, sessionKind, sessionId });
    } else {
      setCurrentQuestion(previous => previous + 1);
    }
  };

  if (generationError || !question) {
    return (
      <div className="quiz-engine error-screen" role="alert">
        <h2>Unable to start this {sessionKind === 'review' ? 'review' : 'quiz'}</h2>
        <p>{generationError || 'No questions are available for this configuration.'}</p>
        <div className="quiz-error-actions">
          {sessionKind !== 'review' && (
            <button className="primary-btn" onClick={onReconfigure}>Change Settings</button>
          )}
          <button className="secondary-btn" onClick={onExit}>Go Home</button>
        </div>
      </div>
    );
  }

  const Mode = modes[question.mode];
  const modeName = QUIZ_MODES_BY_ID[question.mode].name;
  const sessionLabel = { daily: 'Daily quiz', review: 'Style review', retry: 'Retry' }[sessionKind];

  return (
    <div className="quiz-engine">
      <div className="quiz-header">
        <button className="exit-btn" onClick={() => answers.length ? setConfirmExit(true) : onExit()}>
          <X /> Exit
        </button>
        <div className="quiz-progress">
          <span className="progress-text">{currentQuestion + 1} / {questions.length}</span>
          <div className="progress-bar" role="progressbar" aria-label="Quiz progress"
            aria-valuemin="1" aria-valuemax={questions.length} aria-valuenow={currentQuestion + 1}>
            <div className="progress-fill" style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }} />
          </div>
        </div>
        <div className="quiz-score">Score: {score}</div>
        <ThemeButton darkMode={darkMode} onToggleDarkMode={onToggleDarkMode} />
      </div>

      <div ref={questionRef} className="quiz-content" tabIndex={-1} role="group"
        aria-label={`Question ${currentQuestion + 1} of ${questions.length}, ${modeName}`}>
        <h1 className="eyebrow">
          <span aria-hidden="true" className={`mode-image ${question.mode}`} />
          {sessionLabel && `${sessionLabel} · `}{modeName}
        </h1>
        <Mode key={question.id} question={question} onAnswer={handleAnswer} onTimeUp={handleAnswer}
          showFeedback={showFeedback} lastAnswer={lastAnswer} darkMode={darkMode} paused={confirmExit} />
        {showFeedback && (
          <div className={`feedback-panel ${lastAnswer.isCorrect ? 'correct' : 'incorrect'}`}>
            <div role="status">
              <h3>
                {lastAnswer.isCorrect ? <Check /> : <X />}
                {lastAnswer.isCorrect ? 'Correct!' : 'Incorrect'}
              </h3>
              <p>{lastAnswer.details.explanation.replace(/^Correct! /, '')}</p>
              {lastAnswer.details.note && <p className="learning-note">{lastAnswer.details.note}</p>}
            </div>
            <button ref={nextRef} className="primary-btn next-btn" onClick={handleNext}>
              {currentQuestion + 1 >= questions.length ? 'See Results' : 'Next Question'}
              <ArrowRight />
            </button>
          </div>
        )}
      </div>

      {confirmExit && (
        <Dialog labelledBy="exit-title" className="exit-dialog" onClose={() => setConfirmExit(false)}>
          <h2 id="exit-title">Leave this quiz?</h2>
          <p>Your answers count toward accuracy. Finish the round to earn your daily streak.</p>
          <div className="results-actions">
            <button className="primary-btn" onClick={() => setConfirmExit(false)}>Keep playing</button>
            <button className="secondary-btn" onClick={onExit}>Leave quiz</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
