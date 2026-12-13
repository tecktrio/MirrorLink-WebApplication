import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CookieContext } from '../../Contexts/CookieContext'
import { GET_AVAILABLE_SITES, GET_ALL_MIRRORS } from '../../serverRequests/ServerRequests'
import Setup from './Setup'

jest.mock('../../serverRequests/ServerRequests', () => ({
  GET_AVAILABLE_SITES: jest.fn(),
  GET_ALL_MIRRORS: jest.fn(),
}))
jest.mock('../mirrorlinsting/MirrorLIsting', () => () => null)
jest.mock('../../components/AddSiteModal/AddSiteModal', () => () => null)

function mountSetup() {
  let resolveSites, resolveScreens, rejectScreens
  GET_AVAILABLE_SITES.mockReturnValue(new Promise(resolve => { resolveSites = resolve }))
  GET_ALL_MIRRORS.mockReturnValue(new Promise((resolve, reject) => {
    resolveScreens = resolve
    rejectScreens = reject
  }))
  render(<MemoryRouter>
    <CookieContext.Provider value={{ getCookie: key => key === 'login_key' ? 'test' : undefined }}>
      <Setup />
    </CookieContext.Provider>
  </MemoryRouter>)
  return { resolveSites, resolveScreens, rejectScreens }
}

const sites = { data: [{ _id: 'one', site_name: 'Lobby' }], max_sites: 3 }
const screens = { data: [{ site_id: 'one' }, { site_id: 'one' }] }

test('sites render before counts and never show a temporary zero', async () => {
  const { resolveSites, resolveScreens } = mountSetup()
  expect(screen.getByText('Sites & Locations')).toBeTruthy()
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
