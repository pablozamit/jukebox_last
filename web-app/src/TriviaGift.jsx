import { createPortal } from 'react-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { doc, runTransaction } from 'firebase/firestore';
import { Gift, X } from 'lucide-react';
import { db } from './firebase';
import { useTheme } from './ThemeContext';
import { useToast } from './Toast';
import { triviaQuestions } from './triviaQuestions';
import { timestampMillis } from './appLogic';
import { triviaPresentation } from './triviaState';

const WINDOW_MS = 30 * 60 * 1000;       // Cada media hora hay una ronda
const QUESTION_TIME = 15;               // Segundos para responder
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const OPTION_COLORS = ['red', 'blue', 'yellow', 'green'];

/**
 * Trivia estilo Kahoot: una ronda disponible cada media hora.
 * Al abrirla se abre una pregunta sobre los grupos de la playlist.
 * Si aciertas: +1 propuesta de canción y +2 votos extra.
 * Una sola oportunidad por ronda (aunque falles).
 */
export default function TriviaGift({ userId, t, lastTriviaAt, isRegistered, getServerTime, direct }) {
  const { theme } = useTheme();
  const toast = useToast();
  const isCatrina = theme === 'catrina';

  const [now, setNow] = useState(() => getServerTime());
  const [showModal, setShowModal] = useState(false);
  const [question, setQuestion] = useState(null);
  const [selected, setSelected] = useState(null);
  const [phase, setPhase] = useState('idle'); // idle | playing | submitting | revealed
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME);
  const [won, setWon] = useState(false);
  // El cooldown es móvil: una respuesta bloquea 30 minutos, incluso al cambiar de ventana.
  const [answeredAt, setAnsweredAt] = useState(0);
  const [deadline, setDeadline] = useState(0);

  const closeTimerRef = useRef(null);
  const roundConsumedRef = useRef(false);

  const { showGift, showDialog, answered: answeredThisWindow } = triviaPresentation({
    userId, isRegistered, showModal, now, answeredAt, lastTriviaAt, windowMs: WINDOW_MS,
  });

  // Reloj interno para saber cuándo vuelve a estar disponible la ronda
  useEffect(() => {
    const timer = window.setInterval(() => setNow(getServerTime()), 5000);
    return () => window.clearInterval(timer);
  }, [getServerTime]);

  // Limpieza del cierre programado al desmontar
  useEffect(() => () => { if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current); }, []);

  const pickQuestion = useCallback(() => {
    const lastIdx = Number(localStorage.getItem('trivia-last-q') || -1);
    let idx = Math.floor(Math.random() * triviaQuestions.length);
    if (idx === lastIdx) idx = (idx + 1) % triviaQuestions.length;
    localStorage.setItem('trivia-last-q', String(idx));
    setQuestion(triviaQuestions[idx]);
  }, []);

  const openTrivia = () => {
    if (!showGift || answeredThisWindow) return;
    if (!userId) return;
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    pickQuestion();
    setSelected(null);
    setPhase('playing');
    setTimeLeft(QUESTION_TIME);
    setWon(false);
    roundConsumedRef.current = false;
    setDeadline(getServerTime() + QUESTION_TIME * 1000);
    setShowModal(true);
  };

  const finishRound = useCallback((correct, correctArtist) => {
    if (roundConsumedRef.current) return;
    roundConsumedRef.current = true;
    setPhase('submitting');
    const triviaTimestamp = Math.round(getServerTime());
    const userRef = doc(db, 'users', userId);
    runTransaction(db, async (transaction) => {
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists()) throw new Error('missing-user');
      const current = userSnap.data();
      const previous = timestampMillis(current.lastTriviaAt);
      if (triviaTimestamp - previous < WINDOW_MS) {
        const error = new Error('trivia-already-used');
        error.lastTriviaAt = previous;
        throw error;
      }
      transaction.update(userRef, correct
        ? {
            freeProposals: Number(current.freeProposals || 0) + 1,
            freeVotes: Number(current.freeVotes || 0) + 2,
            lastTriviaAt: triviaTimestamp,
          }
        : { lastTriviaAt: triviaTimestamp });
    }).then(() => {
      setAnsweredAt(triviaTimestamp);
      setPhase('revealed');
      if (correct) {
        setWon(true);
        toast(t.triviaWin, 'success', 4500);
      } else {
        toast(t.triviaLose.replace('{answer}', correctArtist), 'error', 5000);
      }
      closeTimerRef.current = window.setTimeout(() => setShowModal(false), 2600);
    }).catch((error) => {
      // Solo consumimos la oportunidad localmente cuando el servidor confirmó
      // el resultado (o confirmó que ya se había usado en otra pestaña).
      if (error.message === 'trivia-already-used') {
        setAnsweredAt(error.lastTriviaAt || triviaTimestamp);
        setShowModal(false);
        toast(t.triviaAlreadyPlayed || t.firebaseError, 'info');
      } else {
        // La red puede fallar sin que se haya consumido la ronda. Permitir
        // reintentar sin dejar el guard local ni el contador bloqueados.
        roundConsumedRef.current = false;
        setSelected(null);
        setPhase('playing');
        setTimeLeft(QUESTION_TIME);
        setDeadline(getServerTime() + QUESTION_TIME * 1000);
        toast(t.firebaseError, 'error');
      }
    });
  }, [userId, t, toast, getServerTime]);

  const closeModal = () => {
    if (phase === 'playing' && question) {
      finishRound(false, question.options[question.answer]);
      return;
    }
    setShowModal(false);
  };

  const handleSelect = (idx) => {
    if (phase !== 'playing' || selected !== null || !question) return;
    setSelected(idx);
    finishRound(idx === question.answer, question.options[question.answer]);
  };

  // Cuenta atrás basada en un deadline: el estado se actualiza desde el intervalo (asíncrono)
  useEffect(() => {
    if (!showModal || phase !== 'playing' || !question || !deadline) return undefined;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - getServerTime()) / 1000));
      setTimeLeft(left);
      if (left <= 0) {
        window.clearInterval(timer);
        finishRound(false, question.options[question.answer]);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [showModal, phase, deadline, question, finishRound, getServerTime]);

  // La trivia (votos + puntos extra) es un incentivo exclusivo para usuarios registrados.
  // Los invitados pueden votar y proponer normalmente, pero no reciben el regalo.
  const openedDirect = useRef(false)
  useEffect(()=>{
    if(!direct||showModal)return
    if(openedDirect.current||!showGift)direct(!openedDirect.current)
    else {openedDirect.current=true;openTrivia()}
  },[direct,showModal,showGift])
  if ((!showGift && !showDialog)||(direct&&!showModal)) return null;

  return (
    <>
      {showGift && <button
        type="button"
        onClick={openTrivia}
        className="trivia-gift"
        title={t.triviaGiftTitle}
      >
        <Gift size={18} aria-hidden="true" />
        <span>{t.triviaGiftAction}</span>
      </button>}

      {showDialog && question && createPortal(
        <div className="trivia-overlay" onClick={closeModal}>
          <div
            className={`trivia-modal ${isCatrina ? 'trivia-modal-catrina' : ''}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={t.triviaGiftTitle}
          >
            <div className="trivia-head">
              <span className="trivia-badge">🎁 {t.triviaGiftTitle}</span>
              <span className="trivia-timer">{timeLeft}s</span>
              <button type="button" onClick={closeModal} className="trivia-close" aria-label={t.triviaClose}>
                <X size={18} />
              </button>
            </div>

            <p className="trivia-question">
              {t.triviaQuestion.replace('{song}', question.song)}
            </p>

            <div className="trivia-options">
              {question.options.map((opt, i) => {
                const isCorrect = i === question.answer;
                const isSelected = selected === i;
                let state = '';
                if (phase === 'revealed') {
                  if (isCorrect) state = ' correct';
                  else if (isSelected) state = ' wrong';
                  else state = ' dim';
                }
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSelect(i)}
                    disabled={phase !== 'playing' || selected !== null}
                    className={`trivia-option trivia-opt-${OPTION_COLORS[i]}${state}`}
                  >
                    <span className="trivia-opt-letter">{OPTION_LETTERS[i]}</span>
                    <span className="trivia-opt-text">{opt}</span>
                    {phase === 'revealed' && isCorrect && <span className="trivia-opt-mark">✓</span>}
                    {phase === 'revealed' && isSelected && !isCorrect && <span className="trivia-opt-mark">✗</span>}
                  </button>
                );
              })}
            </div>

            {phase === 'revealed' && (
              <p className={`trivia-result ${won ? 'trivia-result-win' : 'trivia-result-lose'}`}>
                {won ? t.triviaWin : t.triviaLose.replace('{answer}', question.options[question.answer])}
              </p>
            )}

            <p className="trivia-reward">{t.triviaReward}</p>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
