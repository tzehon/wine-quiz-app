import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest'
import { StudyMode } from '../components/StudyMode'
import { useProgress } from '../hooks/useProgress'
import { PronunciationContext } from '../hooks/usePronunciation'
import wineData from '../../public/data/wines.json'
import { pronunciations } from '../../public/data/pronunciations.json'

function Study({ onReview, isReadOnly }) {
  const { progress, markWineStudyStatus } = useProgress()
  return (
    <PronunciationContext value={pronunciations}>
      <StudyMode wineData={wineData} progress={progress} onMarkStudyStatus={markWineStudyStatus}
        isReadOnly={isReadOnly} onReview={onReview} />
    </PronunciationContext>
  )
}

// jsdom does not implement native dialog methods.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
})

afterAll(() => {
  delete HTMLDialogElement.prototype.showModal
  delete HTMLDialogElement.prototype.close
})

const button = name => screen.getByRole('button', { name })

describe('Study mode', () => {
  it('searches by unaccented name, origin and style and quizzes exactly the filtered set', async () => {
    const user = userEvent.setup()
    const onReview = vi.fn()
    render(<Study onReview={onReview} />)
    const input = screen.getByRole('textbox', { name: /search by wine/i })

    await user.type(input, '  gruner  ')
    expect(button(/Grüner Veltliner/)).toBeEnabled()
    await user.click(button('Quiz this wine'))
    expect(onReview).toHaveBeenCalledWith(['Grüner Veltliner'])
    await user.click(button('Clear search'))
    expect(input).toHaveFocus()
    await user.type(input, 'PORTUGAL')
    await user.click(button('Quiz these wines'))
    expect(onReview).toHaveBeenCalledWith(['Touriga Nacional', 'Madeira', 'Port'])
    await user.clear(input)
    await user.type(input, 'sparkling')
    expect(screen.getByRole('status')).toHaveTextContent('4 wines · 1 style')
    await user.type(input, 'zzz')
    expect(screen.getByText('No matching wines')).toBeInTheDocument()
    await user.click(button('Show all wines'))
    expect(input).toHaveValue('')
    expect(button(/Sparkling Wine/)).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows the matching place and distinguishes a grape’s origin from its regional example', async () => {
    const user = userEvent.setup()
    render(<Study />)
    await user.type(screen.getByRole('textbox'), 'argentina')
    const row = button(/Malbec/)
    expect(row).toHaveTextContent('Mendoza, Argentina')
    await user.click(row)
    const card = within(screen.getByRole('dialog', { name: 'Malbec' }))
    expect(card.getByText('Grape origin').nextElementSibling).toHaveTextContent('France')
    expect(card.getByText('Example').nextElementSibling).toHaveTextContent('Mendoza, Argentina')
    expect(card.getByText(/Known as Côt/)).toBeVisible()
    const summary = card.getByText('About this style')
    await user.click(summary)
    expect(card.getByText(wineData.styles.find(style => style.id === 'full-red').description)).toBeVisible()
    const details = card.getByRole('region', { name: 'Wine details' })
    details.scrollTop = 160
    await user.click(button('Previous'))
    expect(details.scrollTop).toBe(0)
    expect(card.getByText('About this style').parentElement).not.toHaveAttribute('open')
  })

  it('builds a study list from a style and offers practice for the marked wines', async () => {
    const user = userEvent.setup()
    const onReview = vi.fn()
    render(<Study onReview={onReview} />)
    await user.click(button(/Study list 0/))
    expect(screen.getByText('Your study list is empty')).toBeInTheDocument()
    await user.click(button('Show all wines'))
    await user.click(button(/Sparkling Wine/))
    await user.click(button(/Cava/))
    const card = within(screen.getByRole('dialog', { name: 'Cava' }))
    expect(card.getByText('KAH-bah')).toBeInTheDocument()
    expect(card.getByText(/a very soft b/i)).toBeInTheDocument()
    expect(card.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await user.click(card.getByRole('button', { name: 'Need to study' }))
    await user.click(card.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('dialog', { name: 'Champagne' })).toBeInTheDocument()
    expect(card.getByText('shah(n)-PAHNY')).toBeInTheDocument()
    expect(card.queryByText('KAH-bah')).not.toBeInTheDocument()
    await user.click(card.getByRole('button', { name: 'Need to study' }))
    await user.click(card.getByRole('button', { name: 'Close' }))
    await user.click(button(/Study list 2/))
    await user.click(button('Quiz these wines'))
    expect(onReview).toHaveBeenCalledWith(['Cava', 'Champagne'])
  })

  it('keeps the deck stable when wines move between filters', async () => {
    const user = userEvent.setup()
    localStorage.setItem('wineQuizProgress', JSON.stringify({
      wineProgress: {
        Cava: { studyStatus: 'needs-study' },
        Champagne: { studyStatus: 'needs-study' },
      },
    }))
    render(<Study />)
    await user.click(button(/Study list 2/))
    await user.click(button(/Cava/))
    await user.click(button('I know this'))
    await user.click(button('Next'))
    expect(screen.getByRole('dialog', { name: 'Champagne' })).toBeInTheDocument()
    expect(button('Next')).toBeDisabled()
    await user.click(button('On study list'))
    await user.click(button('Previous'))
    expect(button('I know this')).toHaveAttribute('aria-pressed', 'true')
    await user.click(button('Close'))
    expect(screen.getByText('Your study list is empty')).toBeInTheDocument()
    await user.click(button(/Known 1/))
    expect(button(/Cava/)).toBeInTheDocument()
  })

  it('protects read-only progress while still allowing browsing', async () => {
    const user = userEvent.setup()
    render(<Study isReadOnly />)
    await user.type(screen.getByRole('textbox'), 'Malbec')
    expect(button('Quiz this wine')).toBeDisabled()
    await user.click(button(/Malbec/))
    expect(button('I know this')).toBeDisabled()
    expect(button('Need to study')).toBeDisabled()
  })
})
