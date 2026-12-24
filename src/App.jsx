import { useCallback, useEffect, useState } from 'react'
import ChristmasTree from './ChristmasTree.jsx'
import Letter from './Letter.jsx'
import { messages } from './messages.js'

function App() {
  const [active, setActive] = useState(null) // gift being opened
  const [ready, setReady] = useState(false) // lid is off, show the letter

  useEffect(() => {
    if (active === null) return
    const timer = setTimeout(() => setReady(true), 950)
    return () => clearTimeout(timer)
  }, [active])

  const open = useCallback((index) => setActive((current) => current ?? index), [])
  const close = () => {
    setReady(false)
    setActive(null)
  }

  return (
    <main className="scene">
      <ChristmasTree active={active} onSelect={open} />
      <h1 className="sr-only">Merry Christmas and a Happy New Year 2027</h1>
      <aside className="tag">
        <p>Joy &amp; peace to you</p>
        <p className="from">
          From <strong>Benjamin Ayeni</strong>
        </p>
      </aside>
      <nav className="gift-keys" aria-label="Christmas gifts">
        {messages.map((message, index) => (
          <button type="button" key={message.code} onClick={() => open(index)}>
            Open gift {index + 1}
          </button>
        ))}
      </nav>
      {active === null && <p className="hint">Tap a gift to open it</p>}
      {ready && <Letter message={messages[active]} onClose={close} />}
    </main>
  )
}

export default App
