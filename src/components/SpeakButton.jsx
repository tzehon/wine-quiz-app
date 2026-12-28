import { Volume1, Volume2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { speakWineName, isSpeechSupported } from '../utils/speak';

export function SpeakButton({ text, className = '' }) {
  const [isSupported] = useState(isSpeechSupported);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    // Load voices (needed for some browsers)
    if (isSupported) {
      window.speechSynthesis.getVoices();
    }
  }, [isSupported]);

  const handleSpeak = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isSupported) return;

    setIsSpeaking(true);
    speakWineName(text);

    // Reset speaking state after estimated duration
    setTimeout(() => setIsSpeaking(false), 1500);
  };

  if (!isSupported) return null;

  return (
    <button
      className={`speak-btn ${isSpeaking ? 'speaking' : ''} ${className}`}
      onClick={handleSpeak}
      title={`Listen to pronunciation of "${text}"`}
      aria-label={`Listen to pronunciation of ${text}`}
      aria-pressed={isSpeaking}
      type="button"
    >
      {isSpeaking ? <Volume2 /> : <Volume1 />}
    </button>
  );
}
