import { useState, useEffect, useRef } from 'react';
import { styleStatement } from '../quiz/wineFacts';

const TIMER_DURATION = 10; // seconds

export function QuickFire({ question, onAnswer, showFeedback, onTimeUp, paused }) {
  const [timeLeft, setTimeLeft] = useState(TIMER_DURATION);
  const timerRef = useRef(null);
  const answeredRef = useRef(false);

  useEffect(() => {
    if (showFeedback || paused) return undefined;

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [showFeedback, paused]);

  useEffect(() => {
    if (timeLeft !== 0 || answeredRef.current || showFeedback || paused) return;

    answeredRef.current = true;
    onTimeUp(null, false, {
      wineName: question.wine.name,
      categoryId: question.wine.styleId,
      explanation: `Time's up! The answer was ${question.isTrue ? 'Yes' : 'No'}.`,
      note: styleStatement(question.wine, question.correctStyle)
    });
  }, [onTimeUp, paused, question, showFeedback, timeLeft]);

  const handleAnswer = (userAnswer) => {
    if (showFeedback || answeredRef.current) return;

    answeredRef.current = true;
    clearInterval(timerRef.current);

    const isCorrect = userAnswer === question.isTrue;

    onAnswer(userAnswer, isCorrect, {
      wineName: question.wine.name,
      categoryId: question.wine.styleId,
      explanation: styleStatement(question.wine, question.correctStyle),
      note: question.wine.description || question.correctStyle.description
    });
  };

  const timerPercentage = (timeLeft / TIMER_DURATION) * 100;
  const timerColor = timeLeft <= 3 ? '#A94442' : timeLeft <= 5 ? '#C5A572' : '#2D5A3D';

  return (
    <div className="quiz-mode quick-fire">
      <div className="timer-container">
        <div className="timer-track">
          <div className="timer-bar"
            style={{ width: `${timerPercentage}%`, backgroundColor: timerColor }}
          />
        </div>
        <span className="timer-text" role="timer">{timeLeft}s</span>
      </div>

      <div className="question-prompt">
        <h2>True or False?</h2>
        <div className="statement">{question.statement}</div>
      </div>

      <div className="yes-no-buttons">
        <button
          className={`answer yes-btn ${
            showFeedback
              ? question.isTrue
                ? 'correct'
                : 'incorrect'
              : ''
          }`}
          onClick={() => handleAnswer(true)}
          disabled={showFeedback}
        >
          Yes
        </button>
        <button
          className={`answer no-btn ${
            showFeedback
              ? !question.isTrue
                ? 'correct'
                : 'incorrect'
              : ''
          }`}
          onClick={() => handleAnswer(false)}
          disabled={showFeedback}
        >
          No
        </button>
      </div>
    </div>
  );
}
