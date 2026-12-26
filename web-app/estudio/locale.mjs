const english={
  'Buscar canción':'Search songs','Cola y votos':'Queue & votes','Favoritas':'Favorites','Mis canciones':'My songs',
  'Salir del zoom':'Exit zoom','Abrir jukebox':'Open jukebox','Ampliar TV':'Zoom in on TV','Ver a':'View',
  '¿Qué ponemos?':'What shall we play?','SONANDO AHORA':'NOW PLAYING','en cola':'in queue',
  'Entre canciones':'Between tracks','Sin conexión a Kodi':'Kodi offline','Consulta el catálogo':'Browse the catalog',
  'Volver a la jukebox':'Back to jukebox','Volver al bar':'Back to bar','Canción o artista':'Song or artist',
  'Buscar canción o artista':'Search songs or artists','Propuestas':'Requests','Votos':'Votes',
  'No hay coincidencias en el catálogo.':'No matches in the catalog.',
  'Toca el corazón de una canción para guardarla aquí.':'Tap the heart on a song to save it here.',
  'Aquí verás las canciones que propongas o votes.':'Songs you request or vote for will appear here.',
  'La cola está vacía.':'The queue is empty.','Sugerir canción':'Suggest a song',
  'Actividad, trivia y más':'Activity, trivia & more','voto':'vote','votos':'votes','Favorita':'Favorite',
  'Retirar':'Remove','Votar':'Vote','Proponer':'Request','Mostrar más':'Show more','Guardando…':'Saving…',
  'Favoritas actualizadas':'Favorites updated','Retirada de mis canciones':'Removed from my songs',
  'Añadida a la cola':'Added to queue','Voto registrado':'Vote recorded',
  'Tu propuesta':'Your request','Retirar propuesta':'Withdraw request','Propuesta retirada':'Request withdrawn',
  'Votada':'Voted','Retirar voto':'Remove vote','Voto retirado':'Vote removed',
  'No se pudo confirmar. Revisa la cola.':'Could not confirm. Check the queue.',
  'Conectando':'Connecting','Sin conexión':'Offline','Sonando':'Playing','Límite':'Limit',
  'Ranking de canciones y estadísticas':'Song rankings and stats','Ranking':'Charts',
  'Gente e invitaciones':'People and invitations','Gente':'People','Mi perfil':'My profile','Perfil':'Profile',
  'Entrar · Iniciar sesión':'Log in','Entrar':'Log in','Ayuda':'Help','Pantalla completa':'Full screen',
  'Zonas y música':'Areas and music','Jukebox · Buscar canción':'Jukebox · Search songs',
  'Joystick de movimiento':'Movement joystick','Toca para caminar · Desliza para mirar':'Tap to walk · Swipe to look around',
  'Entrada':'Entrance','Billar':'Pool','Mesas':'Tables','Barra':'Bar','Mural':'Mural','Baño':'WC','Guía rápida':'Quick guide','Misiones de la noche':'Night missions',
  'Cómo recorrer el bar':'How to explore the bar','Abrir la jukebox clásica →':'Open classic jukebox →',
  'Toca el suelo para caminar hasta ese punto. Desliza para girar la cámara. Mueve el joystick para tomar el control y suéltalo para parar.':
    'Tap the floor to walk there. Swipe to turn the camera. Move the joystick to take over and release it to stop.',
  'Toca una zona para ir andando o pulsa Jukebox para buscar música desde cualquier sitio. Toca la máquina, la tele o un DJ para interactuar.':
    'Tap an area to walk there or use Jukebox to search for music anywhere. Tap the machine, the TV or a DJ to interact.',
  'Toca tu personaje para cambiar de ropa o ver tus parches de DJ. Toca el mural para consultar las estadísticas.':
    'Tap your character to change outfits or see your DJ patches. Tap the mural for stats.',
  'En «Gente» puedes ver quién está, elegir tu zona y gestionar invitaciones.':
    'Open People to see who is here, choose your area and manage invitations.',
  'Toca a la camarera en «Barra» para ver la carta, el cartel de la bola 8 en «Billar» para leer las reglas y la puerta en «Entrada» para salir.':
    'Tap the waitress at the bar to see the menu, the 8-ball sign by the pool table to read the rules and the door at the entrance to leave.',
  'W A S D para caminar, flechas para girar y E para interactuar.':'Use W A S D to walk, arrow keys to turn and E to interact.',
}
export const translate=(lang,label)=>lang==='en'&&Object.hasOwn(english,label)?english[label]:label

