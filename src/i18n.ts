import type { Language } from "./config";

/** All user-visible text, grouped by screen. */
export interface Messages {
  gameBoard: string;
  back: string;

  // Main menu
  menu: string;
  mainMenu: string;
  startGame: string;
  highScores: string;
  instructions: string;
  settings: string;

  // Pause menu
  paused: string;
  pauseMenu: string;
  resume: string;
  restart: string;
  backToMenu: string;

  // Scoreboard
  noScoresYet: string;
  resetScores: string;
  newHighScore: string;
  loadingScores: string;
  savingScore: string;
  localScoresInfo: string;
  globalScoresInfo: string;
  scoresLoadError: string;
  scoresSaveError: string;

  // Save score
  length: string;
  food: string;
  time: string;
  bestThisSession: string;
  yourName: string;
  saveScore: string;
  noThanks: string;

  // Instructions
  instructionsMove: string;
  instructionsEat: string;
  instructionsTimeAttack: string;
  instructionsPause: string;
  instructionsEnd: string;

  // Settings
  speed: string;
  slow: string;
  normal: string;
  fast: string;
  mode: string;
  classic: string;
  endless: string;
  timeAttack: string;
  timeAttackDuration: string;
  boardSize: string;
  small: string;
  mediumSize: string;
  large: string;
  audio: string;
  soundEffects: string;
  titleMusic: string;
  language: string;
  english: string;
  german: string;
  theme: string;
  dark: string;
  light: string;
  highContrast: string;

  hint: string;

  // HUD and overlays
  score: string;
  highscore: string;
  readyStart: string;
  readyMove: string;
  getReady: string;
  pausedContinue: string;
  timeAttackReadyTitle: string;
  timeAttackReadyBonus: string;
  timeUp: string;
  gameOver: string;
  newRound: string;
  escapeMenu: string;
  won: string;

  // Score units
  point: string;
  points: string;
}

export const MESSAGES: Record<Language, Messages> = {
  en: {
    gameBoard: "Game board",
    back: "Back",

    menu: "Menu",
    mainMenu: "Main menu",
    startGame: "Start game",
    highScores: "High scores",
    instructions: "Instructions",
    settings: "Settings",

    paused: "Paused",
    pauseMenu: "Pause menu",
    resume: "Resume",
    restart: "Restart",
    backToMenu: "Back to menu",

    noScoresYet: "No scores yet.",
    resetScores: "Reset scores",
    newHighScore: "New high score",
    loadingScores: "Loading leaderboard...",
    savingScore: "Saving score...",
    localScoresInfo: "Local leaderboard (this browser only).",
    globalScoresInfo: "Global leaderboard (shared across browsers).",
    scoresLoadError: "Could not load global leaderboard. Showing local scores.",
    scoresSaveError: "Could not save to global leaderboard. Saved locally.",

    length: "Length",
    food: "Food",
    time: "Time",
    bestThisSession: "Best this session",
    yourName: "Your name",
    saveScore: "Save score",
    noThanks: "No thanks",

    instructionsMove: "Arrow keys or WASD control the snake.",
    instructionsEat: "Eat food to grow and earn points.",
    instructionsTimeAttack:
      "Time attack: score as much as you can before time runs out. Eating food adds {bonus} seconds (up to {max}s max).",
    instructionsPause: "Space or P pauses the game.",
    instructionsEnd: "The game ends when you hit a wall or yourself.",

    speed: "Speed",
    slow: "Slow",
    normal: "Normal",
    fast: "Fast",
    mode: "Mode",
    classic: "Classic",
    endless: "Endless",
    timeAttack: "Time attack",
    timeAttackDuration: "Time attack duration",
    boardSize: "Board size",
    small: "Small (16x16)",
    mediumSize: "Medium (20x20)",
    large: "Large (24x24)",
    audio: "Audio",
    soundEffects: "Sound effects",
    titleMusic: "Title music",
    language: "Language",
    english: "English",
    german: "German",
    theme: "Theme",
    dark: "Dark",
    light: "Light",
    highContrast: "High contrast",

    hint: "Arrow keys or WASD control the snake. Space or P pauses.",

    score: "Score",
    highscore: "Highscore",
    readyStart: "Press Space to start",
    readyMove: "Arrow keys or WASD to move",
    getReady: "Get ready",
    pausedContinue: "Press Space to continue",
    timeAttackReadyTitle: "Time attack: score before time runs out",
    timeAttackReadyBonus: "Eating food gives +{bonus} seconds (max {max}s)",
    timeUp: "Time's up",
    gameOver: "Game over",
    newRound: "Press Space for a new round",
    escapeMenu: "Esc for the menu",
    won: "You won!",

    point: "point",
    points: "points",
  },
  de: {
    gameBoard: "Spielfeld",
    back: "Zurück",

    menu: "Menü",
    mainMenu: "Hauptmenü",
    startGame: "Spiel starten",
    highScores: "Bestenliste",
    instructions: "Anleitung",
    settings: "Einstellungen",

    paused: "Pausiert",
    pauseMenu: "Pausenmenü",
    resume: "Weiter",
    restart: "Neustart",
    backToMenu: "Zurück zum Menü",

    noScoresYet: "Noch keine Punkte.",
    resetScores: "Punkte löschen",
    newHighScore: "Neuer Rekord",

    length: "Länge",
    food: "Futter",
    time: "Zeit",
    bestThisSession: "Bestes dieser Sitzung",
    yourName: "Dein Name",
    saveScore: "Punkte speichern",
    noThanks: "Nein danke",
    loadingScores: "Bestenliste wird geladen...",
    savingScore: "Punktestand wird gespeichert...",
    localScoresInfo: "Lokale Bestenliste (nur dieser Browser).",
    globalScoresInfo: "Globale Bestenliste (browserübergreifend).",
    scoresLoadError: "Globale Bestenliste konnte nicht geladen werden. Lokale Punkte werden angezeigt.",
    scoresSaveError: "Konnte nicht global gespeichert werden. Lokal gespeichert.",

    instructionsMove: "Pfeiltasten oder WASD steuern die Schlange.",
    instructionsEat: "Iss Futter, um zu wachsen und Punkte zu sammeln.",
    instructionsTimeAttack:
      "Zeitangriff: Sammle so viele Punkte wie möglich, bevor die Zeit abläuft. Futter bringt {bonus} Sekunden (maximal {max} s).",
    instructionsPause: "Leertaste oder P pausiert das Spiel.",
    instructionsEnd: "Das Spiel endet, wenn du eine Wand oder dich selbst triffst.",

    speed: "Tempo",
    slow: "Langsam",
    normal: "Normal",
    fast: "Schnell",
    mode: "Modus",
    classic: "Klassisch",
    endless: "Endlos",
    timeAttack: "Zeitangriff",
    timeAttackDuration: "Zeitangriff-Dauer",
    boardSize: "Spielfeldgröße",
    small: "Klein (16x16)",
    mediumSize: "Mittel (20x20)",
    large: "Groß (24x24)",
    audio: "Audio",
    soundEffects: "Soundeffekte",
    titleMusic: "Titelmusik",
    language: "Sprache",
    english: "Englisch",
    german: "Deutsch",
    theme: "Design",
    dark: "Dunkel",
    light: "Hell",
    highContrast: "Hoher Kontrast",

    hint: "Pfeiltasten oder WASD steuern die Schlange. Leertaste oder P pausiert.",

    score: "Punkte",
    highscore: "Rekord",
    readyStart: "Leertaste zum Starten",
    readyMove: "Pfeiltasten oder WASD zum Bewegen",
    getReady: "Mach dich bereit",
    pausedContinue: "Leertaste zum Weiterspielen",
    timeAttackReadyTitle: "Zeitangriff: Punkte sammeln, bevor die Zeit abläuft",
    timeAttackReadyBonus: "Futter gibt +{bonus} Sekunden (max. {max} s)",
    timeUp: "Zeit abgelaufen",
    gameOver: "Spiel vorbei",
    newRound: "Leertaste für eine neue Runde",
    escapeMenu: "Esc für das Menü",
    won: "Gewonnen!",

    point: "Punkt",
    points: "Punkte",
  },
};
