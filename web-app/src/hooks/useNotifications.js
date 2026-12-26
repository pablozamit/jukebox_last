import { useEffect, useRef, useState } from 'react';
import { PATCHES } from '../djLevels.mjs';
import { SOCIAL_CATALOG } from '../../../shared/socialCatalog.mjs';
import {recentActivity} from '../recentActivity.mjs'
import { doc, collectionGroup, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { resolveSongId } from '../appLogic';

export function useNotifications({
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
}) {
  const [activityEvents, setActivityEvents] = useState([]);
  const [activityFeedUnavailable, setActivityFeedUnavailable] = useState(false);
  const [showPlayingBanner, setShowPlayingBanner] = useState(false);
  const [playingBannerData, setPlayingBannerData] = useState(null);
  const lastPlayedSongRef = useRef(null);
  useEffect(()=>{
    if(!userId)return
    let previous=null
    return onSnapshot(doc(db,'leaderboard','noche'),snapshot=>{
      const scores=snapshot.data()?.points||{}
      const mine=scores[userId]||0
      const rank=mine>0?1+Object.values(scores).filter(score=>score>mine).length:null
      if(rank&&previous&&rank<previous)toast((lang==='en'?'You climbed to DJ #':'Has subido al puesto DJ #')+rank,'success',4200)
      previous=rank
    },()=>{})
  },[userId,lang,toast])
  const playingBannerHideTimerRef = useRef(null);
  const lastVotesOrProposalsRef = useRef(null);
  const lastVoteCountsRef = useRef({});
  const ownVoteRef = useRef(null);
  const lastManualRemoveRef = useRef(null);
  const prevAchievementsRef = useRef(null);
  const nextSongNotifiedRef = useRef(null);
  const lastEventTsRef = useRef(0);
  const lastCallToastRef = useRef(false);
  const seenEventsRef = useRef(new Set());
  const voteNotifiedRef = useRef({});
  const userProposalsRef = useRef([]);
  const activeQueueRef = useRef({});

  const closePlayingBanner = () => {
    if (playingBannerHideTimerRef.current) {
      window.clearTimeout(playingBannerHideTimerRef.current);
      playingBannerHideTimerRef.current = null;
    }
    setShowPlayingBanner(false);
  };

  useEffect(() => {
    if (!nowPlaying || !userId) return undefined;
    const title = nowPlaying.title;
    const songId = resolveSongId(nowPlaying, catalog);
    const eventKey = songId || title;
    if (!title || eventKey === lastPlayedSongRef.current) return undefined;
    lastPlayedSongRef.current = eventKey;
    // Canción distinta: oculto el banner anterior y cancelo su timer de ocultado
    if (playingBannerHideTimerRef.current) {
      window.clearTimeout(playingBannerHideTimerRef.current);
      playingBannerHideTimerRef.current = null;
    }
    setShowPlayingBanner(false);
    let __myTracks = { proposals: [], votes: [] };
    try {
      const __raw = JSON.parse(localStorage.getItem('jb-my-tracks') || '{}');
      if (__raw.date === new Date().toDateString()) __myTracks = __raw;
    } catch { /* sin localStorage */ }
    const isProposed = (userData?.proposals || []).includes(songId) || (userData?.proposals || []).includes(title) || __myTracks.proposals.includes(songId) || __myTracks.proposals.includes(title);
    const isVoted = (userData?.votes || []).includes(songId) || (userData?.votes || []).includes(title) || __myTracks.votes.includes(songId) || __myTracks.votes.includes(title);
    if (!isProposed && !isVoted) return undefined;
    const showTimer = window.setTimeout(() => {
      setPlayingBannerData({ title, songId, isProposed, isVoted });
      setShowPlayingBanner(true);
      // El timer de ocultado vive en una ref: las actualizaciones de progreso
      // del bridge (misma canción) no lo cancelan. Se programa UNA vez por canción.
      playingBannerHideTimerRef.current = window.setTimeout(() => {
        playingBannerHideTimerRef.current = null;
        setShowPlayingBanner(false);
      }, 8000);
    }, 0);
    return () => window.clearTimeout(showTimer);
  }, [nowPlaying, userId, userData, catalog]);

  // Limpieza al desmontar: evita setState después de unmount
  useEffect(() => () => {
    if (playingBannerHideTimerRef.current) {
      window.clearTimeout(playingBannerHideTimerRef.current);
      playingBannerHideTimerRef.current = null;
    }
  }, []);

  // === Notificaciones en tiempo real ===
  useEffect(() => {
    lastVotesOrProposalsRef.current = null;
    lastVoteCountsRef.current = {};
    prevAchievementsRef.current = null;
    nextSongNotifiedRef.current = null;
    ownVoteRef.current = null;
    lastManualRemoveRef.current = null;
    lastEventTsRef.current = 0;
    seenEventsRef.current = new Set();
    voteNotifiedRef.current = {};
    userProposalsRef.current = [];
    activeQueueRef.current = {};
  }, [userId]);

  useEffect(() => {
    userProposalsRef.current = userProposals;
  }, [userProposals]);

  useEffect(() => {
    activeQueueRef.current = activeQueue;
  }, [activeQueue]);

  const session=nowPlaying?.sessionStart
  // Listener principal: el evento de voto (que viaja con el nombre del DJ) dispara la notificación
  useEffect(() => {
    if (!userId) return;
    setActivityEvents([])
    if(!session)return
    lastEventTsRef.current = getServerTime();
    const statsQuery = query(
      collectionGroup(db, 'voteEvents'),
      where('kind', '==', 'vote_event'),

    );
    const unsubscribe = onSnapshot(statsQuery, (snapshot) => {
      setActivityFeedUnavailable(false);
      const activity=recentActivity(snapshot.docs,session)
      setActivityEvents(activity.map(({event:ev})=>{
        return {type:ev.type==='proposal'?'proposal':'vote',name:ev.voterName==='ANONYMOUS'?t.anonymous:(ev.voterName||t.anonymous),title:ev.title||ev.songId||'',ts:ev.ts}
      }))
      activity.forEach(({event:ev,key:eventKey})=>{
        if (!seenEventsRef.current.has(eventKey)) {
          seenEventsRef.current.add(eventKey);
          // Prevenir crecimiento indefinido: podar a las 50 entradas más recientes
          if (seenEventsRef.current.size > 100) {
            seenEventsRef.current = new Set(Array.from(seenEventsRef.current).slice(-50));
          }
        }else return
        if (ev.userId===userId||!(ev.ts > lastEventTsRef.current)) return;
        if (!userProposalsRef.current.includes(ev.songId)) return;
        const song = activeQueueRef.current[ev.songId];
        const ownVote = ownVoteRef.current;
        const isOwnVote = ownVote && ownVote.songId === ev.songId && (getServerTime() - ownVote.at < 3000);
        if (!song || song.votes < 2 || isOwnVote) return;
        if (voteNotifiedRef.current[ev.songId] === song.votes) return;
        voteNotifiedRef.current[ev.songId] = song.votes;
        const name = ev.voterName === 'ANONYMOUS' ? t.anonymous : (ev.voterName || t.anonymous);
        toast(t.notifVotedOnYourSong.replace('{name}', name).replace('{title}', song.title).replace('{votes}', song.votes), 'info', 4500);
      });
    }, (error) => {
      setActivityFeedUnavailable(true);
      setActivityEvents([]);
      console.info('Activity feed unavailable; queue notifications remain active.', error.code);
    });
    return unsubscribe;
  }, [userId, session, t, toast, getServerTime]);

  // Fallback: si el evento no llegó, la detección por delta en la cola avisa igualmente
  useEffect(() => {
    if (!userId) return;
    const now = getServerTime();
    Object.entries(activeQueue).forEach(([songId, song]) => {
      if (!userProposals.includes(songId)) return;
      const prev = lastVoteCountsRef.current[songId];
      if (prev === undefined) {
        lastVoteCountsRef.current[songId] = song.votes;
        return;
      }
      const ownVote = ownVoteRef.current;
      const isOwnVote = ownVote && ownVote.songId === songId && (now - ownVote.at < 3000);
      if (song.votes > prev && song.votes >= 2 && !isOwnVote) {
        if (voteNotifiedRef.current[songId] !== song.votes) {
          voteNotifiedRef.current[songId] = song.votes;
          toast(t.notifVotedOnYourSong.replace('{name}', t.someone).replace('{title}', song.title).replace('{votes}', song.votes), 'info', 4500);
        }
      }
      lastVoteCountsRef.current[songId] = song.votes;
    });
  }, [activeQueue, userProposals, userId, t, toast, getServerTime]);

  useEffect(() => {
    if (!userId || !userData) return;
    const curProposals = userData.proposals || [];
    const curVotes = userData.votes || [];
    const prevState = lastVotesOrProposalsRef.current;
    const earned=userData.totalPointsEarned||0
    const nextState={proposals:curProposals,votes:curVotes,earned}
    if (!prevState) {
      lastVotesOrProposalsRef.current = nextState;
      return;
    }
    const now = getServerTime();
    const patch=PATCHES.findLast(p=>earned>=p.min&&prevState.earned<p.min)
    if(patch)toast((lang==='en'?'New DJ patch · ':'Nuevo parche DJ · ')+t[patch.name],'success',4600)
    const lost = [
      ...prevState.proposals.filter(id => !curProposals.includes(id)),
      ...prevState.votes.filter(id => !curVotes.includes(id)),
    ];
    new Set(lost).forEach((songId) => {
      const manual = lastManualRemoveRef.current;
      if (manual && manual.songId === songId && (now - manual.at < 3000)) return;
      const title = activeQueue[songId]?.title || catalog.find(s => s.id === songId)?.title || songId;
      const wasPlayed=userData.lastRequestPlayed?.id===songId&&now-userData.lastRequestPlayed.at<60000
      if(prevState.proposals.includes(songId)&&!curProposals.includes(songId)&&wasPlayed){
        toast((lang==='en'?'Your song is playing · ':'Suena tu canción · ')+title+' · +10 '+(lang==='en'?'DJ points':'puntos DJ'),'success',5500)
        return
      }
      const message = prevState.proposals.includes(songId)&&!curProposals.includes(songId) ? t.notifProposalBack : t.notifTokenBack;
      toast(message.replace('{title}', title), 'success', 4500);
    });
    lastVotesOrProposalsRef.current = nextState;
  }, [userData, userId, activeQueue, catalog, t, toast, getServerTime]);

  useEffect(() => {
    const cur = userData?.achievements;
    if (!cur) {if(userData)prevAchievementsRef.current=[];return;}
    const achievementTitles = {
      first_vote: t.achievementFirstVote,
      protagonist: t.achievementProtagonist,
      hitmaker: t.achievementHitmaker,
      influencer: t.achievementInfluencer,
      streak: t.achievementStreak,
      loyal: t.achievementLoyal,
      early_bird: t.achievementEarlyBird,
      night_owl: t.achievementNightOwl,
    };
    const prev = prevAchievementsRef.current;
    if (prev !== null) {
      cur.filter(id => !prev.includes(id)).forEach((id) => {
        const gear=SOCIAL_CATALOG.filter(s=>s.achievement===id).map(s=>s.label[lang]).join(', ')
        const title = [achievementTitles[id],gear].filter(Boolean).join(' · ');
        if (title) toast(`🏆 ${t.achievementUnlocked}: ${title}`, 'success', 4500);
      });
    }
    prevAchievementsRef.current = cur;
  }, [userData, t, toast]);

  useEffect(() => {
    if (!userId || queueSongs.length === 0) return;
    const top = queueSongs[0];
    if (!userProposals.includes(top.id) || nowPlaying?.title === top.title) {
      nextSongNotifiedRef.current = null;
      return;
    }
    if (nextSongNotifiedRef.current !== top.id) {
      nextSongNotifiedRef.current = top.id;
      toast(t.notifYourSongNext.replace('{title}', top.title), 'info', 6000, 'next-song');
    }
  }, [queueSongs, userProposals, userId, nowPlaying, t, toast]);

  // Última llamada: aviso 30 min antes del cierre (1:30)
  const closing = new Date(currentTime);
  closing.setHours(1, 30, 0, 0);
  if (currentTime > closing.getTime()) closing.setDate(closing.getDate() + 1);
  const minutesToClose = Math.round((closing.getTime() - currentTime) / 60000);
  const isLastCall = isBridgeActive && isStaffHours && minutesToClose > 0 && minutesToClose <= 30;

  useEffect(() => {
    if (isLastCall && !lastCallToastRef.current) {
      lastCallToastRef.current = true;
      toast(t.lastCallDesc, 'info', 8000);
    }
    if (!isLastCall) lastCallToastRef.current = false;
  }, [isLastCall, t, toast]);

  return {
    activityEvents,
    activityFeedUnavailable,
    isLastCall,
    showPlayingBanner,
    playingBannerData,
    closePlayingBanner,
    ownVoteRef,
    lastVoteCountsRef,
    lastManualRemoveRef,
  };
}

