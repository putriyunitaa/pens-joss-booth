export default function Countdown({ value }) {
  return (
    <div className="camera-countdown-display">
      <svg className="countdown-ring" viewBox="0 0 220 220" aria-hidden="true">
        <circle className="countdown-ring-track" cx="110" cy="110" r="101" />
        <circle className="countdown-ring-progress" cx="110" cy="110" r="101" key={value} />
      </svg>
      <span className="countdown-number" key={value}>{value}</span>
    </div>
  )
}
