import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PublicQrFolder } from './PublicQrFolder'

function mockFullscreen() {
  Object.defineProperties(document, {
    fullscreenEnabled: { configurable: true, value: true },
    fullscreenElement: { configurable: true, writable: true, value: null },
  })
  HTMLElement.prototype.requestFullscreen = jest.fn(function () {
    document.fullscreenElement = this
    document.dispatchEvent(new Event('fullscreenchange'))
    return Promise.resolve()
  })
  document.exitFullscreen = jest.fn(() => {
    document.fullscreenElement = null
    document.dispatchEvent(new Event('fullscreenchange'))
    return Promise.resolve()
  })
}

afterEach(() => {
  delete HTMLElement.prototype.requestFullscreen
  delete document.exitFullscreen
  delete document.fullscreenEnabled
  delete document.fullscreenElement
})

const initialResult = Promise.resolve({
  folder: {
    name: 'Store menu',
    items: [{ id: '1', kind: 'media', title: 'Menu', url: 'https://example.com/menu.png' }],
  },
})

test('double-click enters and exits fullscreen on the same slide', async () => {
  mockFullscreen()
  render(<PublicQrFolder folderId="folder" initialResult={initialResult} />)
  const image = await screen.findByAltText('Menu')
  fireEvent.doubleClick(image)
  await screen.findByRole('button', { name: 'Exit fullscreen' })
  fireEvent.doubleClick(image)
  await screen.findByRole('button', { name: 'Enter fullscreen' })
  expect(document.exitFullscreen).toHaveBeenCalledTimes(1)
  expect(screen.getByAltText('Menu')).toBe(image)
})

test('double-tap toggles fullscreen in a single-item preview', async () => {
  mockFullscreen()
  const preview = document.createElement('div')
  document.body.append(preview)
  try {
    render(<PublicQrFolder folderId="folder" initialResult={initialResult}
      fullscreenTarget={{ current: preview }} />, { container: preview })
    const image = await screen.findByAltText('Menu')
    const touch = { identifier: 1, clientX: 80, clientY: 80 }
    const tap = () => {
      fireEvent.touchStart(image, { touches: [touch] })
      fireEvent.touchEnd(image, { touches: [], changedTouches: [touch] })
    }
    tap()
    expect(document.fullscreenElement).toBeNull()
    tap()
    await waitFor(() => expect(document.fullscreenElement).toBe(preview))
    fireEvent.doubleClick(image)
    expect(document.fullscreenElement).toBe(preview)
    tap()
    tap()
    await waitFor(() => expect(document.fullscreenElement).toBeNull())
  } finally {
    preview.remove()
  }
})
