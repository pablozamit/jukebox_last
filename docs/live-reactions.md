# Reacciones en directo

El servidor usa la sesión de arbitraje de /api/night. El puente sigue publicando state/nowPlaying. Cada canción acumula como máximo una reacción por UID y noche de Madrid, con cambio de día a las 06:00. El límite entre cambios es de 3,5 segundos. El marcador es independiente de los votos, la cola y los puntos DJ.

## Despliegue de Firestore

Las reglas de producción incluyen nightJudge() y otras funciones ausentes en el firestore.rules histórico de la raíz. Partir de las reglas activas del proyecto, conservar su versión para la reversión e insertar solo este bloque al mismo nivel que el match de nightEggs. Validar en los emuladores de Auth y Firestore antes de publicar las reglas y después la web.

```
    match /liveReactions/catrina {
      allow get: if request.auth != null;
      allow create, update: if nightJudge()
        && request.resource.data.keys().hasOnly(['night','songId','startedAt','board','events','at'])
        && request.resource.data.songId == get(/databases/$(database)/documents/state/nowPlaying).data.songId
        && request.resource.data.startedAt == get(/databases/$(database)/documents/state/nowPlaying).data.startedAt;
      match /mine/{uid} {
        allow get: if nightJudge() || (request.auth != null && request.auth.uid == uid);
        allow create, update: if nightJudge()
          && request.resource.data.keys().hasOnly(['night','picks','at']);
      }
    }
```

Verificar que dos sesiones diferentes suman dos, repetir el mismo emoji no suma y cambiarlo conserva el total. Un invitado no debe poder editar el marcador ni leer la selección privada de otro. Al cambiar de canción, rechazar la solicitud anterior. El pase de clasificación conserva la primera mitad para los DJs y usa la segunda para los temas si hay reacciones. La duración y la cadencia no cambian.

## Reversión

Restaurar el despliegue web anterior y retirar únicamente el bloque añadido de las reglas. Las colecciones de votos, música y clasificación de DJs no requieren migración.
