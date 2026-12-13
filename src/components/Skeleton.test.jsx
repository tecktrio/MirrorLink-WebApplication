import { act, fireEvent, render, screen } from '@testing-library/react'
import { LoadingMedia } from './Skeleton'
import UploadProgress from './HoldOn/UploadProgress'
import { trackUpload } from '../serverRequests/requestLoading'

test('each thumbnail stops shimmering independently on load or failure', () => {
  render(<><LoadingMedia alt="First" src="/first.jpg" /><LoadingMedia alt="Second" src="/second.jpg" /></>)
  const [first, second] = screen.getAllByRole('img')
  fireEvent.load(first)
  expect(first.classList.contains('ml-media-pending')).toBe(false)
  expect(second.classList.contains('ml-media-pending')).toBe(true)
  fireEvent.error(second)
  expect(second.classList.contains('ml-media-pending')).toBe(false)
})

test('upload controls stay available and disappear when the upload completes', async () => {
  render(<UploadProgress />)
  let finish, upload
  const pause = jest.fn()
  act(() => {
    upload = trackUpload(report => {
      report('uploading', 42, { pause })
      return new Promise(resolve => { finish = resolve })
    })
  })
  expect(screen.getByRole('progressbar').value).toBe(42)
  fireEvent.click(screen.getByText('Pause upload'))
  expect(pause).toHaveBeenCalledTimes(1)
  await act(async () => { finish(); await upload })
  expect(screen.queryByRole('progressbar')).toBeNull()
})
