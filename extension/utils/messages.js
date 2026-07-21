export const MESSAGES = [
  "El que domina su atención, domina su día.",
  "Esto que ibas a mirar seguirá ahí en dos horas.",
  "No es debilidad querer entrar. Es humano. Y aun así, no entres.",
  "Cada vez que resistes, el impulso se hace más débil.",
  "¿Otra vez tú por aquí? Hola. Sigue enfocado.",
  "El foco es la moneda de cambio del siglo.",
  "Lo importante rara vez está al otro lado de ese enlace.",
  "La distracción promete mucho y devuelve poco.",
  "Tu yo de mañana te lo va a agradecer.",
  "Volver al trabajo es más fácil de lo que tu cabeza dice.",
  "Estás a un click de empezar otra vez. Mejor cero clicks.",
  "Aquí no hay nada nuevo. En tu tarea, sí.",
  "Cierra esto. Respira. Vuelve.",
  "El impulso pasa. Las cosas hechas se quedan.",
  "Confía en quien programó este bloqueo: tú, ayer, en calma.",
  "Tu atención no está perdida. Solo necesita que la dejes en paz.",
  "Aplazar diez minutos rara vez funciona. Diez segundos sí.",
  "No te pelees con la idea de entrar. Solo no entres.",
  "Lo barato del scroll es lo caro que te sale después.",
  "Hoy gana quien menos veces abre esto.",
  "Este sitio no tiene nada urgente para ti.",
  "Si fuera importante, ya lo sabrías.",
  "Tu cerebro pide dopamina. Dale trabajo terminado.",
  "Resistir es entrenar. Cada vez pesa menos.",
  "Una vida sin distracciones suena aburrida hasta que la pruebas.",
  "El algoritmo nunca duerme. Tú sí.",
  "No estás cansado. Estás interrumpido.",
  "Diez minutos de foco superan dos horas de scroll.",
  "Vuelve a lo que estabas haciendo. Estaba bien.",
  "La urgencia que sientes es química, no real.",
  "Cierra la pestaña antes que ella te cierre el día.",
  "Mira hacia otra cosa. Literalmente.",
  "Levántate, toma agua, vuelve al trabajo. En ese orden.",
  "Lo que ibas a ver aquí no cambia tu vida. Tu tarea sí.",
  "Cada bloqueo cumplido es un voto por la persona que quieres ser."
];

export const PERMANENT_MESSAGES = [
  "Hoy te lo agradece la versión de ti que decidió esto.",
  "Lo dejaste atrás por algo. Confía en ese tú.",
  "El scroll infinito no devuelve el tiempo que se lleva.",
  "Esta puerta la cerraste con criterio. Sigue cerrada.",
  "No fue una decisión impulsiva. Fue una elección lúcida.",
  "Aquí no vive nada que necesites hoy.",
  "Te conoces. Por eso lo bloqueaste para siempre.",
  "La nostalgia por esto pasa rápido. La paz, no."
];

export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
