function parseCodeBlocks(content) {
  const sections = [];
  let textLines = [];
  let codeLines = null;

  function pushText() {
    const text = textLines.join('\n');
    if (text.trim()) sections.push({ type: 'text', content: text });
    textLines = [];
  }

  String(content || '').replace(/\r\n/g, '\n').split('\n').forEach((line) => {
    if (/^ {0,3}```/.test(line)) {
      if (codeLines === null) {
        pushText();
        codeLines = [];
      } else {
        sections.push({ type: 'code', content: codeLines.join('\n') });
        codeLines = null;
      }
    } else if (codeLines === null) {
      textLines.push(line);
    } else {
      codeLines.push(line);
    }
  });

  if (codeLines !== null) {
    sections.push({ type: 'code', content: codeLines.join('\n') });
  } else {
    pushText();
  }

  return sections;
}

export default function ForumContent({ children, className = '' }) {
  const sections = parseCodeBlocks(children);

  return (
    <div className={`forum-content ${className}`.trim()}>
      {sections.map((section, index) => (
        section.type === 'code' ? (
          <pre key={index}><code>{section.content}</code></pre>
        ) : (
          <p key={index}>{section.content}</p>
        )
      ))}
    </div>
  );
}
