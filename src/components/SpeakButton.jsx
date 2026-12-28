import { Volume1, Volume2 } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { usePronunciation } from '../hooks/usePronunciation';
import { playPronunciation, isSpeechSupported } from '../utils/speak';

export function SpeakButton({ text, className = '', showGuideOnError = true }) {
  const guide = usePronunciation(text);
  const [status, setStatus] = useState('idle');
  const stop = useRef(null);

  useEffect(() => () => stop.current?.(), [text]);

  const handleSpeak = event => {
    event.preventDefault();
    event.stopPropagation();
    stop.current?.();
    setStatus('playing');
    stop.current = playPronunciation(text, guide, failed => setStatus(failed ? 'error' : 'idle'));
  };

  if (!guide?.audio && !isSpeechSupported()) return null;
  const playing = status === 'playing';

  return (
    <>
      <button
        className={`speak-btn ${playing ? 'speaking' : ''} ${className}`}
        onClick={handleSpeak}
        title={`Listen to pronunciation of "${text}"`}
        aria-label={`Listen to pronunciation of ${text}`}
        aria-pressed={playing}
        type="button"
      >
        {playing ? <Volume2 /> : <Volume1 />}
      </button>
      {status === 'error' && (
        <span className="audio-error" role="status">
          Audio unavailable{showGuideOnError && guide?.simple ? ` · ${guide.simple}` : ''}
        </span>
      )}
    </>
  );
}
