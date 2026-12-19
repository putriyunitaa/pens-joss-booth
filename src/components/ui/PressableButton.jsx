export default function PressableButton({ className = '', type = 'button', ...props }) {
  return <button {...props} type={type} className={`pressable-button ${className}`} />
}
