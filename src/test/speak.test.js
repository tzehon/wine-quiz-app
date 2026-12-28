import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isSpeechSupported, speakWineName } from '../utils/speak'

class TestUtterance {
  constructor(text) {
    this.text = text
    this.voice = null
    this.rate = 1
    this.pitch = 1
  }
}

describe('speech utility', () => {
  beforeEach(() => {
    vi.stubGlobal('SpeechSynthesisUtterance', TestUtterance)
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        cancel: vi.fn(),
        getVoices: vi.fn(() => [
          { name: 'French', lang: 'fr-FR' },
          { name: 'Italian', lang: 'it-IT' },
        ]),
        speak: vi.fn(),
      },
    })
  })

  afterEach(() => {
    delete window.speechSynthesis
    vi.unstubAllGlobals()
  })

  it('uses the requested language first and configures a clear utterance', () => {
    speakWineName('Chablis', 'fr-FR')

    expect(window.speechSynthesis.cancel).toHaveBeenCalledOnce()
    expect(window.speechSynthesis.speak).toHaveBeenCalledOnce()
    const utterance = window.speechSynthesis.speak.mock.calls[0][0]
    expect(utterance).toEqual(expect.objectContaining({
      text: 'Chablis',
      lang: 'fr-FR',
      rate: 0.8,
      pitch: 1,
      voice: expect.objectContaining({ lang: 'fr-FR' }),
    }))
  })

  it('leaves the requested language set when no related voice is installed', () => {
    expect(isSpeechSupported()).toBe(true)
    speakWineName('Riesling', 'de-DE')

    expect(window.speechSynthesis.speak.mock.calls[0][0])
      .toMatchObject({ lang: 'de-DE', voice: null })
  })

  it('matches regional tags before related voices, ignoring case and separators', () => {
    const voices = [{ lang: 'it-IT' }, { lang: 'fr-CA' }, { lang: 'fr_FR' }]
    window.speechSynthesis.getVoices.mockReturnValue(voices)
    speakWineName('Sémillon', 'fr-FR')
    expect(window.speechSynthesis.speak.mock.calls[0][0].voice).toBe(voices[2])
    speakWineName('Merlot', 'fr-BE')
    expect(window.speechSynthesis.speak.mock.calls[1][0].voice).toBe(voices[1])
  })

  it('reports unsupported browsers', () => {
    delete window.speechSynthesis
    expect(isSpeechSupported()).toBe(false)
  })
})
