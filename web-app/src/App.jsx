import {bridgeState} from './catalogPolicy.mjs'
import DjNameGate from './DjNameGate'
import {cleanGuestName} from './guestPresence.mjs'
import { useEffect, useState, lazy, Suspense, useMemo } from 'react';
import { collection, doc, getDocFromServer, increment, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, SOCIAL_MAP_ENABLED, IS_LOCAL_DEMO } from './firebase';
import { translations } from './translations';
import { withProposalRaceRetry } from './queueTransaction.mjs';
import { tokenLimits } from './appLogic.js';
import { useTheme } from './ThemeContext';
import { useToast } from './Toast';
import { TextureOverlay, OrnamentalDivider } from './Ornaments';
import TriviaGift from './TriviaGift';
import MyNight from './MyNight';
import LiveQuiz from './LiveQuiz';
import {savedSearches,searchMusic,rankInfo,rankText} from './musicTools.mjs';
import HeaderBar from './HeaderBar';
import LastCallBanner from './LastCallBanner';
import NowPlayingCard from './NowPlayingCard';
import NightlyTopBanner from './NightlyTopBanner';
import QueuePanel from './QueuePanel';
import ActivityTicker from './ActivityTicker';
import CatalogSection from './CatalogSection';
import HelpModal from './HelpModal';
import PlayingBanner from './PlayingBanner';
import AuthModal from './AuthModal';
import OutOfTokensModal from './OutOfTokensModal';
import DesignSurveyModal from './DesignSurveyModal';
import { Search, X, HelpCircle, ArrowUp } from 'lucide-react';
import { useServerTime } from './hooks/useServerTime';
import { useJukeboxData } from './hooks/useJukeboxData';
import { useUserSession } from './hooks/useUserSession';
import { useCatalogView } from './hooks/useCatalogView';
import { useGsapEffects } from './hooks/useGsapEffects';
import { useThemeSwitch } from './hooks/useThemeSwitch';
import { useDesignSurvey } from './hooks/useDesignSurvey';
import { useNotifications } from './hooks/useNotifications';
import {
  CATALOG_PAGE_SIZE,
} from './constants';

import {useReactions} from './useReactions'
import {choices} from '../../shared/reactions.mjs'

const Profile = lazy(() => import('./Profile'));
const StatsModal = lazy(() => import('./StatsModal'));
const SocialMapPanel = lazy(() => import('./SocialMapPanel'));

export default function App({ Venue = null }) {
  const { theme } = useTheme();
  const toast = useToast();
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'es');
  const [fullJukebox, setFullJukebox] = useState(false);
  const [summary,showSummary]=useState(false)
  const [quizOpen,setQuizOpen]=useState(false)
  const [trivia,showTrivia]=useState(false)
  const [recent,setRecent]=useState([])
  const [confirmation,confirmSong]=useState(null)
  const t = translations[lang];

  const { getServerTime, currentTime } = useServerTime();

  const { catalog, loading, online, delays, catalogError, retryCatalog, activeQueue, nowPlaying, cooldowns, activeUsersCount, playedHistory, leaderId, nightlyTop, lastNightTop, weeklyTop } = useJukeboxData({ toast, t });

  const {
    userId,
    isRegistered,
    userData,
    userProposals,
    userVotes,
    showRegister,
    setShowRegister,
    showLogin,
    setShowLogin,
    showProfile,
    setShowProfile,
    regEmail,
    setRegEmail,
    regPassword,
    setRegPassword,
    regDjName,
    setRegDjName,
    authErrorMsg,
    setAuthErrorMsg,
    authMode,
    setAuthMode,
    handleRegister,
    handleLogin,
    handleForgotPassword,
    handleLogout,
  } = useUserSession({ toast, t });

  const needsName=!!(userId&&userData)&&!(isRegistered?userData.djName?.trim():cleanGuestName(userData.djName))
  const favorites = useMemo(() => userData?.favorites || [], [userData?.favorites]);

  const [showHelp, setShowHelp] = useState(false);
  const [helpStep, setHelpStep] = useState(0);
  const [showScroll, setShowScroll] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [isQueueCollapsed, setIsQueueCollapsed] = useState(false);
  const [isTickerCollapsed, setIsTickerCollapsed] = useState(false);
  const [showLastCall, setShowLastCall] = useState(true);
  const [showOutTokenCTA, setShowOutTokenCTA] = useState(false);

  const {
    searchTerm,
    setSearchTerm,
    catalogFilter,
    setCatalogFilter,
    visibleCount,
    setVisibleCount,
    queueSongs,
    filteredCatalog,
    visibleCatalog,
    topSongId,
  } = useCatalogView({ catalog, activeQueue, favorites, userProposals, userVotes });

  const currentTimestamp = currentTime;
  const connection=bridgeState(nowPlaying?.lastActive,getServerTime(),online)
  const isBridgeActive=connection==='live'
  const reactions=useReactions(!needsName&&userData?userId:null,nowPlaying,isBridgeActive,getServerTime())

  const {
    discRef,
    countersRef,
    npCardRef,
    heartRef,
    voteButtonRefs,
    voteCountRefs,
    lastVotedSongId,
    setLastVotedSongId,
    animateVote,
  } = useGsapEffects({
    nowPlaying,
    activeQueue,
    isBridgeActive,
    catalog,
    searchTerm,
    isQueueCollapsed,
    userProposals,
    userVotes,
  });

  const checkIsStaffHours = () => {
    const now = new Date(currentTime);
    const day = now.getDay();
    const time = now.getHours() + now.getMinutes() / 60;
    const isEveningOpen = day >= 1 && day <= 6 && time >= 19;
    const isMorningOpen = (day >= 2 || day === 0) && time <= 1.5;
    return isEveningOpen || isMorningOpen;
  };
  const isStaffHours = checkIsStaffHours();

  const {
    activityEvents,
    activityFeedUnavailable,
    isLastCall,
    showPlayingBanner,
    playingBannerData,
    closePlayingBanner,
    ownVoteRef,
    lastVoteCountsRef,
    lastManualRemoveRef,
  } = useNotifications({
    lang,
    userId,
    userData,
    userProposals,
    activeQueue,
    catalog,
    queueSongs,
    nowPlaying,
    isBridgeActive,
    currentTime,
    isStaffHours,
    t,
    toast,
    getServerTime,
  });

  const { themeSwitching, handleToggleTheme } = useThemeSwitch({ t, toast });
  const { showDesignSurvey, surveySubmitted, submitDesignSurvey, dismissSurvey } = useDesignSurvey({ theme, userId });

  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const handleScroll = () => {
      setShowScroll(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const djDisplayName = (userData?.djName && userData.djName.trim()) ? userData.djName.trim() : t.anonymous;

  const toggleFavorite = (songId) => {
    if (!userId) {
      toast(t.authError, 'error');
      return;
    }
    const next = favorites.includes(songId)
      ? favorites.filter(id => id !== songId)
      : [...favorites, songId];
    return setDoc(doc(db, 'users', userId), { favorites: next }, { merge: true })
      .then(() => true)
      .catch((error) => { toast(t.firebaseError + error.message, 'error'); return false; });
  };

  const { proposals: MAX_PROPOSALS, votes: MAX_VOTES } = tokenLimits({ ...userData, isRegistered }, getServerTime());

  const handleRemoveAction = async (songId, intent) => {
    if (!userId) return;
    lastManualRemoveRef.current = { songId, at: getServerTime() };
    try {
      const userRef = doc(db, 'users', userId);
      const songRef = doc(db, 'songs', songId);
      return await runTransaction(db, async (transaction) => {
        const [userSnap, songSnap] = await Promise.all([
          transaction.get(userRef),
          transaction.get(songRef),
        ]);
        if (!userSnap.exists()) return;

        const currentUser = userSnap.data();
        const currentVotes = currentUser.votes || [];
        const currentProposals = currentUser.proposals || [];
        const hasVote = currentVotes.includes(songId);
        const hasProposal = currentProposals.includes(songId);
        if (!hasVote && !hasProposal) return;

        // A stale tap or transaction retry must never withdraw the other token.
        if (intent === 'unvote' && !hasVote) return;
        if (intent === 'withdraw' && !hasProposal) return;
        const withdraw = intent === 'withdraw' || (!hasVote && hasProposal)
        // Keep the separate vote (and everybody else's votes) intact.
        if(withdraw && hasVote && songSnap.exists() && songSnap.data().votes<2)return false;
        const nextVotes = hasVote && !withdraw ? currentVotes.filter(id => id !== songId) : currentVotes;
        const nextProposals = withdraw
          ? currentProposals.filter(id => id !== songId)
          : currentProposals;

        transaction.set(userRef, {
          proposals: nextProposals,
          votes: nextVotes,
        }, { merge: true });

        if (songSnap.exists()) {
          const currentVotes = songSnap.data().votes || 0;
          if (currentVotes <= 1) transaction.delete(songRef);
          else transaction.update(songRef, { votes: currentVotes - 1 });
        }
        return true;
      });
    } catch (error) {
      toast(t.firebaseError + error.message, 'error');
    }
  };

  const handleVote = async (song, queueOnly = false, moveFrom = null) => {
    if(!isBridgeActive||!online||song.blocked||moveFrom===song.id)return false
    if (!userId) {
      toast(t.authError, 'error');
      return;
    }

    // Registro optimista: evita notificarte a ti mismo tu propio voto
    if(moveFrom)lastManualRemoveRef.current={songId:moveFrom,at:getServerTime()}
    const previousOwnVote = ownVoteRef.current;
    const ownVoteMarker = { songId: song.id, at: getServerTime() };
    ownVoteRef.current = ownVoteMarker;
    let voteWasProposal = false;
    lastVoteCountsRef.current[song.id] = (activeQueue[song.id]?.votes || 0) + 1;
    try {
      const votedAt = serverTimestamp();
      const userRef = doc(db, 'users', userId);
      const songRef = doc(db, 'songs', song.id);
      const sourceRef=moveFrom?doc(db,'songs',moveFrom):null
      const eventRef = doc(collection(db, 'songs', song.id, 'voteEvents'));

      // Usuario y canción forman una sola operación lógica. Si una de las dos
      // escrituras falla, la transacción revierte ambas y no se consume el voto.
      const outcome = await withProposalRaceRetry(recordSongRead => runTransaction(db, async (transaction) => {
        const [userSnap, songSnap] = await Promise.all([
          transaction.get(userRef),
          transaction.get(songRef),
        ]);
        const source=sourceRef?await transaction.get(sourceRef):null
        if(moveFrom&&(!source?.exists()||!userSnap.data()?.votes?.includes(moveFrom)||!songSnap.exists()))
          return {status:'noop',votes:songSnap.data()?.votes||0}
        const proposalRace = recordSongRead(songSnap.exists());
        const currentUser = userSnap.exists() ? userSnap.data() : {};
        const currentProposals = currentUser.proposals || [];
        const currentVotes = currentUser.votes || [];
        const effectiveIsProposal = !songSnap.exists();
        // A song can leave the queue between the tap and the transaction.
        if (queueOnly && effectiveIsProposal) return { status: 'noop', votes: 0 };
        voteWasProposal = effectiveIsProposal;
        const alreadyApplied = effectiveIsProposal
          ? currentProposals.includes(song.id)
          : currentVotes.includes(song.id);
        if (alreadyApplied || (proposalRace && currentProposals.includes(song.id))) {
          return { status: 'noop', votes: songSnap.exists() ? songSnap.data().votes : 0 };
        }

        const { proposals: actualMaxProposals, votes: actualMaxVotes } = tokenLimits(currentUser, getServerTime());

        let finalProposals = [...currentProposals];
        let finalVotes = [...currentVotes];
        let shouldIncrementSongVote = false;

        // --- TOKEN LIMIT CHECK --- (Server-side validation)
        if (effectiveIsProposal) {
            if (currentProposals.length >= actualMaxProposals) {
                // User has reached proposal limit, abort transaction
                throw new Error(t.proposalLimitReached);
            }
        } else { // It's a vote
            if (currentVotes.length - (moveFrom?1:0) >= actualMaxVotes) {
                // User has reached vote limit, abort transaction
                throw new Error(t.voteLimitReached);
            }
        }
        // --- END TOKEN LIMIT CHECK ---

        if (effectiveIsProposal) {
            finalProposals.push(song.id);
            shouldIncrementSongVote = true;
        } else { // Es un voto
            if(source){
              finalVotes=finalVotes.filter(id=>id!==moveFrom)
              if(source.data().votes===1)transaction.delete(sourceRef)
              else transaction.update(sourceRef,{votes:source.data().votes-1})
            }
            finalVotes.push(song.id);
            shouldIncrementSongVote = true;
        }

        transaction.set(userRef, {
            proposals: finalProposals,
            votes: finalVotes,
        }, { merge: true });

        if (shouldIncrementSongVote) {
            if (songSnap.exists()) {
                transaction.update(songRef, {
                    votes: increment(1),
                    lastEventId: eventRef.id,
                    ...(effectiveIsProposal ? { proposerName: djDisplayName } : {}),
                });
            } else {
                transaction.set(songRef, {
                    title: song.title,
                    votes: 1,
                    lastEventId: eventRef.id,
                    firstVotedAt: votedAt,
                    proposerName: djDisplayName,
                });
            }
        }
        // El evento viaja dentro de la misma transacción que el voto. Las reglas
        // comprueban con getAfter() que usuario y canción cambiaron de verdad;
        // así no se pueden fabricar estadísticas con un addDoc independiente.
        transaction.set(eventRef, {
          kind: 'vote_event',
          userId,
          songId: song.id,
          title: song.title,
          type: effectiveIsProposal ? 'proposal' : 'vote',
          voterName: currentUser.djName || 'ANONYMOUS',
          ts: Math.round(getServerTime()),
        });
      }), async () => (await getDocFromServer(songRef)).exists());
      if (outcome?.status === 'noop') {
        if (ownVoteRef.current === ownVoteMarker) ownVoteRef.current = previousOwnVote;
        lastVoteCountsRef.current[song.id] = outcome.votes;
        return;
      }

      // Los contadores los calcula el bridge a partir de este evento confirmado.
      // El navegador no escribe mapas de estadísticas arbitrarios.
      // El bridge limpia votes/proposals del usuario al empezar la cancion;
      // sin este recuerdo local el banner "tu cancion esta sonando" perderia la referencia.
      try {
        const key = 'jb-my-tracks';
        const today = new Date().toDateString();
        const prev = JSON.parse(localStorage.getItem(key) || '{}');
        const mine = prev.date === today ? prev : { date: today, proposals: [], votes: [] };
        const list = voteWasProposal ? mine.proposals : mine.votes;
        if (!list.includes(song.id)) list.push(song.id);
        if (song.title && !list.includes(song.title)) list.push(song.title);
        localStorage.setItem(key, JSON.stringify(mine));
      } catch { /* sin localStorage */ }
      setLastVotedSongId(song.id);
      animateVote(song.id);
      confirmSong(voteWasProposal?song:null)
      return voteWasProposal ? 'proposal' : 'vote';
    } catch (error) {
      lastVoteCountsRef.current[song.id] = activeQueue[song.id]?.votes || 0;
      let errorMessage = t.firebaseError + error.message;
      if (error.message === "Proposal limit reached.") {
        errorMessage = t.proposalLimitReached;
      } else if (error.message === "Vote limit reached.") {
        errorMessage = t.voteLimitReached;
      } else if (error.message === "Already proposed this song." || error.message === "Already voted for this song.") {
        // These errors are from the idempotency check in the transaction, but should ideally be caught by the UI
        // Fallback if UI check fails
        errorMessage = t.alreadyVoted;
      }
      toast(errorMessage, 'error');
    }
  };

  // B1: el bridge solo escribe nowPlaying una vez por canción (con startedAt, epoch ms);
  // el progreso se calcula en local con el reloj del servidor y se refresca con el tic de 10s.
  const calculateElapsed = () => {
    if (!nowPlaying) return 0;
    let elapsed;
    if (nowPlaying.startedAt) {
      elapsed = (getServerTime() - nowPlaying.startedAt) / 1000;
    } else if (typeof nowPlaying.currentTime === 'number') {
      elapsed = nowPlaying.currentTime; // compatibilidad con nowPlaying antiguos (bridge sin actualizar)
    } else {
      return 0;
    }
    return Math.min(Math.max(elapsed, 0), nowPlaying.totalTime || elapsed);
  };

  const calculateProgress = () => {
    if (!nowPlaying || !nowPlaying.totalTime || nowPlaying.totalTime === 0) return 0;
    return (calculateElapsed() / nowPlaying.totalTime) * 100;
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const isCatrina = theme === 'catrina';
  const baseBgClass = isCatrina ? 'bg-[#0f0d0a]' : 'bg-zinc-950';
  const mainTextClass = isCatrina ? 'text-[#f5ecd7]' : 'text-white';

  useEffect(()=>{
    if(!Venue)return
    const fast=()=>{
      window.catrinaFast=false
      setFullJukebox('fast')
    }
    if(window.catrinaFast)fast()
    window.addEventListener('catrina-fast',fast)
    return ()=>window.removeEventListener('catrina-fast',fast)
  },[Venue])
  useEffect(()=>{
    if(fullJukebox==='fast' && userId){
      window.catrinaLoad?.(100)
      const input=document.getElementById('jukebox-song-search')
      input?.scrollIntoView({block:'center'})
      if(!needsName)input?.focus({preventScroll:true})
    }
  },[fullJukebox,userId,needsName])
  useEffect(()=>{setRecent(savedSearches(userId))},[fullJukebox,userId])
  function closeTop(){
    if(quizOpen)setQuizOpen(false)
    else if(summary)showSummary(false)
    else if(trivia)document.querySelector('.trivia-close')?.click()
    else if(showOutTokenCTA&&!isRegistered)setShowOutTokenCTA(false)
    else if(showRegister)setShowRegister(false)
    else if(showLogin)setShowLogin(false)
    else if(showStats)setShowStats(false)
    else if(showProfile)setShowProfile(false)
    else if(showHelp)setShowHelp(false)
    else setFullJukebox(false)
  }
  const fast=fullJukebox==='fast'
  const visibleQueue=fullJukebox!=='suggest'&&searchTerm?searchMusic(queueSongs,searchTerm):queueSongs
  const place=confirmation&&userProposals.includes(confirmation.id)&&rankInfo(queueSongs,confirmation.id)
  if (loading && !Venue) {
    return (
      <div className={`min-h-screen ${baseBgClass} flex items-center justify-center`}>
        <span className={isCatrina ? 'text-brand-gold font-display tracking-widest' : 'text-brand-gold'}>{t.loading}</span>
      </div>
    );
  }

  return (
    <div className={`min-h-screen pb-24 font-sans selection:bg-brand-neon-purple/30 jukebox-bg relative ${baseBgClass}`}>
      {needsName&&!showLogin&&!showRegister&&<DjNameGate key={userId} uid={userId} lang={lang} setLang={setLang}
        hidden={!isRegistered&&localStorage.getItem('catrina.hideGuest')==='1'}
        login={!isRegistered?()=>{setAuthMode('login');setShowLogin(true)}:null}/>}
      <LiveQuiz userId={userId} ready={!!(userId&&userData&&!needsName)} lang={lang} now={getServerTime}
        open={quizOpen} setOpen={setQuizOpen} reward={userData?.quizReward}/>
      {Venue && <Venue reactions={reactions} onHits={()=>setShowStats('hits')} leaderId={leaderId} catalogLoading={loading} fast={fast} needsName={needsName}
        {...{ userId, userData, isRegistered, catalog, activeQueue, queueSongs, nowPlaying, isBridgeActive,
          cooldowns, delays, connection, online, catalogError, retryCatalog, favorites, userVotes, userProposals, getServerTime, lang, setLang,
          handleVote, handleRemoveAction, toggleFavorite }}
        maxProposals={MAX_PROPOSALS} maxVotes={MAX_VOTES}
        onAccount={() => { if (isRegistered) setShowProfile(true); else { setAuthMode('login'); setShowLogin(true); } }}
        onRegister={() => { setAuthMode('register'); setShowRegister(true); }}
        onStats={() => setShowStats(true)}
        openFull={(query = '') => {
          setSearchTerm(query); setCatalogFilter('all'); setVisibleCount(CATALOG_PAGE_SIZE)
          setFullJukebox(query ? 'suggest' : 'classic')
        }}
        onSummary={()=>showSummary(true)} onTrivia={()=>showTrivia(true)} closeTop={closeTop}
        overlayOpen={quizOpen || summary || trivia || showHelp || fullJukebox || showStats || showRegister || showLogin || showProfile || (showOutTokenCTA && !isRegistered)}
        closeMenus={() => {
          setQuizOpen(false);showSummary(false);showTrivia(false)
          setFullJukebox(false); setShowHelp(false)
          setShowStats(false); setShowRegister(false); setShowLogin(false)
          setShowProfile(false); setShowOutTokenCTA(false)
        }}
      />}
      {(!Venue || fullJukebox) && <div data-panel={fullJukebox || undefined} className={Venue ? 'venue-full jukebox-bg ' + baseBgClass : 'contents'}>
      {Venue && <button className="venue-back" onClick={() => setFullJukebox(false)}>
        {lang === 'en' ? '← Back to jukebox 3D' : '← Volver a la jukebox 3D'}
      </button>}
      <TextureOverlay />
      {themeSwitching && <div className="theme-transition-overlay" />}

      {/* ===== HEADER ===== */}
      {!fast&&<HeaderBar
        isRegistered={isRegistered}
        isCatrina={isCatrina}
        lang={lang}
        setLang={setLang}
        themeSwitching={themeSwitching}
        handleToggleTheme={handleToggleTheme}
        onProfileClick={() => { if (isRegistered) setShowProfile(true); else { setAuthMode('login'); setShowLogin(true); } }}
        onStatsClick={() => setShowStats(true)}
        t={t}
      />}

      {!fast&&fullJukebox !== 'suggest' && <div className="px-4 pt-3 max-w-lg mx-auto">
        {!Venue && <a className="block rounded-xl border border-amber-200/30 bg-zinc-900 text-amber-100 text-center font-semibold py-3 mb-3" href="/3d">
          {lang === 'en' ? 'Open the 3D jukebox' : 'Abrir la jukebox 3D'}
        </a>}
        {!Venue && SOCIAL_MAP_ENABLED && (
          <Suspense fallback={null}>
            <SocialMapPanel
              userId={userId}
              isRegistered={isRegistered}
              userData={userData}
              catalog={catalog}
              lang={lang}
              getServerTime={getServerTime}
              onRegister={() => { setAuthMode('register'); setShowRegister(true); }}
            />
          </Suspense>
        )}
        <a
          href="#jukebox-song-search"
          className={`mt-3 flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${isCatrina ? 'border-brand-gold/35 bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/15' : 'border-brand-neon-purple/30 bg-brand-neon-purple/10 text-white hover:bg-brand-neon-purple/20'}`}
        >
          <Search size={17} aria-hidden="true" />
          {lang === 'en' ? 'Search or suggest a song' : 'Busca o propone una canción'}
          <ArrowUp size={15} className="rotate-45" aria-hidden="true" />
        </a>
      </div>}

      {/* ===== MAIN ===== */}
      <main className="p-4 space-y-6 max-w-lg mx-auto">
        {fullJukebox !== 'suggest' && <>
        {!fast&&<>
        {IS_LOCAL_DEMO && <p className="text-center text-xs text-theme-muted" role="status">{lang === 'en' ? 'Local preview · test data' : 'Vista local · datos de prueba'}</p>}
        <button
          onClick={() => { setHelpStep(0); setShowHelp(true); }}
          className={`w-full flex items-center justify-center gap-2 py-2 transition-colors text-sm font-medium ${isCatrina ? 'text-brand-gold/30 hover:text-brand-gold' : 'text-zinc-500 hover:text-brand-neon-purple'}`}
        >
          <HelpCircle size={18} />
          {t.howItWorks}
        </button>

        {isLastCall && showLastCall && (
          <LastCallBanner isCatrina={isCatrina} t={t} onClose={() => setShowLastCall(false)} />
        )}

        {/* ===== NOW PLAYING ===== */}
        <NowPlayingCard
          npCardRef={npCardRef}
          discRef={discRef}
          heartRef={heartRef}
          nowPlaying={nowPlaying}
          isBridgeActive={isBridgeActive}
          isCatrina={isCatrina}
          mainTextClass={mainTextClass}
          activeQueue={activeQueue}
          userVotes={userVotes}
          cooldowns={cooldowns}
          currentTimestamp={currentTimestamp}
          maxVotes={MAX_VOTES}
          handleVote={handleVote}
          isStaffHours={isStaffHours}
          calculateElapsed={calculateElapsed}
          calculateProgress={calculateProgress}
          formatTime={formatTime}
          t={t}
        />
        {(!Venue||fullJukebox==='classic')&&reactions.canReact&&(
          <div className="flex items-center justify-center gap-1 my-3" role="group"
            aria-label={lang==='en'?'React without spending votes':'Reacciona sin gastar votos'}>
            {choices.map(([kind,emoji,es,en])=><button key={kind}
              className="min-w-11 h-11 flex-1 max-w-20 rounded-xl border border-amber-100/20 text-amber-100 bg-zinc-900 aria-pressed:bg-teal-900 aria-pressed:border-teal-300"
              aria-label={(lang==='en'?en:es)+' · '+(reactions.counts[kind]||0)}
              aria-pressed={kind===reactions.selected} disabled={!!reactions.pending}
              onClick={async()=>{
                const status=await reactions.send(kind)
                if(status===429)toast(lang==='en'?'Wait a few seconds to switch.':'Espera unos segundos para cambiar.')
                else if(status&&status!==200)toast(lang==='en'?'Couldn’t send reaction.':'No se pudo enviar la reacción.','error')
              }}>
              {emoji} <span className="text-xs">{reactions.counts[kind]||''}</span>
            </button>)}
            <button className="px-2 h-11 rounded-xl bg-amber-100 text-zinc-900 text-xs font-bold"
              onClick={()=>setShowStats('hits')}>{lang==='en'?'Top hits':'Temazos'}</button>
          </div>
        )}

        <TriviaGift userId={userId} t={t} lastTriviaAt={userData?.lastTriviaAt || null} isRegistered={isRegistered} getServerTime={getServerTime} />

        {(isStaffHours ? nightlyTop : lastNightTop) && <NightlyTopBanner nightlyTop={isStaffHours ? nightlyTop : lastNightTop} label={isStaffHours ? t.djOfNight : t.djOfLastNight} isCatrina={isCatrina} mainTextClass={mainTextClass} t={t} />}
        {!isStaffHours && weeklyTop && <NightlyTopBanner nightlyTop={weeklyTop} label={t.weeklyTop} isCatrina={isCatrina} mainTextClass={mainTextClass} t={t} />}

        {isCatrina && <OrnamentalDivider />}

        </>}
        {(loading||catalogError||!online||connection==='checking')&&<div role="status" className="text-center text-amber-200 py-3">
          {loading?t.loading:!online?(lang==='en'?'Offline':'Sin conexión'):catalogError?(lang==='en'?'Catalogue unavailable':'No se pudo actualizar el catálogo'):(lang==='en'?'Checking Kodi…':'Comprobando conexión con Kodi…')}
          {!loading&&<button className="ml-3 py-2 underline" onClick={retryCatalog}>{lang==='en'?'Retry':'Reintentar'}</button>}
        </div>}
        {/* ===== STICKY COUNTERS + SEARCH + QUEUE ===== */}
        <div className={`sticky top-[100px] z-40 space-y-4 pb-4 border-b ${isCatrina ? 'border-brand-gold/10 shadow-2xl' : 'border-zinc-800/50 shadow-2xl'} ${baseBgClass}`}>
          <div ref={countersRef} className="flex gap-2">
            <div className={`jukebox-counter ${userProposals.length < MAX_PROPOSALS ? 'jukebox-counter-proposals' : 'jukebox-counter-spent'}`}>
              {t.proposalsLabel} · {Math.max(0,MAX_PROPOSALS-userProposals.length)} {lang==='en'?'left':'disponibles'}
            </div>
            <div className={`jukebox-counter ${userVotes.length < MAX_VOTES ? 'jukebox-counter-votes' : 'jukebox-counter-spent'}`}>
              {t.votesLabel} · {Math.max(0,MAX_VOTES-userVotes.length)} {lang==='en'?'left':'disponibles'}
            </div>
          </div>

          {(userData?.freeProposals || 0) > 0 && (
            <p className={`text-[10px] font-bold ${isCatrina ? 'text-brand-gold/50' : 'text-brand-neon-purple/60'}`}>
              {t.triviaBonusLine.replace('{p}', userData.freeProposals).replace('{v}', userData.freeVotes || 0)}
            </p>
          )}

          <div className="relative">
            <Search className="jukebox-search-icon" size={20} />
            <input
              id="jukebox-song-search"
              onBlur={()=>setRecent(savedSearches(userId,searchTerm))}
              onKeyDown={e=>{if(e.key==='Enter')e.target.blur()}}
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => { confirmSong(null);setSearchTerm(e.target.value); setVisibleCount(CATALOG_PAGE_SIZE); }}
              className={`w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-10 text-white placeholder-zinc-500 focus:outline-none focus:ring-1 transition-all ${isCatrina ? 'jukebox-search' : 'focus:border-brand-neon-purple focus:ring-brand-neon-purple'}`}
            />
            {searchTerm && (
              <button
                aria-label={lang==='en'?'Clear search':'Borrar búsqueda'}
                onPointerDown={e=>e.preventDefault()}
                onClick={() => {
                  confirmSong(null); setSearchTerm(''); setVisibleCount(CATALOG_PAGE_SIZE);
                  document.getElementById('jukebox-song-search')?.focus({preventScroll:true});
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 hover:text-red-400 p-1"
              >
                <X size={20} />
              </button>
            )}
          </div>

          {!searchTerm&&recent.length>0&&<div className="flex flex-wrap gap-2 text-sm text-amber-100">
            {recent.map(q=><button className="truncate max-w-full p-2" key={q} onClick={()=>{setSearchTerm(q);setVisibleCount(CATALOG_PAGE_SIZE)}}>{q}</button>)}
            <button onClick={()=>setRecent(savedSearches(userId,null))}>{lang==='en'?'Clear':'Borrar'}</button>
          </div>}
          {place&&<div role="status" className="text-sm text-amber-100">
            <p>{confirmation.title} · {rankText(place,lang==='en')}</p>
            {!userVotes.includes(confirmation.id)&&userVotes.length<MAX_VOTES&&<button className="py-3 mr-5 underline" onClick={()=>handleVote(confirmation,true)}>{lang==='en'?'Vote for my song':'Votar mi canción'}</button>}
            <button className="py-3 underline" onClick={()=>{setSearchTerm('');setIsQueueCollapsed(false);confirmSong(null)}}>{lang==='en'?'View queue':'Ver cola'}</button>
          </div>}
          {visibleQueue.length > 0 && (
            <QueuePanel
              isCatrina={isCatrina}
              mainTextClass={mainTextClass}
              queueSongs={visibleQueue}
              topSongId={topSongId}
              nowPlaying={nowPlaying}
              userVotes={userVotes}
              userProposals={userProposals}
              favorites={favorites}
              cooldowns={cooldowns}
              currentTimestamp={currentTimestamp}
              maxVotes={MAX_VOTES}
              isBridgeActive={isBridgeActive}
              lastVotedSongId={lastVotedSongId}
              activeUsersCount={activeUsersCount}
              isQueueCollapsed={searchTerm?false:isQueueCollapsed}
              onToggleCollapse={() => setIsQueueCollapsed(!isQueueCollapsed)}
              onToggleFavorite={toggleFavorite}
              onRemoveAction={handleRemoveAction}
              handleVote={handleVote}
              voteButtonRefs={voteButtonRefs}
              voteCountRefs={voteCountRefs}
              t={t}
            />
          )}
        </div>

        {!fast&&<ActivityTicker
          isCatrina={isCatrina}
          activityEvents={activityEvents}
          activityFeedUnavailable={activityFeedUnavailable}
          playedHistory={playedHistory}
          isTickerCollapsed={isTickerCollapsed}
          onToggleCollapse={() => setIsTickerCollapsed(!isTickerCollapsed)}
          t={t}
        />}

        {isCatrina && <OrnamentalDivider />}

        </>}
        {/* ===== CATALOG ===== */}
        {!(fullJukebox!=='suggest'&&searchTerm&&visibleQueue.length&&!filteredCatalog.length&&catalogFilter==='all')&&<CatalogSection
          isCatrina={isCatrina}
          mainTextClass={mainTextClass}
          catalogFilter={catalogFilter}
          setCatalogFilter={setCatalogFilter}
          setVisibleCount={setVisibleCount}
          searchTerm={searchTerm}
          filteredCatalog={filteredCatalog}
          visibleCatalog={visibleCatalog}
          visibleCount={visibleCount}
          isBridgeActive={isBridgeActive}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          handleVote={handleVote}
          userProposals={userProposals}
          maxProposals={MAX_PROPOSALS}
          cooldowns={cooldowns}
          currentTimestamp={currentTimestamp}
          nowPlaying={nowPlaying}
          userId={userId}
          voteButtonRefs={voteButtonRefs}
          t={t}
        />}
      </main>

      {/* ===== HELP MODAL ===== */}
      {showHelp && (
        <HelpModal
          isCatrina={isCatrina}
          mainTextClass={mainTextClass}
          helpStep={helpStep}
          setHelpStep={setHelpStep}
          onClose={() => setShowHelp(false)}
          t={t}
        />
      )}

      {/* ===== SCROLL TO TOP ===== */}
      {showScroll && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className={isCatrina ? 'jukebox-scroll-top' : 'fixed bottom-6 right-6 z-50 w-12 h-12 bg-zinc-900 border border-brand-neon-purple text-brand-neon-purple rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(176,38,255,0.5)] transition-all hover:scale-110 active:scale-95'}
        >
          <ArrowUp size={24} />
        </button>
      )}

      </div>}
      {/* ===== STATS MODAL ===== */}
      {showStats && (
        <Suspense fallback={null}>
          <StatsModal lang={lang} reactions={reactions} initialHits={showStats==='hits'}
            onClose={() => setShowStats(false)}
            t={t}
            catalog={catalog}
            isCatrina={isCatrina}
            mainTextClass={mainTextClass}
            getServerTime={getServerTime}
          />
        </Suspense>
      )}

      {/* ===== PLAYING BANNER ===== */}
      {!Venue && showPlayingBanner && playingBannerData && (
        <PlayingBanner
          isCatrina={isCatrina}
          mainTextClass={mainTextClass}
          data={playingBannerData}
          onClose={closePlayingBanner}
          t={t}
        />
      )}

      {/* ===== REGISTER / LOGIN MODAL ===== */}
      {(showRegister || showLogin) && (
        <AuthModal
          isCatrina={isCatrina}
          authMode={authMode}
          setAuthMode={setAuthMode}
          setAuthErrorMsg={setAuthErrorMsg}
          onClose={() => { setShowRegister(false); setShowLogin(false); }}
          regDjName={regDjName}
          setRegDjName={setRegDjName}
          regEmail={regEmail}
          setRegEmail={setRegEmail}
          regPassword={regPassword}
          setRegPassword={setRegPassword}
          authErrorMsg={authErrorMsg}
          handleRegister={handleRegister}
          handleLogin={handleLogin}
          handleForgotPassword={handleForgotPassword}
          t={t}
        />
      )}

      {/* ===== OUT OF TOKENS CTA ===== */}
      {showOutTokenCTA && !isRegistered && (
        <OutOfTokensModal
          isCatrina={isCatrina}
          onClose={() => setShowOutTokenCTA(false)}
          onRegisterCta={() => { setShowOutTokenCTA(false); setAuthMode('register'); setShowRegister(true); }}
          t={t}
        />
      )}

      {/* ===== DESIGN SURVEY ===== */}
      {!Venue && showDesignSurvey && (
        <DesignSurveyModal
          isCatrina={isCatrina}
          surveySubmitted={surveySubmitted}
          submitDesignSurvey={submitDesignSurvey}
          dismissSurvey={dismissSurvey}
          t={t}
        />
      )}

      {summary&&<MyNight key={userId} lang={lang} userId={userId} name={djDisplayName} close={()=>showSummary(false)}/>}
      {trivia&&<TriviaGift userId={userId} t={t} lastTriviaAt={userData?.lastTriviaAt || null} isRegistered={isRegistered} getServerTime={getServerTime}
        direct={cooldown=>{showTrivia(false);if(cooldown)toast(lang==='en'?'Trivia reopens 30 min after your last answer.':'La trivia vuelve 30 min después de tu última respuesta.')}}/>}
      {/* ===== PROFILE ===== */}
      {showProfile && (
        <Suspense fallback={null}>
          <Profile onSummary={()=>showSummary(true)} lang={lang}
            userData={userData}
            userId={userId}
            t={t}
            activeQueue={activeQueue}
            onClose={() => setShowProfile(false)}
            onLogout={async () => {
              if (SOCIAL_MAP_ENABLED && isRegistered) {
                try {
                  const { socialRequest } = await import('./socialApi');
                  await socialRequest('hide');
                } catch {
                  // A closed connection cannot be renewed; its server lease expires.
                }
              }
              await handleLogout();
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
