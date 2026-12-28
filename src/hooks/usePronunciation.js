import { createContext, useContext } from 'react';

export const PronunciationContext = createContext(null);

export function usePronunciation(name) {
  return useContext(PronunciationContext)?.[name];
}
