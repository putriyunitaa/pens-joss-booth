export default function AnimatedHeading({
  as: Tag = 'h1',
  text = '',
  lines,
  highlightLine = -1,
  className = '',
  ...props
}) {
  const headingLines = lines || [text]
  const accessibleText = headingLines.join(' ')
  const wordOffsets = headingLines.map((_, lineIndex) =>
    headingLines.slice(0, lineIndex).reduce((total, line) => total + line.split(' ').length, 0),
  )

  return (
    <Tag {...props} className={`animated-heading ${className}`} aria-label={accessibleText}>
      {headingLines.map((line, lineIndex) => (
        <span className="animated-heading-line" aria-hidden="true" key={`${lineIndex}:${line}`}>
          {line.split(' ').map((word, index) => {
            const currentWordIndex = wordOffsets[lineIndex] + index
            return (
            <span
              className={`animated-heading-word ${lineIndex === highlightLine ? 'heading-word-highlight' : ''}`}
              style={{ '--word-index': currentWordIndex }}
              key={`${currentWordIndex}:${word}`}
            >
              {word}
            </span>
            )
          })}
        </span>
      ))}
    </Tag>
  )
}
