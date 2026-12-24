import { useEffect, useRef } from 'react'

function Letter({ message, onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="letter"
      aria-label={message.title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="rod" />
      <div className="paper">
        <blockquote>{message.text}</blockquote>
        <p className="source">
          <strong>{message.title}</strong>
          {message.code}
          <br />
          {message.speaker}
        </p>
        <button type="button" onClick={onClose}>
          Wrap it back
        </button>
      </div>
      <div className="rod" />
    </dialog>
  )
}

export default Letter
