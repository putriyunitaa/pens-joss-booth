export default function SelectCard({ selected, className = '', type = 'button', ...props }) {
  return (
    <button
      {...props}
      type={type}
      className={`select-card ${className}${selected ? ' selected' : ''}`}
      aria-pressed={selected}
    />
  )
}
