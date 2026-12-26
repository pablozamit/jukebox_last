import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, ChevronDown, Compass, MapPin, Shirt, Users, X } from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { SOCIAL_ZONES, CATALOG_BY_ID } from '../../shared/socialCatalog.mjs';
import { wardrobeAction } from './wardrobeStore';
import { db } from './firebase';
import { useSocialPresence } from './hooks/useSocialPresence';
import { useMeetups } from './hooks/useMeetups';
import { useGuests } from './hooks/useGuests';
import { socialRequest } from './socialApi';
import { SOCIAL_TEXT as T, SOCIAL_ZONE_TEXT, INVITE_TEXT, socialErrorMessage } from './socialText.mjs';
import SocialAvatar from './SocialAvatar';
import SocialPeopleList from './SocialPeopleList';
import SocialInvitationInbox from './SocialInvitationInbox';
import DjCard from './DjCard';
import AvatarWardrobe from './AvatarWardrobe';
import AvatarMenu from './AvatarMenu';
import { canWearPatch } from './djLevels.mjs';
import SocialMapPreview from './SocialMapPreview';
import SocialVenueMap from './SocialVenueMap';
import { useSocialDialogFocus } from './hooks/useSocialDialogFocus';
import './SocialMapPanel.css';

export default function SocialMapPanel({ userId, isRegistered, userData, catalog = [], lang = 'es', onRegister = () => {}, getServerTime = Date.now, VenueView, venueProps }) {
  const [expanded, setExpanded] = useState(false);
  return <SocialPanelErrorBoundary lang={lang}><SocialMapPanelSession VenueView={VenueView} venueProps={venueProps} expanded={expanded} setExpanded={setExpanded} key={userId || 'guest'} userId={userId} isRegistered={isRegistered} userData={userData} catalog={catalog} lang={lang} onRegister={onRegister} getServerTime={getServerTime} /></SocialPanelErrorBoundary>;
}

class SocialPanelErrorBoundary extends Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    const language = this.props.lang === 'en' ? 'en' : 'es';
    const t = T[language];
    if (this.state.hasError) return <section className="social-panel social-panel-error" aria-label={t.title}><strong>{t.title}</strong><p role="alert">{t.offline}</p><button type="button" className="social-primary-button" onClick={() => this.setState({ hasError: false })}>{t.retry}</button></section>;
    return this.props.children;
  }
}

function SocialMapPanelSession({ VenueView, venueProps, expanded, setExpanded, userId, isRegistered, userData, catalog = [], lang = 'es', onRegister = () => {}, getServerTime = Date.now }) {
  const language = lang === 'en' ? 'en' : 'es';
  const t = T[language];
  const [selectedUid, setSelectedUid] = useState(null);
  const [selectedCard, setSelectedCard] = useState(null);
  const [cardLoading, setCardLoading] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [selfPage, setSelfPage] = useState(null);
  const readingWardrobe = wardrobeOpen || selfPage === 'top' || selfPage === 'accessory';
  const patchKey = 'catrina.dj.patch.' + userId;
  const [chosenPatch, setChosenPatch] = useState(() => {
    try { return Number(localStorage.getItem(patchKey)); } catch { return 0; }
  });
  const earned = isRegistered ? userData?.totalPointsEarned || 0 : 0;
  const backPatch = canWearPatch(earned, chosenPatch) ? chosenPatch : 0;
  function choosePatch(min) {
    if (!isRegistered || (min !== 0 && !canWearPatch(earned, min))) return;
    setChosenPatch(min);
    try { localStorage.setItem(patchKey, String(min)); } catch { /* Private browsing may disable storage. */ }
  }
  const [favoriteOpen, setFavoriteOpen] = useState(false);
  const [favoriteSearch, setFavoriteSearch] = useState('');
  const [peopleTab, setPeopleTab] = useState(VenueView ? 'people' : 'map');
  const [blockedOpen, setBlockedOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [inventoryState, setInventoryState] = useState({ userId: null, items: [] });
  const [pointsOverride, setPointsOverride] = useState(null);
  const panelRef = useRef(null);
  const returnFocusRef = useRef(null);
  const cardRequestRef = useRef(0);
  const directCard = useRef(false);
  const expansionInitializedRef = useRef(false);
  const collapsedButtonRef = useRef(null);
  const expandedCloseRef = useRef(null);
  const favoriteDialogRef = useSocialDialogFocus(() => setFavoriteOpen(false), favoriteOpen);
  const { profile, people, presence, isVisible, expired, count:memberCount, invitations: registeredInvites, blockedIds, stale, error: initError, refresh, show, hide, act } = useSocialPresence({ userId, isRegistered, expanded: expanded || !!VenueView, getServerTime, lang: language });

  const songs = useMemo(() => {
    if (Array.isArray(catalog)) return catalog.filter(song => song?.id && song?.title);
    return Object.entries(catalog || {}).map(([id, song]) => ({ id, ...song })).filter(song => song?.id && song?.title);
  }, [catalog]);
  const matchingSongs = useMemo(() => {
    const needle = favoriteSearch.trim().toLocaleLowerCase(language);
    return songs.filter(song => !needle || `${song.title} ${song.artist || ''}`.toLocaleLowerCase(language).includes(needle)).slice(0, 30);
  }, [songs, favoriteSearch, language]);
  const publicPeople = useMemo(() => people.filter(person => !blockedIds.has(person.uid)), [people, blockedIds]);
  const guests = useGuests({enabled: !!userData, userId, isRegistered, getServerTime, lang: language, djName:userData?.djName});
  const roomPeople = [...publicPeople, ...guests.roster];
  const guestView = !isRegistered;
  const muted = guestView ? guests.muted : !!profile?.muteInvites;
  const visible = guestView ? !guests.hidden && !!guests.id : isVisible;
  const count = memberCount + guests.roster.length + (guestView && visible && !guests.error ? 1 : 0);
  const visiblePeopleLabel = count === 1 ? (language === 'en' ? 'person visible on the map' : 'persona visible en el mapa') : t.visibleCount;
  const myId = guestView ? guests.id : userId;
  const meetups = useMeetups({ enabled: visible, me: myId, session: guestView ? guests.number : profile?.version,
    people: roomPeople, getServerTime, lang: language, muted });
  const invitations = [...registeredInvites, ...meetups.rows].sort((a,b) => b.createdAt - a.createdAt);
  const mapPeople = useMemo(() => [...presence.filter(person => !blockedIds.has(person.uid)),
    ...guests.roster.map(p=>['jukebox','wc'].includes(p.zone)?{...p,zone:'tables'}:p)], [presence, blockedIds, guests.roster]);
  const inventory = isRegistered && readingWardrobe && inventoryState.userId === userId ? inventoryState.items : [];
  const points = pointsOverride && pointsOverride.base === userData?.points ? pointsOverride.value : userData?.points || 0;

  useEffect(() => {
    if (!userId || !isRegistered || !readingWardrobe) return undefined;
    return onSnapshot(collection(db, 'socialUsers', userId, 'inventory'), snapshot => setInventoryState({ userId, items: snapshot.docs.map(item => ({ itemId: item.id, ...item.data() })) }), () => {});
  }, [userId, isRegistered, readingWardrobe]);
  useEffect(() => {
    if (!expansionInitializedRef.current) { expansionInitializedRef.current = true; return undefined; }
    const frame = requestAnimationFrame(() => (expanded ? expandedCloseRef.current : collapsedButtonRef.current)?.focus());
    return () => cancelAnimationFrame(frame);
  }, [expanded]);
  useEffect(() => {
    if (!expanded) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [expanded]);
  const closeCard = useCallback(() => {
    cardRequestRef.current += 1;
    if (directCard.current) setExpanded(false);
    directCard.current = false;
    setSelectedUid(null); setSelectedCard(null); setCardLoading(false);
    requestAnimationFrame(() => returnFocusRef.current?.focus?.());
  }, [setExpanded]);

  const currentGuest = guests.roster.find(person => person.uid === selectedUid);
  const selectedCardIsCurrent = selectedUid === userId ? isVisible : roomPeople.some(person => person.uid === selectedUid);
  useEffect(() => {
    if (!selectedUid || selectedCardIsCurrent) return;
    const frame = requestAnimationFrame(closeCard);
    return () => cancelAnimationFrame(frame);
  }, [selectedUid, selectedCardIsCurrent, closeCard]);

  useEffect(() => {
    if (!selectedCard) return undefined;
    const onKeyDown = event => { if (event.key === 'Escape') closeCard(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCard, closeCard]);

  const openCard = useCallback(async (uid, direct = false) => {
    const person = guests.roster.find(item => item.uid === uid) || publicPeople.find(item => item.uid === uid);
    if (uid !== userId && !person) return;
    if (uid === userId && !isVisible) {
      setMessage(t.errorNoPresence);
      return;
    }
    const requestToken = cardRequestRef.current + 1;
    cardRequestRef.current = requestToken;
    directCard.current = direct;
    returnFocusRef.current = document.activeElement;
    if (person?.guest) {
      setSelectedUid(uid); setCardLoading(false); setSelectedCard(person);
      return;
    }
    setSelectedUid(uid); setCardLoading(true); setSelectedCard(null);
    try {
      const data = await socialRequest('card', { uid });
      const targetStillVisible = uid === userId ? isVisible : publicPeople.some(item => item.uid === uid);
      if (requestToken === cardRequestRef.current && targetStillVisible) setSelectedCard(data.card || null);
    } catch (error) {
      if (requestToken === cardRequestRef.current) { setMessage(socialErrorMessage(error, language)); setSelectedUid(null); }
    } finally { if (requestToken === cardRequestRef.current) setCardLoading(false); }
  }, [guests.roster, publicPeople, userId, isVisible, t.errorNoPresence, language]);

  const withBusy = useCallback(async (fn, rethrow = false) => {
    setBusy(true); setMessage('');
    try { return await fn(); }
    catch (error) { setMessage(error?.message === t.errorNoPresence ? t.errorNoPresence : socialErrorMessage(error, language)); if (rethrow) throw error; return null; }
    finally { setBusy(false); }
  }, [t.errorNoPresence, language]);

  const setPresenceZone = zone => withBusy(async () => {
    await show(zone);
    remember(false);
    setMessage('');
  });
  const chooseMapZone = zone => {
    if (busy) return;
    if (!isRegistered) {
      const spot={terrace:[0,-4],entrance:[.8,1],pool:[1.3,5.86],bar:[-.19,14.61],foosball:[.81,3.54],tables:[-1,10.36]}[zone];
      if (spot) guests.onMove(...spot);
      if (guests.hidden) guests.toggle();
      return;
    }
    setPresenceZone(zone);
  };
  const choiceKey='catrina.mapChoice.'+userId;
  const [choice,setChoice]=useState(null);
  const chose=useMemo(()=>{
    if(choice?.key===choiceKey)return choice.hidden;
    try{return localStorage.getItem(choiceKey)==='1'}catch{return false}
  },[choice,choiceKey]);
  const remember=(hidden=true)=>{
    setChoice({key:choiceKey,hidden});
    try { if(hidden)localStorage.setItem(choiceKey,'1'); else localStorage.removeItem(choiceKey) } catch {}
  };
  const hidePresence = () => withBusy(async () => { await hide(); remember(); closeCard(); setMessage(''); });
  const invite = async (recipientId, type) => {
    if (!visible) throw new Error(t.errorNoPresence);
    const person = roomPeople.find(p => p.uid === recipientId);
    if (!person) throw new Error('permission-denied');
    if (invitations.some(row => row.status === 'pending' && [row.senderId, row.recipientId].includes(recipientId))) throw new Error('pending invitation');
    if (guestView || person.guest) return meetups.send(person, type);
    return act('invite', { recipientId, type, requestId: makeRequestId() });
  };
  const respond = async (id, response) => {
    const row = invitations.find(item => item.id === id);
    if (!row) throw new Error('expired');
    if (row.stamp) return meetups.respond(row, response);
    return response === 'cancelled' ? act('cancel', { id }) : act('respond', { id, response });
  };
  const quickAction = async fn => {
    try {
      const result = await fn();
      if (result?.invitation?.status === 'expired') throw new Error('expired');
      return '';
    } catch (error) {
      return error.message === t.errorNoPresence ? t.errorNoPresence : socialErrorMessage(error, language);
    }
  };
  const sendInvite = type => withBusy(async () => {
    await invite(selectedUid, type);
    setMessage(`${t.inviteSent}: ${INVITE_TEXT[type]?.[language] || type}`);
  });
  const inviteAction = (id, response) => withBusy(() => respond(id, response));
  const cancelInvite = id => withBusy(() => respond(id, 'cancelled'));
  const muteInvites = value => guestView ? guests.mute(value) : withBusy(() => act('preferences', { muteInvites: value }));
  const blockPerson = uid => withBusy(async () => { await act('block', { uid }); closeCard(); });
  const unblockPerson = uid => withBusy(() => act('unblock', { uid }));
  const equipItem = itemId => withBusy(async () => {
    if (CATALOG_BY_ID[itemId]?.catalogVersion === 2) return wardrobeAction(db, userId, 'equip', itemId);
    await act('equip', { itemId });
    await refresh();
  }, true);
  const buyItem = itemId => withBusy(async () => {
    const result = CATALOG_BY_ID[itemId]?.catalogVersion === 2
      ? await wardrobeAction(db, userId, 'buy', itemId)
      : await act('buy', { itemId, requestId: makeRequestId() });
    if (Number.isFinite(result?.points)) setPointsOverride({ base: userData?.points, value: result.points });
  }, true);

  const saveFavorite = song => withBusy(async () => {
    const favoriteSong = song ? { id: song.id, title: song.title } : null;
    await act('favorite', { songId: favoriteSong?.id || null });
    setFavoriteOpen(false); setFavoriteSearch('');
  });

  const invitationRows = invitations.map(invitation => ({ ...invitation, direction: invitation.recipientId === myId ? 'incoming' : 'outgoing', currentUserId: myId }));
  const ownPresence = presence.find(person => person.uid === userId);
  const currentEquipped = profile?.equipped || ownPresence?.equipped;
  const favoriteSong = profile?.favoriteSong;
  const closeExpanded = () => { setExpanded(false); if (!VenueView) setPeopleTab('map'); };
  const registerFromPanel = () => {
    closeExpanded();
    requestAnimationFrame(() => requestAnimationFrame(() => onRegister()));
  };
  const handlePanelKeyDown = event => {
    if (!expanded) return;
    if (event.key === 'Escape' && !favoriteOpen && !wardrobeOpen && !selectedCard) {
      event.preventDefault();
      closeExpanded();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = panelRef.current?.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])');
    if (!focusable?.length) { event.preventDefault(); panelRef.current?.focus(); return; }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  };

  const pendingInvitations = invitations.filter(item => item.status === 'pending').length;
  const venueTitle = language === 'en' ? 'People & invitations' : 'Gente e invitaciones';
  const closeLabel = VenueView ? t.closeButton : t.close;
  const panel = <section ref={panelRef} className={`social-panel ${VenueView ? 'venue-people' : ''} ${expanded ? 'is-expanded' : 'is-collapsed'}`} aria-label={expanded ? undefined : t.title} aria-labelledby={expanded ? 'social-panel-heading' : undefined} aria-modal={expanded || undefined} role={expanded ? 'dialog' : undefined} tabIndex={expanded ? -1 : undefined} onKeyDown={handlePanelKeyDown}>
    {!expanded ? <div className="social-collapsed-row">
      <button ref={collapsedButtonRef} type="button" className="social-collapsed-main" onClick={() => setExpanded(true)} aria-label={`${t.open}. ${count} ${visiblePeopleLabel}${pendingInvitations ? `. ${pendingInvitations} ${t.invitations}` : ''}`} aria-expanded="false" aria-controls="social-map-panel-content">
        <span className="social-collapsed-heading"><span className="social-title-copy"><strong>{t.title}</strong><small><span className="social-live-glyph" aria-hidden="true"><span /></span>{count ? count + ' ' + visiblePeopleLabel : language === 'en' ? 'Choose your spot in the bar' : 'Elige tu sitio en el bar'}</small></span><span className="social-preview-cta">{pendingInvitations > 0 && <span className="social-preview-invites"><Bell size={13} aria-hidden="true" />{pendingInvitations}</span>}<span className="social-collapsed-cta"><MapPin size={15} aria-hidden="true" /><span>{language === 'en' ? 'Explore map' : 'Explorar mapa'}</span><ChevronDown size={14} aria-hidden="true" /></span></span></span>
        <SocialMapPreview lang={language} />
      </button>
    </div> : <>
      <header className="social-panel-header">
        <div className="social-panel-heading"><span className="social-live-glyph" aria-hidden="true"><span /></span><div><span className="social-eyebrow" id="social-panel-heading">{VenueView ? venueTitle : t.title}</span><p><Users size={14} aria-hidden="true" />{VenueView ? (language === 'en' ? 'Other people' : 'Otras personas') + ' · ' + roomPeople.length : count + ' ' + visiblePeopleLabel}{stale && <em>{t.stale}</em>}</p></div></div>
        <div className="social-panel-tools">
          <button ref={expandedCloseRef} type="button" className="social-icon-button social-minimize-button" onClick={closeExpanded} aria-label={closeLabel} title={closeLabel}><ChevronDown size={19} aria-hidden="true" /><span>{closeLabel}</span></button>
        </div>
      </header>
      {VenueView && <a className="social-text-button" style={{padding:'8px 16px',color:'#87efd3'}} target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=La+Catrina&query_place_id=ChIJ13ZwFMtIYA0RXd2gtnk2_oc">{language==='en'?'Check busyness on Google Maps ↗':'Ver afluencia en Google Maps ↗'}</a>}
      {(message || initError) && <div className="social-status-message" role="status">{message || initError}{initError && !message && <button type="button" className="social-text-button" onClick={refresh}>{t.retry}</button>}</div>}
      {stale && <div className="social-status-message is-warning" role="status">{t.stale}</div>}
      {peopleTab === 'map' && count === 0 && <div className="social-map-first-use"><strong>{language === 'en' ? 'Be the first to appear' : 'Inaugura el mapa'}</strong><span>{language === 'en' ? 'Tap your spot on the plan.' : 'Toca en el plano el lugar donde estás.'}</span></div>}
      {!VenueView && <div className="social-view-tabs" aria-label={language === 'en' ? 'Social map view' : 'Vista del mapa social'}><button type="button" aria-pressed={peopleTab === 'map'} aria-controls="social-map-panel-content" onClick={() => setPeopleTab('map')}>{t.scene}</button><button type="button" aria-pressed={peopleTab === 'people'} aria-controls="social-map-panel-content" onClick={() => setPeopleTab('people')}>{language === 'en' ? 'Other DJs' : 'Otros DJs'} <b>{roomPeople.length}</b></button></div>}
      {peopleTab === 'map' && <p className="social-map-help">{language === 'en' ? 'Tap an area to appear there. Drag to move the plan; use +, − or centre to navigate.' : 'Toca una zona para aparecer allí. Arrastra para moverte y usa +, − o centrar para navegar.'}</p>}
      <div className="social-map-content" id="social-map-panel-content" role="region" aria-label={peopleTab === 'map' ? t.scene : t.list} tabIndex={peopleTab === 'people' ? 0 : undefined}>
        {peopleTab === 'map' ? <SocialVenueMap people={mapPeople} onSelect={openCard} onSelectZone={busy ? undefined : chooseMapZone} lang={language} /> : <SocialPeopleList people={roomPeople} lang={language} onSelect={openCard} emptyText={VenueView ? (language === 'en' ? 'Nobody else is visible yet.' : 'Aún no hay nadie más visible.') : t.empty} />}
      </div>
      {guestView ? <p className="social-presence-help">
        {guests.hidden ? (language === 'en' ? 'Your avatar is hidden.' : 'Tu personaje está oculto.') :
          (language === 'en' ? 'Others see your DJ name and your spot in the virtual bar.' : 'Los demás ven tu nombre de DJ y tu posición en el bar virtual.')}
      </p> : <p className="social-presence-help">{VenueView ? (language === 'en' ? 'You choose which area to share.' : 'Solo se comparte la zona que elijas.') : t.presenceHelp}</p>}
      {(guests.error || meetups.failed) && <p role="status">{language === 'en' ? 'Guest connection unavailable.' : 'Sin conexión con los invitados.'}</p>}
      <SocialInvitationInbox invitations={invitationRows} lang={language} onRespond={inviteAction} onCancel={cancelInvite} onMute={muteInvites} muteInvites={muted} isRegistered={isRegistered || !!guestView} />

      <div className="social-presence-controls">
        {guestView ? <div className="social-presence-main">
          <strong title={guests.name}>{guests.name}</strong>
          <button type="button" className="social-control-button" onClick={guests.toggle}>
            {guests.hidden ? (language === 'en' ? 'Show me' : 'Hacerme visible') : (language === 'en' ? 'Hide me' : 'Ocultarme')}
          </button>
          <button type="button" className="social-primary-button" onClick={registerFromPanel}>{t.registerButton}</button>
        </div> : <>
        <div className={`social-presence-main ${isVisible ? 'is-visible' : 'is-hidden'}`}>
        {isVisible ? <label className="social-zone-select"><Compass size={16} /><span>{t.chooseZone}</span><select aria-label={t.chooseZone} value={profile.zone || 'entrance'} disabled={busy} onChange={event => setPresenceZone(event.target.value)}>{SOCIAL_ZONES.map(zone => <option key={zone.id} value={zone.id}>{SOCIAL_ZONE_TEXT[zone.id]?.[language] || zone.label[language]}</option>)}</select></label> : <div className="social-appear-controls">
          <label className="social-zone-select"><Compass size={16} /><span>{t.chooseZone}</span><select aria-label={t.chooseZone} defaultValue="terrace" id={`social-zone-${userId || 'guest'}`}>{SOCIAL_ZONES.map(zone => <option key={zone.id} value={zone.id}>{SOCIAL_ZONE_TEXT[zone.id]?.[language] || zone.label[language]}</option>)}</select></label>
          {isRegistered ? <button type="button" className="social-primary-button" disabled={busy} onClick={() => setPresenceZone(document.getElementById(`social-zone-${userId || 'guest'}`)?.value || 'terrace')}>{VenueView ? (language === 'en' ? 'Show me' : 'Hacerme visible') : t.show}</button> : <button type="button" className="social-primary-button" onClick={registerFromPanel}>{t.registerButton}</button>}
        </div>}
        {isVisible && <button type="button" className="social-control-button" onClick={hidePresence} disabled={busy}><MapPin size={15} />{t.hide}</button>}
        </div>
        </>}
        {isRegistered && <div className="social-own-actions"><div className="social-own-group"><button type="button" className="social-avatar-entry" onClick={() => setWardrobeOpen(true)}><SocialAvatar equipped={currentEquipped} size={34} /><span>{t.wardrobe}</span><Shirt size={15} /></button>{isVisible && <button type="button" className="social-text-button" onClick={() => openCard(userId)}>{t.ownCard}</button>}</div><button type="button" className="social-text-button social-favorite-entry" onClick={() => setFavoriteOpen(true)}><span aria-hidden="true">♫</span>{favoriteSong?.title || t.favoritePicker}</button></div>}
        {isRegistered && blockedIds.size > 0 && <><button type="button" className="social-text-button social-blocked-toggle" aria-expanded={blockedOpen} onClick={() => setBlockedOpen(value => !value)}>{t.blockedPeople} · {blockedIds.size}</button>{blockedOpen && <div className="social-blocked-list">{Array.from(blockedIds).map(uid => <div key={uid}><span>{people.find(person => person.uid === uid)?.name || 'DJ'}</span><button type="button" onClick={() => unblockPerson(uid)} disabled={busy}>{t.unblock}</button></div>)}</div>}</>}
      </div>

      {cardLoading && selectedCardIsCurrent && <div className="social-card-loading" role="status">{language === 'en' ? 'Opening DJ card…' : 'Abriendo la ficha…'}</div>}
      {selectedCard && selectedCardIsCurrent && <DjCard key={selectedUid} card={currentGuest || selectedCard} venue={venueProps} lang={language} isOwn={selectedUid === userId} onClose={closeCard} onInvite={sendInvite} onBlock={blockPerson} onUnblock={unblockPerson} onWardrobe={() => { closeCard(); setWardrobeOpen(true); }} />}
      {wardrobeOpen && <AvatarWardrobe profile={profile} inventory={inventory} points={points} lang={language} onClose={() => setWardrobeOpen(false)} onEquip={equipItem} onBuy={buyItem} />}
      {favoriteOpen && <div className="social-wardrobe-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setFavoriteOpen(false); }}><section ref={favoriteDialogRef} className="social-favorite-picker" role="dialog" aria-modal="true" aria-labelledby="social-favorite-title" tabIndex={-1}><header><div><span className="social-eyebrow">{t.favorite}</span><h2 id="social-favorite-title">{t.favoritePicker}</h2></div><button type="button" className="social-icon-button" onClick={() => setFavoriteOpen(false)} aria-label={t.closeButton}><X size={18} /></button></header><input type="search" value={favoriteSearch} onChange={event => setFavoriteSearch(event.target.value)} placeholder={t.searchSongs} /><div className="social-song-list">{matchingSongs.map(song => <button type="button" key={song.id} onClick={() => saveFavorite(song)} disabled={busy}><span><strong>{song.title}</strong><small>{song.artist}</small></span><span>♫</span></button>)}{matchingSongs.length === 0 && <p className="social-empty">{t.noSongs}</p>}</div>{favoriteSong && <button type="button" className="social-text-button" onClick={() => saveFavorite(null)} disabled={busy}>{t.clearFavorite}</button>}</section></div>}
    </>}
  </section>;
  if (VenueView) return <>
    <VenueView {...venueProps} social={{
      equipped: currentEquipped, people: roomPeople, onMove: guests.onMove, pendingInvitations,
      stale: !!(stale || initError || guests.error), isVisible, zone: profile?.zone, expanded: expanded || !!selfPage,
      meetings: { rows: invitationRows, muted, visible,
        send: (uid, type) => quickAction(() => invite(uid, type)),
        reply: (id, response) => quickAction(() => respond(id, response)) },
      backPatch, openSelf() { setSelfPage('menu'); },
      closeMenus() {
        setSelfPage(null);
        setWardrobeOpen(false); setFavoriteOpen(false); setBlockedOpen(false)
        if (selectedUid) closeCard()
        closeExpanded()
      },
      openSocial(uid) {
        setExpanded(true);
        setPeopleTab('people');
        if (uid) openCard(uid, true);
      },
    }}/>
    {isRegistered && userData?.djName && profile && (!profile.visible || expired) && !chose && !expanded && !selfPage && !venueProps.overlayOpen &&
      <MapChoice name={userData.djName} en={language==='en'} busy={busy} skip={()=>remember()}
        enter={()=>setPresenceZone(profile.zone || 'tables')} error={message}/>}
    {selfPage && createPortal(<div className="self-portal">
      <AvatarMenu page={selfPage} setPage={setSelfPage} lang={language} registered={isRegistered}
        name={userData?.djName} earned={earned} equipped={currentEquipped} patch={backPatch} choosePatch={choosePatch}
        onAccount={() => { setSelfPage(null); venueProps.onAccount(); }}
        wardrobe={{ inventory, points, onBuy: buyItem, onEquip: equipItem }} />
    </div>, document.body)}
    {expanded && createPortal(<>
      <div className="venue-people-shade" aria-hidden="true" onClick={closeExpanded} />
      {panel}
    </>, document.body)}
  </>;
  return expanded ? createPortal(panel, document.body) : panel;
}

function MapChoice({name,en,enter,skip,busy,error}){
  const ref=useRef(null)
  useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>dialog.close()},[])
  return <dialog ref={ref} className="dj-entry" aria-labelledby="map-choice" onCancel={skip}>
    <h2 id="map-choice">{en?'Join the map?':'¿Aparecer en el mapa?'}</h2>
    <p>{en?'Other DJs will see you as ':'Los demás DJs te verán como '}<strong>{name}</strong>{en?'. Change your spot or hide in People.':'. En Gente puedes cambiar de zona u ocultarte.'}</p>
    {error&&<small role="alert">{error}</small>}
    <button className="entry-go" type="button" disabled={busy} onClick={enter}>{en?'Join the map':'Aparecer en el mapa'}</button>
    <button className="entry-login" type="button" disabled={busy} onClick={skip}>{en?'Stay hidden':'Seguir oculto'}</button>
  </dialog>
}

function makeRequestId() {
  return globalThis.crypto?.randomUUID?.() || `social-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
