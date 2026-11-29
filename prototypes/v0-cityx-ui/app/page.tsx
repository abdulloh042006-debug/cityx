'use client'

import { useState } from 'react'
import { CityScene } from '@/components/city-scene'
import { EntryDialog } from '@/components/entry-dialog'
import { CircleHelp, Compass, Crown, Heart, Home, MapPin, Moon, Sparkles, Sun, Trophy, UserRound } from 'lucide-react'

export default function Page() {
  const [entryOpen, setEntryOpen] = useState(true)
  const [nickname, setNickname] = useState('')
  const [nightMode, setNightMode] = useState(true)
  const [selectedPlace, setSelectedPlace] = useState('Tashkent City')
  const [panel, setPanel] = useState<'home' | 'ranking' | 'help'>('home')
  const [isFavorite, setIsFavorite] = useState(false)

  const enterAsGuest = () => {
    setNickname('Mehmon')
    setEntryOpen(false)
  }

  return (
    <main className={`city-app ${nightMode ? 'night' : 'day'}`}>
      <CityScene selectedPlace={selectedPlace} onSelect={setSelectedPlace} />
      <header className="topbar">
        <a className="brand" href="#city" aria-label="CityX bosh sahifa">
          <span className="brand-mark"><span /></span>
          <span><strong>CITYX</strong><small>VIRTUAL TASHKENT · DEMO</small></span>
        </a>
        <div className="top-center"><span className="live-dot" /> DEMO MUHIT <span className="top-divider" /> UI PROTOTIPI</div>
        <div className="top-actions">
          <button className="rank-chip" onClick={() => setPanel(panel === 'ranking' ? 'home' : 'ranking')} aria-label="Reytingni ochish"><Trophy size={15} /> Reyting</button>
          <button className="profile-chip" onClick={() => setEntryOpen(true)} aria-label="Demo profilni ochish"><UserRound size={16} /><span>{nickname || 'Mehmon'}</span></button>
        </div>
      </header>

      <div className="map-label label-north">TOSHKENT · CITYX DEMO XARITASI</div>
      <div className="floating-place place-tower"><span className="place-dot" /> TOSHKENT TELEMINORASI</div>
      <div className="floating-place place-park"><span className="place-dot green" /> YAPON BOG‘I</div>
      <div className="floating-place place-city"><span className="place-dot blue" /> TASHKENT CITY</div>

      <aside className="left-rail" aria-label="Shahar menyusi">
        <button className={panel === 'home' ? 'rail-button active' : 'rail-button'} onClick={() => setPanel('home')} aria-label="Mening uyim"><Home size={19} /><span>Uyim</span></button>
        <button className={panel === 'ranking' ? 'rail-button active' : 'rail-button'} onClick={() => setPanel('ranking')} aria-label="Reyting"><Crown size={19} /><span>Reyting</span></button>
        <button className="rail-button" onClick={() => setSelectedPlace('Yangi manzil · demo')} aria-label="Manzil qidirish"><Compass size={19} /><span>Manzil</span></button>
        <button className={panel === 'help' ? 'rail-button active' : 'rail-button'} onClick={() => setPanel(panel === 'help' ? 'home' : 'help')} aria-label="Yordam"><CircleHelp size={19} /><span>Yordam</span></button>
      </aside>

      <section className="place-card" aria-live="polite">
        <div className="card-kicker"><span className="tiny-star">✦</span> SHAHAR NUQTASI</div>
        <div className="selected-title">{selectedPlace}</div>
        <div className="place-meta"><span className="online-pulse" /> Namuna joy <span>·</span> Toshkent</div>
        <div className="card-actions">
          <button className="primary-action" onClick={() => setEntryOpen(true)}><Sparkles size={15} /> Demo profilni ochish</button>
          <button className="icon-action" onClick={() => setIsFavorite((value) => !value)} aria-label={isFavorite ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo‘shish"} aria-pressed={isFavorite}><Heart size={17} fill={isFavorite ? "currentColor" : "none"} /></button>
        </div>
      </section>

      <div className="right-controls">
        <button onClick={() => setNightMode(!nightMode)} aria-label={nightMode ? 'Kunduzgi rejim' : 'Tungi rejim'}>{nightMode ? <Sun size={19} /> : <Moon size={19} />}</button>
        <button onClick={() => setSelectedPlace('Tashkent City')} aria-label="Uyimga qaytish"><Home size={19} /></button>
        <button onClick={() => setSelectedPlace('Shahar xaritasi')} aria-label="Xaritada joylashuv"><MapPin size={19} /></button>
      </div>

      {panel !== 'home' && <aside className="info-panel">
        <button className="panel-close" onClick={() => setPanel('home')} aria-label="Yopish">×</button>
        {panel === 'ranking' ? <><div className="panel-eyebrow"><Trophy size={14} /> DEMO REYTING</div><h2>Namunaviy profillar</h2><div className="rank-row"><b>01</b><span className="avatar gold">A</span><span>@cityx_demo_01<small>Namuna profil</small></span><strong>1,240</strong></div><div className="rank-row"><b>02</b><span className="avatar violet">M</span><span>@cityx_demo_02<small>Namuna profil</small></span><strong>980</strong></div><div className="rank-row"><b>03</b><span className="avatar aqua">S</span><span>@cityx_demo_03<small>Namuna profil</small></span><strong>760</strong></div><p className="help-note">Reytingdagi ismlar va ballar test uchun qo‘yilgan. Haqiqiy foydalanuvchi ma’lumotlari emas.</p></> : <><div className="panel-eyebrow"><CircleHelp size={14} /> TEZKOR YO‘RIQNOMA</div><h2>Shaharni kashf eting</h2><p>Demo nuqtalarni tanlang, mavzu rejimini almashtiring va masshtabni boshqaring. Bu ekran CityX interfeysining dastlabki ko‘rinishi.</p><p className="help-note">Haqiqiy 3D xarita, akkauntlar, uy qurish, multiplayer va server ma’lumotlari bu prototipga ulanmagan.</p></>}
      </aside>}

      <footer className="bottom-bar">
        <div className="weather"><span className="weather-icon">✦</span><span><b>CITYX PREVIEW</b><small>INTERFEYS PROTOTIPI</small></span></div>
        <div className="bottom-center"><span className="keycap">＋</span><span className="hint-text">yaqinlashtirish</span><span className="bottom-divider"/><span className="keycap">−</span><span className="hint-text">uzoqlashtirish</span></div>
        <div className="bottom-right"><span className="online-dot" /> <b>DEMO</b></div>
      </footer>

      {entryOpen && <EntryDialog onGuest={enterAsGuest} onContinue={(value) => { setNickname(value); setEntryOpen(false) }} />}
    </main>
  )
}
