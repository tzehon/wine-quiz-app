import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import wineData from '../../public/data/wines.json'
import pronunciationData from '../../public/data/pronunciations.json'
import { useWineData } from '../hooks/useWineData'

function mockData(wines = wineData) {
  vi.stubGlobal('fetch', vi.fn(async url => ({
    ok: true,
    json: async () => url === '/data/wines.json' ? wines : pronunciationData,
  })))
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Wine library', () => {
  it('replaces broken caches and makes fresh study data available', async () => {
    localStorage.setItem('wineDataCache', '{broken')
    localStorage.setItem('pronunciationCache', 'malformed')
    mockData()
    const { result } = renderHook(useWineData)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.getAllWines()).toHaveLength(55)
    expect(result.current.getAllStyles()).toEqual(wineData.styles)
    expect(result.current.getStyle('rose').name).toBe('Rosé Wine')
    expect(result.current.getWinesByStyle('rose')).toHaveLength(1)
    expect(result.current.getPronunciation('Cava')).toBe('KAH-bah')
    expect(result.current.getAllOrigins()).toContain('Croatia')
    expect(JSON.parse(localStorage.getItem('wineDataCache'))).toEqual(wineData)
  })

  it('keeps a cached catalog available offline, even with a missing pronunciation cache', async () => {
    localStorage.setItem('wineDataCache', JSON.stringify(wineData))
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const { result } = renderHook(useWineData)
    expect(result.current.wineData).toEqual(wineData)
    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(result.current.getAllWines()).toHaveLength(55)
    expect(result.current.getPronunciation('Cava')).toBeNull()
    mockData()
    await act(() => result.current.refresh())
    expect(result.current.getPronunciation('Cava')).toBe('KAH-bah')
    expect(result.current.error).toBeNull()
  })

  it('never replaces usable saved data with invalid new data', async () => {
    localStorage.setItem('wineDataCache', JSON.stringify(wineData))
    mockData({ styles: [{}] })
    const { result } = renderHook(useWineData)
    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(result.current.wineData).toEqual(wineData)
    expect(JSON.parse(localStorage.getItem('wineDataCache'))).toEqual(wineData)
  })

  it('allows retry after a failed first visit and still works with a full cache', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    const { result } = renderHook(useWineData)
    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(result.current.getAllWines()).toEqual([])
    mockData()
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('full') })
    await act(() => result.current.refresh())
    expect(result.current.wineData).toEqual(wineData)
    expect(result.current.error).toBeNull()
  })
})
