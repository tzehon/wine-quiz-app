// Match an installed regional voice first, then any voice in the same language.
// Browsers can also resolve utterance.lang before their voice list has loaded.
function matchVoice(voices, lang) {
  const tag = value => value.toLowerCase().replaceAll('_', '-');
  const target = tag(lang);
  const language = target.split('-')[0];
  return voices.find(voice => tag(voice.lang) === target)
    ?? voices.find(voice => tag(voice.lang).split('-')[0] === language);
}

export function isSpeechSupported() {
  return typeof window.speechSynthesis?.speak === 'function'
    && typeof window.SpeechSynthesisUtterance === 'function';
}

export function speakWineName(name, lang = 'en-US', onEnd, onError) {
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(name);
  const voice = matchVoice(synth.getVoices(), lang);
  utterance.lang = lang;
  if (voice) utterance.voice = voice;
  utterance.rate = 0.8;
  utterance.onend = onEnd;
  utterance.onerror = onError;
  synth.speak(utterance);
}

let stopCurrent;

// Only one wine should be audible at a time, including on multi-answer cards.
export function playPronunciation(name, guide, onFinish) {
  stopCurrent?.();
  let audio;
  let usingSpeech = false;

  function releaseAudio() {
    if (!audio) return;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio = null;
  }

  function finish(failed = false) {
    if (stopCurrent !== stop) return;
    stopCurrent = null;
    releaseAudio();
    onFinish(failed);
  }

  function stop() {
    if (stopCurrent !== stop) return;
    finish();
    if (usingSpeech) window.speechSynthesis.cancel();
  }

  function fallback() {
    // Both the media error event and the play promise can signal the same failure.
    if (stopCurrent !== stop || usingSpeech) return;
    releaseAudio();
    if (!isSpeechSupported()) {
      finish(true);
      return;
    }
    usingSpeech = true;
    try {
      speakWineName(guide?.spoken ?? name, guide?.lang, () => finish(), () => finish(true));
    } catch {
      finish(true);
    }
  }

  stopCurrent = stop;
  if (guide?.audio && typeof Audio === 'function') {
    try {
      audio = new Audio('/audio/' + encodeURIComponent(guide.audio));
      audio.onended = () => finish();
      audio.onerror = fallback;
      audio.play()?.catch(fallback);
    } catch {
      fallback();
    }
  } else {
    fallback();
  }
  return stop;
}
