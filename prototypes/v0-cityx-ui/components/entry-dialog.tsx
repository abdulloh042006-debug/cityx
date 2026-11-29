'use client'

import { useState } from 'react'
import { ArrowRight, AtSign, Building2 } from 'lucide-react'

type EntryDialogProps = {
  onGuest: () => void
  onContinue: (nickname: string) => void
}

export function EntryDialog({ onGuest, onContinue }: EntryDialogProps) {
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')

  const submit = () => {
    const cleanNickname = nickname.trim().replace(/^@/, '')
    if (!/^[a-zA-Z0-9._]{3,30}$/.test(cleanNickname)) {
      setError('Nik 3–30 ta belgi bo‘lishi kerak.')
      return
    }
    onContinue(cleanNickname)
  }

  return (
    <div className="entry-overlay">
      <section className="entry-dialog" role="dialog" aria-modal="true" aria-labelledby="entry-title">
        <div className="entry-emblem"><Building2 size={22} strokeWidth={1.6} /></div>
        <div className="entry-kicker">CITYX · VIRTUAL TASHKENT</div>
        <h1 id="entry-title">CityX <span>Virtual Tashkent</span></h1>
        <p className="entry-copy">Toshkentning virtual makonini kashf eting. Bu hozircha interfeys prototipi.</p>
        <label className="nickname-label" htmlFor="nickname"><AtSign size={14} /> CityX demo nikingiz</label>
        <div className="nickname-field"><span>@</span><input id="nickname" value={nickname} onChange={(event) => { setNickname(event.target.value); setError('') }} onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.keyCode !== 229) submit() }} placeholder="masalan: behruz_01" autoComplete="username" /><button type="button" className="dice-button" onClick={() => setNickname(`city_${Math.floor(1000 + Math.random() * 9000)}`)} aria-label="Tasodifiy nik tanlash">↻</button></div>
        {error && <div className="field-error" role="alert">{error}</div>}
        <button className="entry-continue" onClick={submit}>Shaharga kirish <ArrowRight size={16} /></button>
        <div className="entry-separator"><span>YOKI</span></div>
        <button className="guest-button" onClick={onGuest}>Mehmon bo‘lib tomosha qilish <ArrowRight size={14} /></button>
        <p className="entry-footnote">Demo rejim: haqiqiy akkaunt va serverga ulanish hali mavjud emas.</p>
      </section>
    </div>
  )
}
