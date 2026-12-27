import { useState, useEffect } from 'react';
import { choices } from '../../shared/reactions.mjs'
import { displayTrack } from '../estudio/tracks.mjs'
import './hits.css'
import { ChevronLeft, BarChart3, X, Disc3, Flame } from 'lucide-react';
import { collection, doc, getDoc } from 'firebase/firestore';
import { useSocialDialogFocus } from './hooks/useSocialDialogFocus';
import { db } from './firebase';

function Hits({reactions,lang,back,close,t}){
  const tr=(es,en)=>lang==='en'?en:es
  const {rows,error,cached,loading}=reactions
  return <>
    <header className="hit-head">
      <button onClick={back}><ChevronLeft size={17}/>{tr('Estadísticas','Stats')}</button>
      {!error&&!loading&&!cached&&<span className="hit-live">{tr('En directo','Live')}</span>}
      <button className="px-2" aria-label={t.statsClose} onClick={close}><X size={23}/></button>
    </header>
    <main className="hit-list">
      <h2>{tr('Temazos de la noche','Tonight’s top hits')}</h2>
      <p>{tr('Una reacción por DJ y canción. Puedes cambiar de emoji sin gastar votos.',
        'One reaction per DJ per track. Change your emoji without spending votes.')}</p>
      {cached&&<p role="status">{tr('Reconectando…','Reconnecting…')}</p>}
      {rows.length?<ol>{rows.slice(0,10).map(row=>{
        const {song,artist}=displayTrack(row)
        return <li key={row.id}>
          <span className="hit-num">{row.rank}</span>
          <div className="hit-info"><strong title={song}>{song}</strong><small>{artist}</small>
            <div className="hit-icons">{choices.map(([kind,emoji,es,en])=>row.counts[kind]>0?
              <span key={kind} aria-label={tr(es,en)+' '+row.counts[kind]}>{emoji} {row.counts[kind]}</span>:null)}</div>
          </div>
          <b className="hit-total" aria-label={row.total+tr(' reacciones',' reactions')}>{row.total}</b>
        </li>
      })}</ol>:<div className="hit-empty"><Disc3 size={48}/>
        {loading?tr('Cargando…','Loading…'):error?tr('Clasificación no disponible','Leaderboard unavailable'):
          !cached&&tr('Abre la jukebox y reacciona al tema que suena para estrenar la lista.','Open the jukebox and react to the current track to start the chart.')}
      </div>}
    </main>
  </>
}

export default function StatsModal({ lang,initialHits,reactions,onClose, t, catalog, isCatrina, mainTextClass, getServerTime }) {
  const [hits,setHits]=useState(initialHits)
  const dialogRef = useSocialDialogFocus(onClose);
  const [range, setRange] = useState('hoy');
  const [data, setData] = useState({ plays: {}, votes: {}, time: {}, playsTotal: {}, votesTotal: {} });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if(hits)return
    let active = true;
    const fetchStats = async () => {
      setLoading(true);
      try {
        const statsRef = collection(db, 'statistics');
        let baseDocs = [];
        if (range === 'cost') {
          baseDocs = ['plays_total', 'votes_total'];
        } else {
          baseDocs = [`plays_${range}`, `votes_${range}`];
          if (range === 'hoy' || range === 'semana') baseDocs.push(`time_${range}`);
        }
        const results = await Promise.all(baseDocs.map(id => getDoc(doc(statsRef, id))));
        const newData = { plays: {}, votes: {}, time: {}, playsTotal: {}, votesTotal: {} };

        // El contador de hoy se reinicia al iniciar la jornada; los acumulados
        // semanal y mensual se conservan mientras el local está cerrado.
        let lastActive = 0;
        try {
          const npSnap = await getDoc(doc(db, 'state', 'nowPlaying'));
          lastActive = npSnap.data()?.lastActive || 0;
        } catch { /* sin conexión o sin doc */ }
        const boundary = new Date(getServerTime());
        boundary.setHours(2, 0, 0, 0);
        if (getServerTime() < boundary.getTime()) boundary.setDate(boundary.getDate() - 1);
        results.forEach((docSnap, index) => {
          if (docSnap.exists()) {
            const id = baseDocs[index];
            const data = docSnap.data();
            const stale = range === 'hoy' && lastActive < boundary.getTime();
            if (stale) return;
            if (id === `plays_${range}`) newData.plays = data;
            else if (id === `votes_${range}`) newData.votes = data;
            else if (id === `time_${range}`) newData.time = data;
            else if (id === 'plays_total') newData.playsTotal = data;
            else if (id === 'votes_total') newData.votesTotal = data;
          }
        });
        if (range === 'total' || range === 'cost') {
          newData.playsTotal = newData.playsTotal || newData.plays;
          newData.votesTotal = newData.votesTotal || newData.votes;
        }
        if (active) setData(newData);
      } catch (error) {
        console.error("Error fetching stats:", error);
      }
      if (active) setLoading(false);
    };
    fetchStats();
    return () => { active = false; };
  }, [hits, range, getServerTime]);

  const renderTopList = (statsMap, title) => {
    const sorted = Object.entries(statsMap)
      .map(([id, count]) => {
        const song = catalog.find(s => s.id === id);
        return { id, count, title: song ? song.title : id };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    if (sorted.length === 0) return null;
    const maxCount = sorted[0].count;

    return (
      <div className="space-y-4">
        <h3 className="text-brand-gold font-bold uppercase tracking-wider text-sm flex items-center gap-2">
          {title === 'plays' ? <Disc3 size={16} /> : <Flame size={16} />}
          {title === 'plays' ? t.statsPlays : t.statsVotes}
        </h3>
        <div className="space-y-3">
          {sorted.map((item) => (
            <div key={item.id} className="space-y-1">
              <div className={`flex justify-between text-xs ${isCatrina ? 'text-brand-gold/70' : 'text-zinc-300'}`}>
                <span className="truncate pr-4">{item.title}</span>
                <span className="font-bold">{item.count}</span>
              </div>
              <div className={`h-2 w-full rounded-full overflow-hidden ${isCatrina ? 'bg-white/[0.04]' : 'bg-zinc-800'}`}>
                <div className="h-full bg-brand-neon-purple rounded-full" style={{ width: `${(item.count / maxCount) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTimeChart = () => {
    if (range !== 'hoy' && range !== 'semana') return null;
    const timeData = data.time;
    const isHoy = range === 'hoy';
    const keys = isHoy
      ? ['18', '19', '20', '21', '22', '23', '0', '1']
      : Array.from({ length: 7 }, (_, i) => ((i + 1) % 7).toString());
    const maxCount = Math.max(...keys.map(key => timeData[key] || 0));
    if (!maxCount) return null;

    return (
      <div className="space-y-4">
        <h3 className="text-brand-gold font-bold uppercase tracking-wider text-sm">
          {isHoy ? t.statsTime : t.statsDays}
        </h3>
        <div className="flex items-end gap-1 h-32 pt-4">
          {keys.map(key => {
            const count = timeData[key] || 0;
            const height = (count / maxCount) * 100;
            return (
              <div key={key} className="flex-1 flex flex-col items-center gap-2 h-full">
                <div className="flex-1 w-full flex items-end">
                  <div
                    className={`w-full border-t rounded-t-sm transition-all duration-500 ${isCatrina ? 'bg-brand-gold/20 border-brand-gold' : 'bg-brand-neon-green/40 border-brand-neon-green'}`}
                    style={{ height: `${height}%` }}
                    title={`${count} ${t.votes}`}
                  />
                </div>
                <span className={`text-[10px] ${isCatrina ? 'text-brand-gold/80' : 'text-zinc-300'}`}>
                  {isHoy ? `${key}h` : t.daysShort[parseInt(key)]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderAvgCostList = () => {
    if (!data.playsTotal || !data.votesTotal || Object.keys(data.playsTotal).length === 0) return null;
    const avgCosts = [];
    for (const [songId, plays] of Object.entries(data.playsTotal)) {
      if (plays >= 2) {
        const votes = data.votesTotal[songId] || 0;
        const avg = votes / plays;
        const song = catalog.find(s => s.id === songId);
        avgCosts.push({ id: songId, title: song ? song.title : songId, avg });
      }
    }
    if (avgCosts.length === 0) return null;
    avgCosts.sort((a, b) => b.avg - a.avg);
    const topAvgs = avgCosts.slice(0, 5);

    return (
      <div className="space-y-4">
        <h3 className="text-brand-gold font-bold uppercase tracking-wider text-sm flex items-center gap-2">
          <BarChart3 size={16} />
          {t.avgVoteCostTitle}
        </h3>
        <div className="space-y-3">
          {topAvgs.map((item) => (
            <div key={item.id} className={`flex justify-between items-center p-3 border rounded-xl ${isCatrina ? 'bg-brand-gold/5 border-brand-gold/10' : 'bg-zinc-900 border-zinc-800'}`}>
              <span className={`truncate pr-4 text-sm font-medium ${mainTextClass}`}>{item.title}</span>
              <span className={`font-bold text-sm shrink-0 ${item.avg >= 2 ? 'text-brand-gold' : (isCatrina ? 'text-brand-gold/30' : 'text-zinc-400')}`}>
                {item.avg.toFixed(1)}v
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="stats-shade" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={t.statsTitle} className={`venue-stats fixed inset-0 z-[110] flex flex-col ${isCatrina ? 'bg-[#0f0d0a]' : 'bg-zinc-950'}`}>
      {hits?<Hits reactions={reactions} lang={lang} back={()=>setHits(false)} close={onClose} t={t}/>:<>
      <header className={`p-4 border-b flex items-center justify-between ${isCatrina ? 'border-brand-gold/10' : 'border-brand-gold/20'}`}>
        <h2 className="text-xl font-bold text-brand-gold flex items-center gap-2">
          <BarChart3 />
          {reactions?(lang==='en'?'Stats':'Estadísticas'):t.statsTitle}
        </h2>
        {reactions&&<button className="hits-link" onClick={()=>setHits(true)}><Flame size={15}/>{lang==='en'?'Top hits':'Temazos'}</button>}
        <button aria-label={t.statsClose} onClick={onClose} className={`p-2 transition-colors ${isCatrina ? 'text-brand-gold/40 hover:text-brand-gold' : 'text-zinc-400 hover:text-white'}`}>
          <X size={24} />
        </button>
      </header>

      <nav className={`flex p-2 gap-1 border-b overflow-x-auto custom-scrollbar ${isCatrina ? 'bg-[#141210] border-brand-gold/10' : 'bg-zinc-900 border-zinc-800'}`}>
        {[
          { id: 'hoy', label: t.statsToday },
          { id: 'semana', label: t.statsWeek },
          { id: 'mes', label: t.statsMonth },
          { id: 'total', label: t.statsTotal },
          { id: 'cost', label: t.statsCostShort, title: t.statsCost }
        ].map(tab => (
          <button
            key={tab.id}
            aria-pressed={range === tab.id} title={tab.title}
            onClick={() => setRange(tab.id)}
            className={`flex-1 py-2 text-sm font-bold transition-all rounded-lg ${isCatrina ? 'jukebox-stat-tab' : ''} ${
              range === tab.id
                ? (isCatrina ? 'jukebox-stat-tab-active' : 'bg-brand-gold text-zinc-950')
                : (isCatrina ? 'jukebox-stat-tab-inactive' : 'text-zinc-500 hover:text-zinc-300')
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main className="flex-1 overflow-y-auto p-6 space-y-10">
        {loading ? (
          <div className="flex items-center justify-center h-40 text-brand-gold animate-pulse">
            {t.loading}
          </div>
        ) : (
          <>
            {range === 'cost' ? (
              renderAvgCostList() || (
                <div className={`text-center py-20 ${isCatrina ? 'text-brand-gold/15' : 'text-zinc-600'}`}>
                  <BarChart3 size={48} className="mx-auto mb-4 opacity-20" />
                  <p>{t.noStats}</p>
                </div>
              )
            ) : (
              <>
                {Object.keys(data.plays).length === 0 && Object.keys(data.votes).length === 0 ? (
                  <div className={`text-center py-20 ${isCatrina ? 'text-brand-gold/15' : 'text-zinc-600'}`}>
                    <BarChart3 size={48} className="mx-auto mb-4 opacity-20" />
                    <p>{t.noStats}</p>
                  </div>
                ) : (
                  <>
                    {renderTimeChart()}
                    {renderTopList(data.votes, 'votes')}
                    {renderTopList(data.plays, 'plays')}
                  </>
                )}
              </>
            )}
          </>
        )}
      </main>
      </>}
    </div>
    </div>
  );
}
