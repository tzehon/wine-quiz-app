import { useState, useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';
import { answerLabel } from '../quiz/answers';
import { styleStatement } from '../quiz/wineFacts';

const TIMER_DURATION = 10; // seconds

function feedback(question, timedOut = false) {
  const { wine, correctStyle, isTrue } = question;
  const verdict = answerLabel(question, isTrue);
  return {
    wineName: wine.name,
    categoryId: wine.styleId,
    explanation: `${timedOut ? "Time's up! The answer was " : ''}${verdict}. ${styleStatement(wine, correctStyle)}`,
    note: wine.description || correctStyle.description
  };
}

export function QuickFire({ question, onAnswer, showFeedback, lastAnswer, onTimeUp, paused }) {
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
    onTimeUp(null, false, feedback(question, true));
  }, [onTimeUp, paused, question, showFeedback, timeLeft]);

  const handleAnswer = (userAnswer) => {
    if (showFeedback || paused || timeLeft === 0 || answeredRef.current) return;

    answeredRef.current = true;
    clearInterval(timerRef.current);

    onAnswer(userAnswer, userAnswer === question.isTrue, feedback(question));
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

      <div className="truth-options">
        {[true, false].map(value => {
          const state = !showFeedback ? '' : value === question.isTrue ? 'correct'
            : value === lastAnswer?.answer ? 'incorrect' : '';
          return (
            <button key={String(value)} className={`answer ${state}`}
              onClick={() => handleAnswer(value)} disabled={showFeedback || paused || timeLeft === 0}>
              {answerLabel(question, value)}
              {state === 'correct' && <Check aria-label="Correct answer" />}
              {state === 'incorrect' && <X aria-label="Your answer" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
