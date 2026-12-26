import { ArrowLeft, ChevronRight, Disc3, Glasses, Lock, Shirt, User, X } from 'lucide-react';
import AvatarWardrobe from './AvatarWardrobe';
import SocialAvatar from './SocialAvatar';
import { useSocialDialogFocus } from './hooks/useSocialDialogFocus';
import { translations } from './translations';
import { LEVELS, PATCHES, canWearPatch, getLevelName, patchImage } from './djLevels.mjs';
import './AvatarMenu.css';

const labels = {
  es: {
    title: 'Mi personaje', guest: 'DJ invitado', top: 'Ropa', accessory: 'Accesorios', patches: 'Parches de DJ',
    account: 'Mi perfil', login: 'Iniciar sesión', close: 'Cerrar', back: 'Volver', remove: 'Quitar', wear: 'Equipar',
    hint: 'Los parches se llevan en la espalda. Se desbloquean al subir de nivel y no gastan puntos.',
    local: 'Tu elección se guarda en este dispositivo.', points: 'puntos acumulados',
  },
  en: {
    title: 'My character', guest: 'Guest DJ', top: 'Clothes', accessory: 'Accessories', patches: 'DJ patches',
    account: 'My profile', login: 'Sign in', close: 'Close', back: 'Back', remove: 'Remove', wear: 'Equip',
    hint: 'Patches go on your back. They unlock as you level up and cost no points.',
    local: 'Your selection is saved on this device.', points: 'lifetime points',
  },
};

export default function AvatarMenu({ page, setPage, lang, name, registered, equipped, earned, patch, choosePatch, onAccount, wardrobe }) {
  const l = labels[lang];
  const t = translations[lang];
  const next = LEVELS.find(level => level.min > earned);
  const patches = page === 'patches';
  const closet = page === 'top' || page === 'accessory';
  const close = () => setPage(null);
  const back = () => setPage('menu');
  const dialog = useSocialDialogFocus(patches ? back : close, !closet);
  if (closet) return <AvatarWardrobe {...wardrobe} initialCategory={page} profile={{ equipped }} lang={lang}
    onClose={back} onLogin={registered ? null : onAccount} />;
  return <div className="self-shade" onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <section className="self-menu" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="avatar-title">
      <header>
        {patches && <button aria-label={l.back} onClick={back}><ArrowLeft size={20}/></button>}
        <h2 id="avatar-title">{patches ? l.patches : l.title}</h2>
        <button aria-label={l.close} onClick={close}><X size={21}/></button>
      </header>
      <div className="self-level">
        <SocialAvatar equipped={equipped || { top: 'tee-teal' }} size={66} />
        <div>
          <strong>{name || (registered ? 'DJ' : l.guest)}</strong>
          <span>{getLevelName(earned, t)} · {earned}{next && ' / ' + next.min} pts</span>
          <progress aria-label={l.points} max={next?.min || earned} value={earned}/>
        </div>
      </div>
      {patches ? <>
        <p>{l.hint}</p>
        {PATCHES.map(({ min }) => {
          const unlocked = canWearPatch(earned, min);
          const active = patch === min;
          return <button className="self-choice" key={min} disabled={!unlocked} aria-pressed={active}
            onClick={() => choosePatch(active ? 0 : min)}>
            <img width="38" height="38" alt="" src={patchImage(min)}/>
            <span>{getLevelName(min, t)}</span>
            <small>{unlocked ? active ? l.remove : l.wear : <><Lock size={14}/>{min} pts</>}</small>
          </button>;
        })}
        {registered && <p>{l.local}</p>}
      </> : [['top', <Shirt size={20}/>], ['accessory', <Glasses size={20}/>], ['patches', <Disc3 size={20}/>]].map(([key, icon]) =>
        <button className="self-choice" key={key} onClick={() => setPage(key)}>
          {icon}<span>{l[key]}</span>
          {key === 'patches' && <small>{PATCHES.filter(level => level.min <= earned).length} / {PATCHES.length}</small>}
          <ChevronRight size={17}/>
        </button>)}
      {(!patches || !registered) && <button className="self-account" onClick={onAccount}>
        <User size={17}/>{registered ? l.account : l.login}
      </button>}
    </section>
  </div>;
}
