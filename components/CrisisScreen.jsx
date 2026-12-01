'use client'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

// Full-screen help. Text links are keyed to each service's own number.
// onContinue is passed only when a post can also be flagged to moderators.
export default function CrisisScreen({ onClose, onContinue, closeLabel = 'Go back', title = 'Are you safe right now?' }) {
  const box = useRef(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const before = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    box.current?.focus()
    function onKey(e) {
      if (e.key === 'Escape') { close.current(); return }
      if (e.key !== 'Tab' || !box.current) return
      const els = box.current.querySelectorAll('a[href],button')
      const first = els[0], last = els[els.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      before?.focus?.()
    }
  }, [])

  return createPortal((
    <div className="crisis-screen" role="dialog" aria-modal="true" aria-labelledby="crisis-title" ref={box} tabIndex={-1}>
      <div className="crisis-body">
        <h2 id="crisis-title">{title}</h2>
        <p>You can talk to a trained person now, for free. What you wrote is still saved on this page.</p>
        <div className="crisis-links">
          <a className="crisis-main" href="tel:988">Call 988<small>Suicide Crisis Helpline, Canada and US, any time</small></a>
          <a href="sms:988">Text 988<small>Same helpline, by text</small></a>
          <a href="sms:686868?&body=CONNECT">Text CONNECT to 686868<small>Kids Help Phone, Canada</small></a>
          <a href="tel:18006686868">Call 1-800-668-6868<small>Kids Help Phone, Canada</small></a>
          <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">Find a line in another country<small>findahelpline.com</small></a>
        </div>
        <p>If you or someone else is in danger right now, call <a href="tel:911">911</a> or your local emergency number. If there’s an adult you trust nearby, go to them.</p>
        <div className="crisis-actions">
          <button type="button" className="btn ghost" onClick={onClose}>{closeLabel}</button>
          {onContinue && <button type="button" className="btn ghost" onClick={onContinue}>I’m safe, continue</button>}
        </div>
        {onContinue && <p className="crisis-fine">If you continue, a moderator will be asked to look at the post. They won’t see your name on an anonymous post.</p>}
      </div>
    </div>
  ), document.body)
}
