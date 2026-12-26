import {soloLeader} from '../djStage.mjs'
import {applyPolicy} from '../catalogPolicy.mjs'
import { useEffect, useState, useMemo } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { firebaseErrorMessage } from '../firebaseErrorMessage';

export function useJukeboxData({ toast, t }) {
  const [policy,setPolicy]=useState(null)
  const [delays,setDelays]=useState({})
  const [retry,setRetry]=useState(0)
  const [catalogError,setCatalogError]=useState(false)
  const [online,setOnline]=useState(navigator.onLine)
  const [rows, setCatalog] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('jukebox-catalog-v2') || '[]');
      return Array.isArray(cached) ? cached : [];
    } catch { return []; }
  });
  const catalog=useMemo(()=>applyPolicy(rows,policy),[rows,policy])
  const [loading, setLoading] = useState(catalog.length === 0);
  const [activeQueue, setActiveQueue] = useState({});
  const [nowPlaying, setNowPlaying] = useState(null);
  const [cooldowns, setCooldowns] = useState({});
  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [playedHistory, setPlayedHistory] = useState([]);
  const [leaderId,setLeaderId] = useState(null);
  const [nightlyTop, setNightlyTop] = useState(null);
  const [lastNightTop, setLastNightTop] = useState(null);
  const [weeklyTop, setWeeklyTop] = useState(null);

  useEffect(() => {
    const stateRef = doc(db, 'state', 'nowPlaying');
    const unsubscribe = onSnapshot(stateRef, (docSnap) => {
      setNowPlaying(docSnap.exists() ? docSnap.data() : null);
    }, (error) => {
      console.error('Firebase nowPlaying listener error:', error);
      toast(`Reproducción: ${firebaseErrorMessage(error)}`, 'error');
    });
    return () => unsubscribe();
  }, [toast]);

  useEffect(() => {
    const cooldownsRef = doc(db, 'state', 'cooldowns');
    const unsubscribe = onSnapshot(cooldownsRef, (docSnap) => {
      if (docSnap.exists()) setCooldowns(docSnap.data());
    }, (error) => {
      console.error('Firebase cooldown listener error:', error);
      toast(`Cola: ${firebaseErrorMessage(error)}`, 'error');
    });
    return () => unsubscribe();
  }, [toast]);

  useEffect(()=>{
    const refresh=()=>{setOnline(navigator.onLine);if(navigator.onLine)setRetry(n=>n+1)}
    window.addEventListener('online',refresh)
    window.addEventListener('offline',refresh)
    return ()=>{window.removeEventListener('online',refresh);window.removeEventListener('offline',refresh)}
  },[])
  useEffect(()=>{
    const stop=onSnapshot(doc(db,'state','playbackDelays'),s=>setDelays(s.data()?.until||{}),()=>setDelays({}))
    let snapshot,policyReady=false
    const finish=()=>{
      if(!snapshot||!policyReady)return
      const tracks=snapshot.data()?.songs
      if(!Array.isArray(tracks))return fail()
      setCatalog(tracks)
      setCatalogError(false)
      setLoading(false)
      clearTimeout(slow)
      try{localStorage.setItem('jukebox-catalog-v2',JSON.stringify(tracks))}catch{/* storage optional */}
    }
    const fail=()=>{setCatalogError(true);setLoading(false)}
    const slow=setTimeout(fail,8000)
    const stopPolicy=onSnapshot(doc(db,'catalog','policy'),s=>{
      setPolicy(s.data()||null);policyReady=true;finish()
    },fail)
    const stopCatalog=onSnapshot(doc(db,'catalog','full_list'),s=>{snapshot=s;finish()},fail)
    return ()=>{clearTimeout(slow);stopCatalog();stopPolicy();stop()}
  },[retry])

  useEffect(() => {
    const songsRef = collection(db, 'songs');
    const unsubscribe = onSnapshot(songsRef, (snapshot) => {
      const queueMap = {};
      snapshot.docs.forEach(doc => { queueMap[doc.id] = doc.data(); });
      setActiveQueue(queueMap);
    }, (error) => {
      console.error('Firebase songs listener error:', error);
      toast(`Cola: ${firebaseErrorMessage(error)}`, 'error');
    });
    return () => unsubscribe();
  }, [toast]);

  // Usuarios activos: lo calcula y escribe el bridge en state/active_users.
  // Así la app no necesita leer toda la colección 'users' (las reglas de seguridad solo permiten leer tu propio doc).
  useEffect(() => {
    const activeRef = doc(db, 'state', 'active_users');
    const unsubscribe = onSnapshot(activeRef, (docSnap) => {
      setActiveUsersCount(docSnap.exists() ? (docSnap.data().count || 0) : 0);
    }, (error) => {
      console.error('Firebase active users listener error:', error);
    });
    return () => unsubscribe();
  }, []);

  // Últimas canciones sonadas (las escribe el bridge en state/played_history)
  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'state', 'played_history'), (docSnap) => {
      setPlayedHistory(docSnap.exists() ? (docSnap.data().songs || []) : []);
    });
    return unsubscribe;
  }, []);

  // Current night, saved last night, and weekly leaderboards from the bridge.
  useEffect(() => {
    const readTop = (snap, setter) => {
      if(setter===setNightlyTop)setLeaderId(soloLeader(snap?.data()?.points));
      if (!snap?.exists()) { setter(null); return; }
      const { points = {}, names = {} } = snap.data();
      const best = Object.entries(points).reduce((top, [uid, value]) => {
        const score = Number(value) || 0;
        return score > (top?.points || 0) ? { name: names[uid] || t.anonymous, points: score } : top;
      }, null);
      setter(best?.points > 0 ? best : null);
    };
    const refs = [
      [doc(db, 'leaderboard', 'noche'), setNightlyTop],
      [doc(db, 'leaderboard', 'ultima_noche'), setLastNightTop],
      [doc(db, 'leaderboard', 'semana'), setWeeklyTop],
    ];
    const unsubscribers = refs.map(([ref, setter]) => onSnapshot(ref, snap => readTop(snap, setter), () => readTop(null, setter)));
    return () => unsubscribers.forEach(unsubscribe => unsubscribe());
  }, [t]);

  return { catalog, loading, online, delays, catalogError, retryCatalog:()=>{setCatalogError(false);setLoading(!catalog.length);setRetry(n=>n+1)}, activeQueue, nowPlaying, cooldowns, activeUsersCount, playedHistory, leaderId, nightlyTop, lastNightTop, weeklyTop };
}

