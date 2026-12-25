import { useEffect, useRef } from 'react'

function Portrait({ onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="portrait"
      aria-label="A message from Benjamin Ayeni"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <img src="/portrait.jpg" width="720" height="960" alt="Benjamin Ayeni" />
      <p>
        Deeply grateful for your love, prayers, and steady strength that carried
        us throughout this year. May 2027 bring you peace, good health, and
        lasting joy. Amen!
      </p>
      <p className="signoff">— Benjamin Ayeni</p>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </dialog>
  )
}

export default Portrait
