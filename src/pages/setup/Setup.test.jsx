import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CookieContext } from '../../Contexts/CookieContext'
import { GET_AVAILABLE_SITES, GET_ALL_MIRRORS, GET_SITE_ANALYTICS } from '../../serverRequests/ServerRequests'
import Setup from './Setup'

jest.mock('../../serverRequests/ServerRequests', () => ({
  GET_AVAILABLE_SITES: jest.fn(),
  GET_ALL_MIRRORS: jest.fn(),
  GET_SITE_ANALYTICS: jest.fn(),
}))
jest.mock('../../components/AddSiteModal/AddSiteModal', () => () => null)

function mountSetup() {
  let resolveSites, resolveScreens, rejectScreens
  GET_AVAILABLE_SITES.mockReturnValue(new Promise(resolve => { resolveSites = resolve }))
  GET_ALL_MIRRORS.mockReturnValue(new Promise((resolve, reject) => {
    resolveScreens = resolve
    rejectScreens = reject
  }))
  const cookies = { login_key: 'test' }
  render(<MemoryRouter>
    <CookieContext.Provider value={{ getCookie: key => cookies[key], setCookie: (key, value) => { cookies[key] = value } }}>
      <Setup />
    </CookieContext.Provider>
  </MemoryRouter>)
  return { resolveSites, resolveScreens, rejectScreens }
}

const sites = { data: [{ _id: 'one', site_name: 'Lobby' }], max_sites: 3 }
const screens = { data: [{ site_id: 'one' }, { site_id: 'one' }] }

test('sites render before counts and never show a temporary zero', async () => {
  const { resolveSites, resolveScreens } = mountSetup()
  expect(screen.getByText('Select a site')).toBeTruthy()
  await act(async () => resolveSites(sites))
  expect(screen.getByText('Lobby')).toBeTruthy()
  expect(screen.queryByText('0 Mirrors linked')).toBeNull()
  expect(screen.getAllByRole('status').length).toBeGreaterThan(0)
  await act(async () => resolveScreens(screens))
  expect(screen.getByText('2 Mirrors linked')).toBeTruthy()
  expect(screen.queryByRole('status')).toBeNull()
})

test('screen total can arrive first', async () => {
  const { resolveScreens } = mountSetup()
  await act(async () => resolveScreens(screens))
  expect(screen.getByText('2')).toBeTruthy()
  expect(screen.getByLabelText('Loading sites')).toBeTruthy()
})

test('failed screen counts leave sites visible', async () => {
  const { resolveSites, rejectScreens } = mountSetup()
  await act(async () => { resolveSites(sites); rejectScreens(new Error('Offline')) })
  expect(screen.getByText('Lobby')).toBeTruthy()
  expect(screen.getByText('Count unavailable')).toBeTruthy()
  expect(screen.queryByRole('status')).toBeNull()
})


test('selecting a site shows capacity and request analytics', async () => {
  GET_SITE_ANALYTICS.mockResolvedValue({
    period: '7d', bucket: 'day', total_requests: 20,
    capacity: { total: 4, available: 2, used: 2, broadcasting: 1, tokens: 1, account_used: 2, account_limit: 4 },
    screens: [
      { id: 'a', name: 'Lobby display', screen_type: 'broadcaster', requests: 15, series: [15] },
      { id: 'b', name: 'Lobby queue', screen_type: 'token', requests: 5, series: [5] },
    ],
    series: [{ time: '2026-12-14', requests: 20 }],
  })
  const { resolveSites, resolveScreens } = mountSetup()
  await act(async () => { resolveSites(sites); resolveScreens(screens) })
  fireEvent.click(screen.getByRole('button', { name: 'Lobby' }))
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
