import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SpeakButton } from '../components/SpeakButton'
import { PronunciationContext } from '../hooks/usePronunciation'
import { pronunciations } from '../../public/data/pronunciations.json'

const clips = []
class TestAudio {
  constructor(src) {
    this.src = src
    clips.push(this)
  }
  play = vi.fn(() => Promise.resolve())
  pause = vi.fn()
}

function installSpeech(voices = []) {
  const speech = {
    cancel: vi.fn(),
    getVoices: vi.fn(() => voices),
    speak: vi.fn(),
  }
  vi.stubGlobal('speechSynthesis', speech)
  vi.stubGlobal('SpeechSynthesisUtterance', class {
    constructor(text) { this.text = text }
  })
  return speech
}

function renderSpeakers(...names) {
  const parent = vi.fn()
  const page = render(
    <PronunciationContext value={pronunciations}>
      <div onClick={parent}>
        {names.map(name => <SpeakButton key={name} text={name} />)}
      </div>
    </PronunciationContext>,
  )
  return { parent, ...page }
}

const speaker = name => screen.getByRole('button', { name: 'Listen to pronunciation of ' + name })

describe('SpeakButton', () => {
  beforeEach(() => {
    clips.length = 0
    vi.stubGlobal('Audio', TestAudio)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('hides an unavailable control when there is no clip or speech service', () => {
    render(<SpeakButton text="Riesling" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('plays only the requested file, even without browser voices, and leaves the answer untouched', () => {
    const { parent } = renderSpeakers('Riesling', 'Albariño')
    expect(clips).toHaveLength(0)
    const button = speaker('Albariño')
    fireEvent.click(button)
    expect(clips).toHaveLength(1)
    expect(clips[0].src).toBe('/audio/albarino.mp3')
    expect(clips[0].play).toHaveBeenCalledOnce()
    expect(parent).not.toHaveBeenCalled()
    expect(button).toHaveAttribute('aria-pressed', 'true')
    act(() => clips[0].onended())
    expect(button).toHaveAttribute('aria-pressed', 'false')
  })

  it('stops the previous wine on another tap and on leaving the page', () => {
    const speech = installSpeech()
    const { unmount } = renderSpeakers('Chenin Blanc', 'Cava')
    fireEvent.click(speaker('Chenin Blanc'))
    const previousError = clips[0].onerror
    fireEvent.click(speaker('Cava'))
    expect(clips[0].pause).toHaveBeenCalledOnce()
    expect(speaker('Chenin Blanc')).toHaveAttribute('aria-pressed', 'false')
    act(() => previousError())
    expect(speech.speak).not.toHaveBeenCalled()
    expect(speaker('Cava')).toHaveAttribute('aria-pressed', 'true')
    unmount()
    expect(clips[1].pause).toHaveBeenCalledOnce()
  })

  it('uses the matching language once if the browser reports the same audio error twice', () => {
    const voices = [{ lang: 'it-IT' }, { lang: 'de-DE' }]
    const speech = installSpeech(voices)
    renderSpeakers('Grüner Veltliner')
    const button = speaker('Grüner Veltliner')
    fireEvent.click(button)
    const fail = clips[0].onerror
    act(() => {
      fail()
      fail()
    })
    expect(clips[0].pause).toHaveBeenCalledOnce()
    expect(clips[0].onerror).toBeNull()
    expect(speech.speak).toHaveBeenCalledOnce()
    const utterance = speech.speak.mock.calls[0][0]
    expect(utterance).toMatchObject({ text: 'Grüner Veltliner', lang: 'de-AT', voice: voices[1] })
    act(() => utterance.onend())
    expect(button).toHaveAttribute('aria-pressed', 'false')
  })

  it('handles a rejected play request, reads the initials and cancels speech on unmount', async () => {
    const speech = installSpeech()
    vi.stubGlobal('Audio', class extends TestAudio {
      play = () => Promise.reject(new Error('offline'))
    })
    const { unmount } = renderSpeakers('Rhône/GSM Blend')
    await act(async () => fireEvent.click(speaker('Rhône/GSM Blend')))
    expect(speech.speak.mock.calls[0][0]).toMatchObject({ lang: 'en-US', text: 'Rhone, G S M blend' })
    speech.cancel.mockClear()
    unmount()
    expect(speech.cancel).toHaveBeenCalledOnce()
  })

  it('keeps a readable guide on failure and lets the user retry', () => {
    renderSpeakers('Soave')
    fireEvent.click(speaker('Soave'))
    act(() => clips[0].onerror())
    expect(clips[0].pause).toHaveBeenCalledOnce()
    expect(screen.getByRole('status')).toHaveTextContent('soh-AH-veh')
    fireEvent.click(speaker('Soave'))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(clips[1].play).toHaveBeenCalledOnce()
  })

  it('shows the written guide if the browser blocks audio and the speech service throws', () => {
    const speech = installSpeech()
    vi.stubGlobal('Audio', class { constructor() { throw new Error('Audio blocked') } })
    speech.speak.mockImplementation(() => { throw new Error('Speech service unavailable') })
    renderSpeakers('Sauvignon Blanc')
    const button = speaker('Sauvignon Blanc')
    fireEvent.click(button)
    expect(speech.speak.mock.calls[0][0]).toMatchObject({ lang: 'fr-FR', text: 'Sauvignon Blanc' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('status')).toHaveTextContent('soh-vee-NYOH(n) BLAH(n)')
  })

  it('supports old cached entries and recovers from unavailable system speech', () => {
    const speech = installSpeech()
    render(
      <PronunciationContext value={{ Barolo: { simple: 'bah-ROH-loh' } }}>
        <SpeakButton text="Barolo" />
      </PronunciationContext>,
    )
    fireEvent.click(speaker('Barolo'))
    expect(speech.speak.mock.calls[0][0]).toMatchObject({ text: 'Barolo', lang: 'en-US' })
    act(() => speech.speak.mock.calls[0][0].onerror())
    expect(screen.getByRole('status')).toHaveTextContent('bah-ROH-loh')
  })
})
