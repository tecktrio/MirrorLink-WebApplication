import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CookieContext } from '../../Contexts/CookieContext'
import { GET_SITE_ANALYTICS } from '../../serverRequests/ServerRequests'
import Setup from './Setup'

jest.mock('../../serverRequests/ServerRequests', () => ({
  GET_SITE_ANALYTICS: jest.fn(),
}))

function mountSetup(siteId) {
  const cookies = { login_key: 'test', site_id: siteId }
  render(<MemoryRouter>
    <CookieContext.Provider value={{ getCookie: key => cookies[key] }}>
      <Setup />
    </CookieContext.Provider>
  </MemoryRouter>)
}

test('shows the analytics loading state immediately for a selected site', () => {
  GET_SITE_ANALYTICS.mockReturnValue(new Promise(() => {}))
  mountSetup('one')
  expect(screen.getByRole('heading', { level: 1, name: 'Site overview' })).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Viewer requests' })).toBeTruthy()
  expect(screen.getByRole('status', { name: 'Loading viewer requests' })).toBeTruthy()
  expect(screen.queryByText('Configured Sites')).toBeNull()
  expect(screen.queryByText('Total Displays')).toBeNull()
})

test('shows a site selection prompt without mounting the old overview', () => {
  GET_SITE_ANALYTICS.mockClear()
  mountSetup()
  expect(screen.getByText('Select a site to view its overview.')).toBeTruthy()
  expect(screen.queryByText('Configured Sites')).toBeNull()
  expect(GET_SITE_ANALYTICS).not.toHaveBeenCalled()
})

test('shows capacity and request analytics for the selected site', async () => {
  GET_SITE_ANALYTICS.mockResolvedValue({
    period: '7d', bucket: 'day', total_requests: 20,
    capacity: { total: 4, available: 2, used: 2, broadcasting: 1, tokens: 1, account_used: 2, account_limit: 4 },
    screens: [
      { id: 'a', name: 'Lobby display', screen_type: 'broadcaster', requests: 15, series: [15] },
      { id: 'b', name: 'Lobby queue', screen_type: 'token', requests: 5, series: [5] },
    ],
    series: [{ time: '2026-12-14', requests: 20 }],
  })
  mountSetup('one')
  expect(await screen.findByText('75%')).toBeTruthy()
  expect(GET_SITE_ANALYTICS).toHaveBeenCalledWith('test', 'one', '7d')
  fireEvent.change(screen.getByLabelText('Screen activity'), { target: { value: 'a' } })
  expect(screen.getByText('Requests over time for Lobby display')).toBeTruthy()
  const totalRequests = screen.getByText('Total requests')
  const available = screen.getByText('Available screens')
  expect(available.closest('dl')).toBe(totalRequests.closest('dl'))
  expect(available.nextElementSibling.textContent).toBe('2')
  expect(screen.getByText('2 used · 4 total capacity at this site')).toBeTruthy()
  expect(screen.getByText('Broadcasters').nextElementSibling.textContent).toBe('1')
  expect(screen.getByText('Token screens', { selector: 'dt' }).nextElementSibling.textContent).toBe('1')
  expect(screen.queryByRole('heading', { name: 'Broadcasters' })).toBeNull()
  expect(screen.queryByRole('link', { name: 'Manage token screens' })).toBeNull()
  expect(screen.queryByRole('link', { name: 'Manage qr folders' })).toBeNull()
})
