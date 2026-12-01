'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import CrisisScreen from '@/components/CrisisScreen'

const OPTIONS = [
  ['better', 'It got better'],
  ['same', 'About the same'],
  ['heavier', 'It got heavier'],
]
const HEARD = {
  better: 'Someone you opened an umbrella for says things got better.',
  same: 'Someone you opened an umbrella for says things are about the same.',
  heavier: 'Someone you opened an umbrella for says things got heavier.',
}
const excerpt = (t = '') => (t.length > 70 ? t.slice(0, 70) + '…' : t)

// Shows nothing until supabase/clearing.sql has been run.
export default function ClearingPrompts() {
  const [asks, setAsks] = useState([])
  const [heard, setHeard] = useState([])
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [help, setHelp] = useState(false)

  useEffect(() => {
    if (!supabase) return
    ;(async () => {
      const { data } = await supabase.auth.getUser()
      if (!data.user) return
      const [a, h] = await Promise.all([supabase.rpc('clearing_prompts'), supabase.rpc('clearings_heard')])
      setAsks(a.data || [])
      setHeard(h.data || [])
    })()
  }, [])

  async function answer(id, outcome) {
    if (outcome === 'heavier') setHelp(true)   // help first, even if saving fails
    setBusy(id); setError('')
    const { error: e } = await supabase.rpc('answer_clearing', { sid: id, result: outcome })
    setBusy(null)
    if (e) { setError('That didn’t save. Try again in a minute.'); return }
    setAsks((list) => list.filter((s) => s.story_id !== id))
    setDone('Saved. The people who opened an umbrella for you will see your answer.')
  }

  return (
    <>
      {error && <p className="reject-banner" role="alert">{error}</p>}
      <p className="clearing-done" role="status">{done}</p>
      {asks.map((s) => (
        <section className="clearing" key={s.story_id}>
          <h3>How are things now?</h3>
          <p>You wrote: &ldquo;{excerpt(s.body)}&rdquo;</p>
          <div className="thanks-row">
            {OPTIONS.map(([key, label]) => (
              <button key={key} type="button" className="thanks-chip" disabled={busy === s.story_id}
                onClick={() => answer(s.story_id, key)}>{label}</button>
            ))}
          </div>
          <small>Your answer goes to the people who opened an umbrella for you. You can also ignore this.</small>
        </section>
      ))}
      {heard.map((h) => (
        <section className="clearing" key={h.story_id}>
          <p><b>{HEARD[h.outcome]}</b></p>
          <p>Their story: &ldquo;{excerpt(h.body)}&rdquo;</p>
        </section>
      ))}
      {help && <CrisisScreen title="Thanks for saying so. Do you want to talk to someone?" closeLabel="Back to inbox" onClose={() => setHelp(false)} />}
    </>
  )
}
