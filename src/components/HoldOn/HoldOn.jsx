export default function HoldOn({ overlay = false }) {
  return <p className={overlay ? 'hold-on hold-on-overlay' : 'hold-on'} role="status" aria-label="Loading" />
}
