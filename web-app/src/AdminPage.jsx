import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, runTransaction, setDoc, deleteDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { Flame, Play, SkipForward, EyeOff, Eye, ArrowLeft, Trash2, Search, X, ArrowUp, Disc3, Music2, LogOut } from 'lucide-react';
import { db, auth } from './firebase';
import { translations } from './translations';
import { useToast } from './Toast';
import { suggestionRow } from './suggestions.mjs';
import {applyPolicy} from './catalogPolicy.mjs'
import TvFrequency from './TvFrequency.jsx';

export default function AdminPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [catalog, setCatalog] = useState([]);
  const [policy,setPolicy]=useState(null)
  const [busy,setBusy]=useState('')
  const [activeQueue, setActiveQueue] = useState({});
  const [nowPlaying, setNowPlaying] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'es');
  const [showScroll, setShowScroll] = useState(false);
  const toast = useToast();

  const t = translations[lang];

  useEffect(() => {
    localStorage.setItem('lang', lang);
  }, [lang]);

  useEffect(() => {
    const handleScroll = () => {
      setShowScroll(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auth state listener — verifica autenticación y permisos de admin
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && !firebaseUser.isAnonymous) {
        setUser(firebaseUser);
        try {
          const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
          setIsAdmin(adminDoc.exists());
        } catch (e) {
          console.error('Error verificando admin:', e);
          setIsAdmin(false);
        }
      } else {
        setUser(null);
        setIsAdmin(false);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const stateRef = doc(db, 'state', 'nowPlaying');
    const unsubState = onSnapshot(stateRef, (docSnap) => {
      if (docSnap.exists()) setNowPlaying(docSnap.data());
    });

    const unsubPolicy=onSnapshot(doc(db,'catalog','policy'),s=>setPolicy(s.data()||null))
    const catalogRef = doc(db, 'catalog', 'full_list');
    const unsubCatalog = onSnapshot(catalogRef, (docSnap) => {
      if (docSnap.exists()) setCatalog(docSnap.data().songs || []);
    });

    const songsRef = collection(db, 'songs');
    const unsubSongs = onSnapshot(songsRef, (snapshot) => {
      const queueMap = {};
      snapshot.docs.forEach(doc => {
        queueMap[doc.id] = doc.data();
      });
      setActiveQueue(queueMap);
    });

    const suggestionsRef = collection(db, 'suggestions');
    const qSuggestions = query(suggestionsRef, orderBy('timestamp', 'desc'));
    const unsubSuggestions = onSnapshot(qSuggestions, (snapshot) => {
      const sugList = snapshot.docs.map(doc => suggestionRow(doc.id, doc.data()));
      setSuggestions(sugList);
    });

    return () => {
      unsubState();
      unsubCatalog(); unsubPolicy();
      unsubSongs();
      unsubSuggestions();
    };
  }, [isAdmin]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setLoginError(t.wrongCredentials);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleForcePlay = async (songId) => {
    try {
      await setDoc(doc(db, 'commands', 'forcePlay'), { filename: songId });
    } catch (error) {
      toast("Error al forzar reproducción: " + error.message, 'error');
    }
  };

  const handleSkip = async () => {
    try {
      await setDoc(doc(db, 'commands', 'skipCurrent'), { skip: true });
    } catch (error) {
      toast("Error al saltar canción: " + error.message, 'error');
    }
  };

  const handleDeleteSuggestion = async (id, title) => {
    const confirmMsg = t.confirmDelete.replace('{title}', title);
    if (window.confirm(confirmMsg)) {
      try {
        await deleteDoc(doc(db, 'suggestions', id));
      } catch (error) {
        toast("Error al borrar sugerencia: " + error.message, 'error');
      }
    }
  };

  async function moderate(song,operation){
    if(busy)return
    const en=lang==='en'
    if(operation==='block'&&!window.confirm((en?'Block playback and refund queued votes?':'¿Bloquear la reproducción y devolver los votos en cola?')+'\n'+song.title))return
    if(operation==='remove'&&!window.confirm((en?'Remove from queue and refund votes?':'¿Retirar de la cola y devolver los votos?')+'\n'+song.title))return
    setBusy(song.id)
    try{
      const response=await fetch('/api/night',{method:'POST',headers:{'Content-Type':'application/json',
        Authorization:'Bearer '+await auth.currentUser.getIdToken()},body:JSON.stringify({
          action:'moderate',operation,id:song.id,stamp:Math.floor(song.firstVotedAt?.toMillis?.()??0)
        })})
      if(!response.ok)throw Error('moderation')
      const {people,refunded}=await response.json()
      const message={block:en?'Playback blocked':'Reproducción bloqueada',unblock:en?'Unblocked':'Desbloqueada',
        hide:en?'Hidden from search':'Oculta en búsquedas',show:en?'Visible again':'Visible en búsquedas',
        remove:en?'Removed from queue':'Retirada de la cola'}[operation]
      toast(message+(['block','remove'].includes(operation)?' · '+refunded+(en?' credits returned to ':' créditos devueltos a ')+people+' DJs':''),'success')
    }catch{
      toast(en?'Could not confirm. Check the queue before retrying.':'Sin confirmar. Revisa la cola antes de reintentar.','error')
    }finally{setBusy('')}
  }
  async function updateVotes(song,numVotes){
    if(numVotes<=0){if(song.votes>0)await moderate(song,'remove');return}
    const delta=numVotes-song.votes
    try{
      await runTransaction(db,async tx=>{
        const ref=doc(db,'songs',song.id)
        const snap=await tx.get(ref)
        const restrictions=(await tx.get(doc(db,'catalog','policy'))).data()
        if(restrictions?.blocked.includes(song.id))throw Error('blocked')
        const before=snap.data()?.votes||0
        if(before!==song.votes||before+delta<1)throw Error('changed')
        tx.set(ref,{title:song.title,votes:before+delta,firstVotedAt:snap.data()?.firstVotedAt||serverTimestamp()},{merge:true})
      })
    }catch{toast(lang==='en'?'Check the queue and retry.':'Revisa la cola y vuelve a intentarlo.','error')}
  }

  // B1: el bridge ya no actualiza 'currentTime' cada 5s; el progreso se calcula en
  // local desde 'startedAt' (ms) y un tic re-renderiza la barra cada 10s.
  const [progressNow, setProgressNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setProgressNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const calculateProgress = () => {
    if (!nowPlaying || !nowPlaying.totalTime) return 0;
    let elapsed;
    if (nowPlaying.startedAt) {
      elapsed = (progressNow - nowPlaying.startedAt) / 1000;
    } else if (typeof nowPlaying.currentTime === 'number') {
      elapsed = nowPlaying.currentTime; // compatibilidad con nowPlaying antiguos (bridge sin actualizar)
    } else {
      return 0;
    }
    return (Math.min(Math.max(elapsed, 0), nowPlaying.totalTime) / nowPlaying.totalTime) * 100;
  };

  if (authLoading) {
    return <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-brand-gold">{t.loading}</div>;
  }

  // Pantalla de login (usuario no autenticado)
  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 selection:bg-brand-neon-purple/30 relative">
        <div className="absolute top-6 right-6 flex gap-2">
          <button
            onClick={() => setLang('es')}
            className={`text-xl transition-opacity ${lang === 'es' ? 'opacity-100 border-b-2 border-brand-gold' : 'opacity-40'}`}
          >
            ESP
          </button>
          <button
            onClick={() => setLang('en')}
            className={`text-xl transition-opacity ${lang === 'en' ? 'opacity-100 border-b-2 border-brand-gold' : 'opacity-40'}`}
          >
            ENG
          </button>
        </div>
        <a href="/" className="absolute top-6 left-6 sm:top-8 sm:left-8 flex items-center gap-2 text-zinc-500 hover:text-white transition-colors">
          <ArrowLeft size={20} />
          <span className="text-sm font-medium hidden sm:inline">{t.backToJukebox}</span>
        </a>
        <div className="text-center mb-8">
          <h1 className="font-serif text-4xl font-black text-brand-gold tracking-widest uppercase mb-1">
            La Catrina
          </h1>
          <h2 className="font-script text-3xl text-brand-gold-dark -mt-2">
            {t.adminPanel}
          </h2>
        </div>
        <form onSubmit={handleLogin} className="bg-zinc-900 p-8 rounded-2xl border border-zinc-800 w-full max-w-sm space-y-6 shadow-[0_0_20px_rgba(176,38,255,0.1)]">
          <div>
            <input
              type="email"
              placeholder={t.adminEmail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 px-4 text-white focus:border-brand-neon-purple focus:outline-none focus:ring-1 focus:ring-brand-neon-purple transition-all"
              autoFocus
            />
          </div>
          <div>
            <input
              type="password"
              placeholder={t.adminPassword}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 px-4 text-white focus:border-brand-neon-purple focus:outline-none focus:ring-1 focus:ring-brand-neon-purple transition-all"
            />
          </div>
          {loginError && (
            <p className="text-red-400 text-sm text-center">{loginError}</p>
          )}
          <button type="submit" className="w-full bg-gradient-to-r from-brand-neon-purple to-brand-neon-green text-white font-bold py-3 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all">
            {t.login}
          </button>
        </form>
      </div>
    );
  }

  // Usuario autenticado pero sin permisos de admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 selection:bg-brand-neon-purple/30">
        <div className="text-center space-y-6 max-w-sm">
          <div>
            <h1 className="font-serif text-3xl font-black text-brand-gold tracking-widest uppercase mb-2">
              {t.accessDenied}
            </h1>
            <p className="text-zinc-400">{t.accessDeniedDesc}</p>
          </div>
          <button onClick={handleLogout} className="bg-zinc-900 border border-zinc-800 text-white font-bold py-3 px-8 rounded-xl hover:bg-zinc-800 transition-all">
            {t.logout}
          </button>
        </div>
      </div>
    );
  }

  const mergedSongs = applyPolicy(catalog,policy)
    .map(song => ({
      ...song,
      votes: activeQueue[song.id]?.votes || 0,
      firstVotedAt: activeQueue[song.id]?.firstVotedAt || null
    }));

  const nextInQueue = mergedSongs
    .filter(s => s.votes > 0)
    .sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return (a.firstVotedAt || 0) - (b.firstVotedAt || 0);
    });

  const filteredQueue = nextInQueue.filter(song =>
    song.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCatalog = mergedSongs
    .filter(song => song.title.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return a.title.localeCompare(b.title);
    });

  const filteredSuggestions = suggestions.filter(s =>
    s.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (ts) => {
    if (!ts) return '';
    const date = new Date(ts);
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} ${hh}:${min}`;
  };

  return (
    <div className="min-h-screen pb-24 bg-zinc-950 font-sans text-white">
      <header className="sticky top-0 z-50 bg-zinc-900 border-b border-zinc-800 p-2 sm:p-4 flex justify-between items-center shadow-md">
        <div className="flex items-center gap-1 sm:gap-3">
          <a href="/" className="p-2 -ml-2 text-zinc-400 hover:text-white transition-colors cursor-pointer" title={t.backToJukebox}>
            <ArrowLeft size={20} />
          </a>
          <div className="hidden sm:block">
            <h1 className="font-serif font-black text-xl text-brand-gold uppercase tracking-wider leading-none">Admin</h1>
            <span className="text-xs text-zinc-400 block mt-1">Jukebox Control Panel</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex gap-1 sm:gap-2">
            <button
              onClick={() => setLang('es')}
              className={`text-lg sm:text-xl transition-opacity ${lang === 'es' ? 'opacity-100 border-b-2 border-brand-gold' : 'opacity-40'}`}
            >
              ESP
            </button>
            <button
              onClick={() => setLang('en')}
              className={`text-lg sm:text-xl transition-opacity ${lang === 'en' ? 'opacity-100 border-b-2 border-brand-gold' : 'opacity-40'}`}
            >
              ENG
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleSkip} className="bg-red-500/10 border border-red-500/20 text-red-500 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-red-500/20 transition-colors">
              <SkipForward size={18} />
              <span className="hidden sm:inline">{t.skipSong}</span>
            </button>
            <button onClick={handleLogout} className="bg-zinc-800 border border-zinc-700 text-zinc-300 p-2 rounded-lg hover:bg-zinc-700 transition-colors" title={t.logout}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="p-4 max-w-3xl mx-auto space-y-6">
        <TvFrequency lang={lang} />
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-10 text-white placeholder-zinc-500 focus:outline-none focus:border-brand-neon-purple focus:ring-1 focus:ring-brand-neon-purple transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 hover:text-red-400 p-1"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {nowPlaying && (
          <section className="bg-zinc-900 border border-brand-neon-purple/30 rounded-2xl p-5 shadow-[0_0_20px_rgba(176,38,255,0.05)]">
            <h2 className="text-brand-neon-purple text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2">
              <Play size={14} className="animate-pulse" /> {t.nowPlaying}
            </h2>
            <p className="text-xl font-bold truncate mb-4">{nowPlaying.title || t.autoMode}</p>
            <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-brand-neon-purple to-brand-neon-green transition-all duration-1000"
                style={{ width: `${calculateProgress()}%` }}
              ></div>
            </div>
          </section>
        )}

        {filteredQueue.length > 0 && (
          <section className="bg-zinc-900 border border-brand-gold/30 rounded-2xl overflow-hidden shadow-[0_0_20px_rgba(255,204,0,0.05)]">
            <div className="bg-brand-gold/10 px-5 py-3 border-b border-brand-gold/20 flex justify-between items-center">
              <h2 className="text-brand-gold text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                <Flame size={14} /> {t.nextInQueue}
              </h2>
              <span className="text-brand-gold/60 text-xs font-bold">{filteredQueue.length}</span>
            </div>
            <div className="max-h-[35vh] overflow-y-auto custom-scrollbar divide-y divide-zinc-800/50">
              {filteredQueue.map((song) => {
                const originalIndex = nextInQueue.findIndex(s => s.id === song.id);
                return (
                  <div key={`queue-${song.id}`} className="flex justify-between items-center bg-transparent p-3 hover:bg-white/5 transition-colors">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <span className="text-zinc-500 font-bold w-4 text-center text-xs">{originalIndex + 1}</span>
                      <span className="font-medium text-white truncate text-sm">{song.title}</span>
                    </div>
                    <div className="flex items-center gap-3 pl-3 shrink-0">
                      <span className="flex items-center gap-1 font-bold text-brand-gold text-xs">
                        {song.votes}
                      </span>
                      <button
                        onClick={() => handleForcePlay(song.id)}
                        disabled={song.available === false}
                        className={`p-1.5 rounded-lg flex items-center justify-center transition-colors ${song.available === false ? 'bg-zinc-800 text-zinc-600' : 'bg-brand-neon-green/10 text-brand-neon-green hover:bg-brand-neon-green/30'}`}
                        title={t.playNext}
                      >
                        <Play size={14} className="translate-x-[1px]" />
                      </button>
                      <button
                        onClick={() => updateVotes(song, 0)}
                        className="p-1.5 rounded-lg flex items-center justify-center bg-red-500/10 text-red-500 hover:bg-red-500/30 transition-colors"
                        title={t.removeFromQueue}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Suggestions Section */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="bg-zinc-800/50 px-5 py-3 border-b border-zinc-800 flex justify-between items-center">
            <h2 className="text-zinc-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
              <Music2 size={14} /> {t.suggestionsTitle}
            </h2>
            <span className="text-zinc-500 text-xs font-bold">{filteredSuggestions.length}</span>
          </div>
          <div className="max-h-[35vh] overflow-y-auto custom-scrollbar divide-y divide-zinc-800/50">
            {filteredSuggestions.length === 0 ? (
              <div className="p-8 text-center text-zinc-600 text-sm">
                {t.noSuggestions}
              </div>
            ) : (
              filteredSuggestions.map((sug) => (
                <div key={sug.id} className="flex justify-between items-center p-4 hover:bg-white/5 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">{sug.title}</p>
                    {sug.youtubeUrl && (
                      <a
                        href={sug.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-brand-neon-purple hover:underline flex items-center gap-1 mt-1"
                      >
                        <Search size={12} /> {sug.youtubeUrl}
                      </a>
                    )}
                    <p className="text-[10px] text-zinc-500 mt-1 uppercase tracking-wider">{formatDate(sug.timestamp)}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteSuggestion(sug.id, sug.title)}
                    className="p-2 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors ml-4"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2 px-1 mb-2">
             <div className="h-px flex-1 bg-zinc-800"></div>
             <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{t.songCatalog} ({filteredCatalog.length})</span>
             <div className="h-px flex-1 bg-zinc-800"></div>
          </div>

          {filteredCatalog.length === 0 ? (
            <p className="text-center text-zinc-600 py-10">{t.noResults}</p>
          ) : (
            filteredCatalog.map(song => (
              <div key={song.id} className={`p-4 rounded-xl border flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center transition-opacity ${song.available === false ? 'bg-zinc-950 border-red-500/20 opacity-60' : 'bg-zinc-900 border-zinc-800 shadow-sm'}`}>
                
                <div className="flex-1 min-w-0 w-full">
                  <h4 className={`font-bold truncate ${song.available === false ? 'line-through text-zinc-500' : 'text-white'}`}>{song.title}</h4>
                  <div className="text-sm text-zinc-400 mt-2 flex items-center gap-3">
                    <span className="flex items-center gap-1 font-medium">
                      <Flame size={14} className={song.votes > 0 ? "text-brand-gold" : "text-zinc-600"} />
                      <span className={song.votes > 0 ? "text-brand-gold font-bold" : ""}>{song.votes} {song.votes === 1 ? t.vote : t.votes}</span>
                    </span>
                    {song.available === false && (
                      <span className="text-red-400 text-[10px] font-bold uppercase tracking-wider bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">{t.hidden}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                  <div className="flex items-center bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden mr-2">
                    <button disabled={!song.votes||!!busy} onClick={() => updateVotes(song, song.votes - 1)} className="px-3 py-2 hover:bg-zinc-800 text-brand-neon-purple transition-colors">-</button>
                    <span className="px-3 py-2 font-bold min-w-[2.5rem] text-center text-sm">{song.votes}</span>
                    <button disabled={song.blocked||!!busy} onClick={() => updateVotes(song, song.votes + 1)} className="px-3 py-2 hover:bg-zinc-800 text-brand-neon-green transition-colors">+</button>
                  </div>

                  <button
                    onClick={() => handleForcePlay(song.id)}
                    disabled={song.available === false}
                    className={`p-2.5 rounded-lg flex items-center justify-center transition-colors ${song.available === false ? 'bg-zinc-800 text-zinc-600' : 'bg-brand-neon-green/10 text-brand-neon-green hover:bg-brand-neon-green/30'}`}
                    title={t.playNext}
                  >
                    <Play size={18} className="translate-x-[1px]" />
                  </button>

                  <button disabled={!!busy||song.blocked} onClick={()=>moderate(song,song.hidden?'show':'hide')}
                    className="inline-flex items-center gap-2 p-2 text-sm border rounded-lg border-zinc-700 disabled:opacity-50">
                    {song.hidden?<EyeOff size={17}/>:<Eye size={17}/>}
                    {song.hidden?(lang==='en'?'Show':'Mostrar'):(lang==='en'?'Hide in search':'Ocultar en búsquedas')}
                  </button>
                  <button disabled={!!busy} onClick={()=>moderate(song,song.blocked?'unblock':'block')}
                    className="p-2 text-sm text-red-300 border rounded-lg border-red-400/30">
                    {busy===song.id?'…':song.blocked?(lang==='en'?'Unblock':'Desbloquear'):(lang==='en'?'Block playback':'Bloquear reproducción')}
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </main>

      {showScroll && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 z-50 w-12 h-12 bg-zinc-900 border border-brand-neon-purple text-brand-neon-purple rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(176,38,255,0.5)] transition-all hover:scale-110 active:scale-95"
        >
          <ArrowUp size={24} />
        </button>
      )}
    </div>
  );
}
