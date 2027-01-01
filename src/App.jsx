import PlayTimes from './PlayTimes.jsx';
import { WhatsNewButton } from './WhatsNew.jsx';
import PlayersSettings, { MAX_CHILDREN } from './PlayersSettings.jsx';
import { FriendsSettings, PopNews, StickerBubbles, FriendRequestCard } from './Friends.jsx';
import { hello } from './skyTime.js';
import { noteDayUsed, rateNow, rateSoon } from './rateApp.js';
import Island, { HomeIsland } from './Island.jsx';
import { logActivity, setActivityWho, loadPopularGames } from './cloud.js';
import { useSecretUnlock } from './secretUnlock.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { CheckIcon, ClockFace, XIcon } from './icons.jsx';
import { getVoiceQuality, languagesWithVoices, playFeedbackAndSpeak, playLogoSound, playStickerPick, prewarmVoices, speak, speakInLanguage, speakProblem, speakResults, unlockAudio, stopSpeaking } from './sound.js';
import Pip, { DARK_PLACES, PlaceBackdrop } from './Pip.jsx';
import TapBoard from './TapBoards.jsx';
import PipCloset from './PipCloset.jsx';
import { Confetti, CountUp } from './Celebrate.jsx';
import MadMinute, { madMinuteBest } from './MadMinute.jsx';
import GamesMenu, { GAME_TABS, Game, GameArt, NEW_GAMES, POPULAR, gameBest, gameTitle, gamesFor, hasJa } from './Games.jsx';
import { starsToSpend, anItem, closetFor, newItems, nextItem, rememberUnlocks, stickerCount } from './pipCloset.js';
import { COLORING_PACKS, ColoringPage, ColoringPrint } from './ColoringPages.jsx';
import { SKILL_UNITS, SKILL_META, buildSkillProblem, buildSkillOptions, isSkillConcept } from './skillBuilders.js';
import WritePad from './WritePad.jsx';
import { loadDigitModel } from './digitModel.js';
import { DEFAULT_GRADE, gradeInfo, gradeOps, gradeTier } from './grades.js';
import { buildProblem, formatTime } from './problems.js';
import { TOPIC_ICONS, gradeSection, gradeSections, gradeTopics } from './curriculum.js';
import TopicVisual, { PatternShape } from './TopicVisual.jsx';
import { setStoryPlayer } from './storyNames.js';
import AdditionHelp from './AdditionHelp.jsx';
import ExplainPanel from './ExplainPanel.jsx';
import PrintSheet from './PrintSheet.jsx';
import { PREK_CONCEPTS, ShapeIcon } from './preK.jsx';
import FitText, { WordProblem } from './FitText.jsx';
import { RichText, Speaker, Thing } from './Drawings.jsx';
import { CountBoard, CountCelebration, sayCountCelebration } from './ToddlerCount.jsx';
import { compareAfterPicture, problemPicture } from './ProblemPicture.jsx';
import SectionIcon from './SectionIcon.jsx';
import Icon from './Icon.jsx';
import { CompareChoices } from './CompareSigns.jsx';
import ProfileSwitcher from './ProfileSwitcher.jsx';
import EmailHandoff from './EmailHandoff.jsx';
import { earnSticker, settlePending } from './stickerStore.js';
import { startStickerSync } from './stickerSync.js';
import { startClosetSync } from './closetSync.js';
import { startDailySync } from './dailySync.js';
import { startFamilySync } from './familySync.js';
import { PlayButton } from './TodayPlan.jsx';
import { assignedTopics, clearMistake, dayKey, loadMistakes, mistakeRound, recordMistake, recordRound, streakDays, weekSummary } from './todayPlan.js';
import { pathRound, pathStatus, recordPathAnswer } from './myPath.js';
import { hasLevels, recordLevelAnswer, topicLevel } from './autoLevel.js';
import { markTaught, recordTeachAnswer, teachKind } from './learnFirst.js';
import { romaji } from './japanese.js';
import LogoMark from './LogoMark.jsx';
import { AccountButton, AccountScreen, AddPlayerForm, PlayerSettingsCard, SyncStatus } from './Account.jsx';
import {
  deleteCloudProfile,
  getUser,
  loadCloudProfiles,
  onAuthEvent,
  rememberedAccount,
  saveCloudProfile,
  saveFamilyPlace,
  signInFromLink,
  ownerStatus,
  OWNER_DEVICE_KEY,
} from './cloud.js';
import { listenForAppLinks } from './appLink.js';
import { statAppOpened, statHomeTap, statRoundDone } from './stats.js';
import { screenStart } from './screenTime.js';
import StatsScreen from './StatsScreen.jsx';
import PlayerStats from './PlayerStats.jsx';
import { viewedPlus } from './viewAs.js';
import SoundOffButton from './SoundOffButton.jsx';
import PitchPopStats from './other/PitchPopStats.jsx';
import OwnerPanel from './OwnerPanel.jsx';
import PinchZoom from './PinchZoom.jsx';
import { Printer } from '@capgo/capacitor-printer';
import WeekCard from './WeekCard.jsx';
import TrialRecap from './TrialRecap.jsx';
import WelcomeCard from './WelcomeCard.jsx';
import { CardArt, cardColors, hasCardArt } from './GameCards.jsx';
import GameGuide from './GameGuide.jsx';
import ParentGate from './ParentGate.jsx';
import { DailyHomeCard, DailyParentCard, DailySheet, GamesLocked } from './DailyMath.jsx';
import { dailyFor, gradeLike, gradeOfStep, levelOf, savedSheet, SHEETS_A_DAY, startAtGrade } from './dailyMath.js';
import PlayerSetupCard from './PlayerSetupCard.jsx';
import { lockFor, setLock, useLocks } from './gameLock.js';
import { handleBack } from './backButton.js';
import { GameLockCard, PlayTimeCard, TimerSheet, TimesUp } from './PlayTime.jsx';
import { addMinutes, clockText, dailyLeft, earnGameTime, earning, minutesPerSheet, minutesText, session, sessionLeft, startSession, useGameClock, usePlayClock } from './playTime.js';
import SignupCard from './SignupCard.jsx';
import { canRemind, hourLabel, reminderState, turnOffReminder, turnOnReminder } from './reminder.js';
import PlusScreen from './PlusScreen.jsx';
import ReportScreen from './ReportScreen.jsx';
import { cachedPlus, freeGameLeft, freeIslandLeft, freeRoundLeft, refreshPlus, spendFreeGame, spendFreeIsland, spendFreeRound, trialDaysLeft } from './plus.js';
import PlusOffer from './PlusOffer.jsx';
import { islandByeDue } from './plusNudges.js';
import { cancelTrialReminder, freeWeekDaysLeft, remindBeforeTrialEnds, weekdayName } from './trialReminder.js';
import PullRefresh from './PullRefresh.jsx';

const SESSION_ROUNDS = 10;
// The iPhone app has no link out to the other apps' website, and no printing.
const IS_NATIVE = Capacitor.isNativePlatform();
// The tap-and-hear boards (TapBoards.jsx), on the youngest grades' home page.
const TAP_BOARDS = [
  { id: 'shapes', title: 'Tap Shapes', color: '#e0577f' },
  { id: 'colors', title: 'Tap Colors', color: '#14b8a6' },
  { id: 'animals', title: 'Tap Animals', color: '#8e4fd6' },
];
const TAP_BOARDS_FOR = ['p', 'k'];
// The printable coloring pages (ColoringPages.jsx) are for the same grades.
// Progress per player and grade: { playerId: { grade: { total, correct, byOp } } }.
// The older one (v2) was per grade only, for the whole phone; it becomes
// the first guest player's.
const PROGRESS_KEY = 'mathpop-progress-v3';
const OLD_PROGRESS_KEY = 'mathpop-progress-v2';
// Players, like PitchPop's: a guest's are saved on this device; a signed-in
// family's are saved in the account (cloud.js) with a copy here, so the app
// opens with them at once and works offline. Each has a grade (grades.js).
const GUEST_PLAYERS_KEY = 'mathpop-guest-players-v1';
const ACCOUNT_PLAYERS_KEY = 'mathpop-account-players-v1';
// The account players this phone has seen in the account (withUnsyncedPlayers).
const SEEN_PLAYERS_KEY = 'mathpop-account-seen-v1';
const WELCOME_KEY = 'mathpop-welcomed-v1';
// The home page shows only Pip's Closet and the games for now: today's
// round and the Practice a topic tiles are hidden (true shows them).
const SHOW_PRACTICE = false;
// The day the end-of-trial recap (TrialRecap.jsx) was last shown.
const RECAP_SEEN_KEY = 'mathpop-trial-recap-v1';
// Set once this device has finished a round: a new family plays first and
// is asked to sign up after that.
const PLAYED_KEY = 'mathpop-played-once-v1';
// What a new family has tried before the family account is required:
// { sheet: true once a Daily Math sheet is done, games: games finished }.
const TRIED_KEY = 'mathpop-tried-v1';
const PREVIEW_FREE_KEY = 'mathpop-preview-free-v1';
const ACTIVE_PLAYER_KEY = 'mathpop-active-player-v1';
const SETTINGS_KEY = 'mathpop-settings-v1';
const ANSWER_KEY = 'mathpop-answer-by-v1';
const GRADE_KEY = 'mathpop-grade-v1';
// The loading screen when the app opens (see `opening`).
const OPENING_MIN_MS = 700;
const OPENING_MAX_MS = 4000;
const EXPLORE_SESSION_KEY = 'mathpop-baby-session-v1';
const EXPLORE_NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
// `say` is what the voice is given (kana for Japanese so 4 and 7 come out
// as よん/なな rather than し/しち); `show` (or `say`) is the small word
// under the digit; `name` is the language in English, under its own name.
// Each is read by the phone's own voice for that language (English uses
// MathPop's built-in voice); languages with no voice on the device are
// hidden (exploreLanguagesWithVoices).
const EXPLORE_LANGUAGES = [
  { key: 'en', label: 'English', name: 'English', lang: 'en-US', say: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] },
  { key: 'es', label: 'Español', name: 'Spanish', lang: 'es-ES', say: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'] },
  { key: 'fr', label: 'Français', name: 'French', lang: 'fr-FR', say: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'] },
  { key: 'de', label: 'Deutsch', name: 'German', lang: 'de-DE', say: ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'] },
  { key: 'it', label: 'Italiano', name: 'Italian', lang: 'it-IT', say: ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci'] },
  { key: 'pt', label: 'Português', name: 'Portuguese', lang: 'pt-BR', say: ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'] },
  { key: 'ja', label: '日本語', name: 'Japanese', lang: 'ja-JP', say: ['ゼロ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう', 'じゅう'], show: ['ゼロ', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'] },
  { key: 'yue', label: '廣東話', name: 'Cantonese', lang: 'zh-HK', say: ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'] },
  { key: 'zh', label: '普通话', name: 'Mandarin', lang: 'zh-CN', say: ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'] },
  { key: 'ko', label: '한국어', name: 'Korean', lang: 'ko-KR', say: ['영', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'] },
  { key: 'vi', label: 'Tiếng Việt', name: 'Vietnamese', lang: 'vi-VN', say: ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười'] },
  { key: 'hi', label: 'हिन्दी', name: 'Hindi', lang: 'hi-IN', say: ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस'] },
  { key: 'ar', label: 'العربية', name: 'Arabic', lang: 'ar-SA', say: ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة'] },
  { key: 'he', label: 'עברית', name: 'Hebrew', lang: 'he-IL', say: ['אפס', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר'] },
  { key: 'ru', label: 'Русский', name: 'Russian', lang: 'ru-RU', say: ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять'] },
  { key: 'uk', label: 'Українська', name: 'Ukrainian', lang: 'uk-UA', say: ['нуль', 'один', 'два', 'три', 'чотири', 'п\'ять', 'шість', 'сім', 'вісім', 'дев\'ять', 'десять'] },
  { key: 'pl', label: 'Polski', name: 'Polish', lang: 'pl-PL', say: ['zero', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć', 'dziesięć'] },
  { key: 'nl', label: 'Nederlands', name: 'Dutch', lang: 'nl-NL', say: ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien'] },
  { key: 'sv', label: 'Svenska', name: 'Swedish', lang: 'sv-SE', say: ['noll', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio'] },
  { key: 'el', label: 'Ελληνικά', name: 'Greek', lang: 'el-GR', say: ['μηδέν', 'ένα', 'δύο', 'τρία', 'τέσσερα', 'πέντε', 'έξι', 'επτά', 'οκτώ', 'εννέα', 'δέκα'] },
  { key: 'tr', label: 'Türkçe', name: 'Turkish', lang: 'tr-TR', say: ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on'] },
  { key: 'id', label: 'Indonesia', name: 'Indonesian', lang: 'id-ID', say: ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'] },
  { key: 'th', label: 'ไทย', name: 'Thai', lang: 'th-TH', say: ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า', 'สิบ'] },
];
const EXPLORE_COLORS = ['#3B6FEF', '#2FAE6B', '#8E4FD6', '#E0793A', '#14B8A6', '#EF4444', '#F5A623', '#EC4899', '#4E8FF7', '#A855F7', '#0EA5E9'];

function loadExploreSession() {
  try {
    return JSON.parse(localStorage.getItem(EXPLORE_SESSION_KEY)) || { taps: 0, counts: {} };
  } catch {
    return { taps: 0, counts: {} };
  }
}

function saveExploreSession(data) {
  try {
    localStorage.setItem(EXPLORE_SESSION_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    // Typing on the number pad is the default way to answer (a player
    // can still choose writing or picking in Players & grades).
    const settings = saved ? JSON.parse(saved) : {};
    if (!settings.typeDefault) {
      settings.inputMethod = 'type';
      settings.typeDefault = true;
    }
    return settings;
  } catch {
    return { inputMethod: 'type', typeDefault: true };
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}

const OPERATIONS = {
  multiply: { symbol: '×', label: 'Multiplication', color: '#3B6FEF' },
  add: { symbol: '+', label: 'Addition', color: '#2FAE6B' },
  subtract: { symbol: '−', label: 'Subtraction', color: '#8E4FD6' },
  divide: { symbol: '÷', label: 'Division', color: '#E0793A' },
  clock: { symbol: 'clock', label: 'Clock', color: '#E0793A' },
};

const ALL_META = { ...OPERATIONS, ...SKILL_META };

// The measuring pictures, which can be opened up big to look closely
// (PinchZoom.jsx, pinched right in the question): rulers, sides, areas,
// angles, coins - and clocks.
const ZOOM_KINDS = new Set(['ruler', 'rect', 'lshape', 'grid', 'angle', 'angleSplit', 'compass', 'money']);
function canZoom(problem) {
  return problem.type === 'clock' || (problem.type === 'skill' && ZOOM_KINDS.has(problem.visual?.kind));
}

// MathPop on the App Store (rating it, and in shared messages).
const APP_STORE_URL = 'https://apps.apple.com/app/id6819345004';

// Opens a page outside MathPop: in the iPhone app, setting the address
// hands it to iOS (Safari, or the App Store app for App Store links).
function openOutside(url) {
  if (IS_NATIVE) window.location.href = url;
  else window.open(url, '_blank', 'noopener');
}

// A round's game, named for the stats page.
function statTopicName(op) {
  if (op === 'random') return 'Random Mix';
  if (op === 'mistakes') return 'Fix my mistakes';
  if (op === 'project') return "Pip's Projects";
  if (op === 'island') return "Pip's Island";
  if (op === 'pipworld') return "Pip's World";
  if (op.startsWith('game-')) return gameTitle(op.slice(5), 'k');
  if (op.startsWith('section:')) return `${op.slice(8).replace(/^./, (c) => c.toUpperCase())} mix`;
  return ALL_META[op]?.label || op;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOptions(problem) {
  const { correct } = problem;

  if (problem.type === 'sentence') {
    const pool = new Set();
    const add = (v) => {
      if (Number.isInteger(v) && v >= 0 && v !== correct) pool.add(v);
    };
    const [a, b] = problem.numbers;

    if (problem.op === 'multiply') {
      add(a * (b + 1));
      add(a * (b - 1));
      add((a + 1) * b);
      add((a - 1) * b);
      add(a + b);
    } else if (problem.op === 'subtract') {
      add(a - b + 10);
      add(a - b - 10);
      add(a + b);
      add(a - b + 1);
      add(a - b - 1);
    } else {
      add(a + b + 10);
      add(a + b - 10);
      add(Math.abs(a - b));
      add(a + b + 1);
      add(a + b - 1);
    }
    let distractors = shuffle([...pool]);
    while (distractors.length < 3) {
      const candidate = correct + randInt(1, 9) * (Math.random() < 0.5 ? -1 : 1);
      if (candidate >= 0 && candidate !== correct && !distractors.includes(candidate)) {
        distractors.push(candidate);
      }
    }
    return shuffle([correct, ...distractors.slice(0, 3)]);
  }

  if (problem.type === 'clock') {
    const { hour, minute, level } = problem;
    const step = problem.step || (level === 'easy' ? 60 : level === 'medium' ? 15 : 5);
    const totalMinutes = (hour % 12) * 60 + minute; // 0-719, on a 12-hour wheel
    const timeAtOffset = (offsetSteps) => {
      const tm = (((totalMinutes + offsetSteps * step) % 720) + 720) % 720;
      const h = Math.floor(tm / 60) || 12;
      return formatTime(h, tm % 60);
    };
    const pool = new Set([1, -1, 2, -2, 3, -3].map(timeAtOffset).filter((t) => t !== correct));
    let distractors = shuffle([...pool]);
    while (distractors.length < 3) {
      const randMinute = level === 'easy' ? 0 : level === 'medium' ? shuffle([0, 15, 30, 45])[0] : randInt(0, 11) * 5;
      const candidate = formatTime(randInt(1, 12), randMinute);
      if (candidate !== correct && !distractors.includes(candidate)) distractors.push(candidate);
    }
    return shuffle([correct, ...distractors.slice(0, 3)]);
  }

  const { a, b, symbol } = problem;
  const pool = new Set();
  const add = (v) => {
    if (Number.isInteger(v) && v >= 0 && v !== correct) pool.add(v);
  };
  if (symbol === '÷') {
    add(correct + 1);
    add(correct - 1);
    add(correct + 2);
    add(correct * 2);
    add(a - b);
  } else if (symbol === '×') {
    add(a * (b + 1));
    add(a * (b - 1));
    add((a + 1) * b);
    add((a - 1) * b);
    add(a + b);
  } else if (symbol === '−') {
    add(a - b + 10);
    add(a - b - 10);
    add(a + b);
    add(a - b + 1);
    add(a - b - 1);
  } else {
    add(a + b + 10);
    add(a + b - 10);
    add(Math.abs(a - b));
    add(a + b + 1);
    add(a + b - 1);
  }
  let distractors = shuffle([...pool]);
  while (distractors.length < 3) {
    const candidate = correct + randInt(1, 9) * (Math.random() < 0.5 ? -1 : 1);
    if (candidate >= 0 && candidate !== correct && !distractors.includes(candidate)) {
      distractors.push(candidate);
    }
  }
  return shuffle([correct, ...distractors.slice(0, 3)]);
}

function makeProblem(op, grade, lang, playerId) {
  // Pre-K's Random Mix: one of its picture games each time.
  if (op === 'random' && gradeInfo(grade).id === 'p') op = shuffle(PREK_CONCEPTS.map((c) => c.id))[0];
  // Random Mix: any topic from the grade's sections; a section's Mix: any
  // topic in that section.
  else if (op === 'random') op = shuffle(gradeTopics(gradeInfo(grade).id))[0];
  else if (op.startsWith('section:')) {
    const section = gradeSection(gradeInfo(grade).id, op.slice(8));
    op = shuffle(section ? section.topics.map((t) => t.id) : gradeOps(grade))[0];
  }
  // The player's level in the topic (autoLevel.js) picks how hard it is.
  if (playerId && hasLevels(grade, op)) {
    const at = topicLevel(playerId, grade, op);
    const p = isSkillConcept(op) ? buildSkillProblem(op, at.tier, at.grade, lang) : buildProblem(op, at.grade);
    return { ...p, topicLevel: at.level };
  }
  if (isSkillConcept(op)) return buildSkillProblem(op, gradeTier(grade), gradeInfo(grade).id, lang);
  return buildProblem(op, grade);
}

// A worksheet's worth of problems, skipping exact repeats where it can
// (easy levels have few possible problems, so some repeats are allowed).
function makeWorksheet(op, level, count, lang) {
  const seen = new Set();
  const problems = [];
  for (let tries = 0; problems.length < count && tries < count * 20; tries++) {
    const p = makeProblem(op, level, lang);
    const key = JSON.stringify(p);
    if (seen.has(key) && tries < count * 10) continue;
    seen.add(key);
    problems.push(p);
  }
  return problems;
}

function makeOptions(problem) {
  if (problem.type === 'skill') return buildSkillOptions(problem);
  return buildOptions(problem);
}

function problemPromptText(problem) {
  if (problem.type === 'sentence') return problem.text;
  if (problem.type === 'clock') return 'What time is it?';
  if (problem.type === 'skill') {
    return problem.promptKind === 'compare' ? `${problem.compareLeft} ___ ${problem.compareRight}` : problem.prompt;
  }
  return `${problem.a} ${problem.symbol} ${problem.b}`;
}

function problemAnswerText(problem) {
  if (problem.type === 'sentence' || problem.type === 'clock') return `${problem.correct}`;
  if (problem.type === 'skill') return problem.answerLabel || `${problem.correct}`;
  return `${problem.a} ${problem.symbol} ${problem.b} = ${problem.correct}`;
}

function voiceUpgradeTip() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  const isMac = /Macintosh/.test(ua) && !isIOS;
  const isWindows = /Windows/.test(ua);
  const isAndroid = /Android/.test(ua);
  const isEdge = /Edg\//.test(ua);
  if (isEdge) return null;
  if (isIOS || isMac) {
    return 'Tip: For a more natural voice, go to Settings → Accessibility → Spoken Content → Voices, and download an Enhanced or Premium English voice — MathPop will use it automatically.';
  }
  if (isWindows) {
    return 'Tip: For the best free voice, open MathPop in Microsoft Edge — it comes with a natural-sounding voice built in, no setup needed.';
  }
  if (isAndroid) {
    return 'Tip: For a more natural voice, go to Settings → Accessibility → Text-to-speech output, and install higher-quality voice data.';
  }
  return null;
}

// The phone's grade from before players (it becomes the first player's).
// Older saves were kept per Easy/Medium/Hard level.
const OLD_LEVEL_GRADES = { easy: '1', medium: '2', hard: '4' };

function loadOldGrade() {
  try {
    const saved = localStorage.getItem(GRADE_KEY);
    return saved && gradeInfo(saved).id === saved ? saved : DEFAULT_GRADE;
  } catch {
    return DEFAULT_GRADE;
  }
}

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

function newPlayerId(name) {
  return `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'player'}-${Date.now()}`;
}

// A guest's players. The very first time, one "Player 1" at the grade this
// phone used before players, keeping the progress saved here so far.
function loadGuestPlayers() {
  const saved = readJson(GUEST_PLAYERS_KEY);
  if (Array.isArray(saved) && saved.length) return saved;
  // (Only the very first time: later, e.g. after moving the guest players
  // into an account, a fresh starter begins at the default grade.)
  const firstTime = !readJson(PROGRESS_KEY);
  const first = { id: newPlayerId('Player 1'), name: 'Player 1', grade: firstTime ? loadOldGrade() : DEFAULT_GRADE };
  writeJson(GUEST_PLAYERS_KEY, [first]);
  if (firstTime) {
    const old = readJson(OLD_PROGRESS_KEY) || {};
    for (const [oldLevel, grade] of Object.entries(OLD_LEVEL_GRADES)) {
      if (old[oldLevel] && !old[grade]) old[grade] = old[oldLevel];
      delete old[oldLevel];
    }
    writeJson(PROGRESS_KEY, { [first.id]: old });
  }
  return [first];
}

function loadAccountPlayers() {
  const saved = readJson(ACCOUNT_PLAYERS_KEY);
  return Array.isArray(saved) && saved.length ? saved : null;
}

function savePlayers(list, owner) {
  writeJson(owner === 'account' ? ACCOUNT_PLAYERS_KEY : GUEST_PLAYERS_KEY, list);
}

// Who was playing last, signed in and as a guest.
function loadActive(owner) {
  return (readJson(ACTIVE_PLAYER_KEY) || {})[owner] || null;
}

function saveActive(owner, id) {
  writeJson(ACTIVE_PLAYER_KEY, { ...(readJson(ACTIVE_PLAYER_KEY) || {}), [owner]: id });
}

function loadProgress() {
  loadGuestPlayers(); // moves the older, phone-wide progress to a player first
  return readJson(PROGRESS_KEY) || {};
}

function saveProgress(data) {
  writeJson(PROGRESS_KEY, data);
}

// A guest player worth asking about when signing in: anything but the
// untouched "Player 1" the app starts with.
function isUntouchedStarter(player, progress) {
  return player.name === 'Player 1' && !Object.keys(progress[player.id] || {}).length;
}

// `playing` (from a logo tap) makes the P, o, p hop one after another.
function LogoWord({ hidden, playing = 0 }) {
  return (
    <span className={`logo-word${hidden ? ' logo-word-hidden' : ''}`} aria-hidden={hidden || undefined}>
      <span className="ink">Math</span>
      <span key={playing} className={playing ? 'logo-word-play' : undefined}>
        <span className="pop-blue">P</span>
        <span className="pop-purple">o</span>
        <span className="pop-green">p</span>
      </span>
    </span>
  );
}

// On a narrow phone the header can't fit the logo word, the player pill and
// the account button in one row; then the word is hidden and just the app
// icon shows (same as PitchPop).
function useCompactLogo(rowRef) {
  const [compact, setCompact] = useState(false);
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return undefined;
    const check = () => {
      const left = row.querySelector('.brand-left');
      const right = row.querySelector('.brand-actions');
      const word = row.querySelector('.logo-word');
      if (!left || !right || !word) return;
      const wordWidth = word.getBoundingClientRect().width;
      const leftWithWord = word.classList.contains('logo-word-hidden')
        ? left.getBoundingClientRect().width + wordWidth
        : left.getBoundingClientRect().width;
      setCompact(leftWithWord + right.getBoundingClientRect().width + 12 > row.clientWidth);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(row);
    observer.observe(row.querySelector('.brand-actions'));
    observer.observe(row.querySelector('.logo-word'));
    return () => observer.disconnect();
  }, [rowRef]);
  return compact;
}

// `logoSignal` going up (the home greeting was tapped) plays the logo's
// animation too.
function AppHeader({ level, onBack, showBack, players, logoSignal = 0 }) {
  const rowRef = useRef(null);
  const compact = useCompactLogo(rowRef);
  const [logoPlaying, setLogoPlaying] = useState(0);
  // The language menu (a tap opens it, so a stray tap can't switch).
  const [langOpen, setLangOpen] = useState(false);
  useEffect(() => {
    if (!langOpen) return undefined;
    const close = () => setLangOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [langOpen]);
  useEffect(() => {
    if (logoSignal) setLogoPlaying((n) => n + 1);
  }, [logoSignal]);
  return (
    <>
      <div className="brand-row" ref={rowRef}>
        <div className="brand-left">
          {/* Tapping the logo plays its little animation and sound (and, away from
              the home page, also goes back home). */}
          <button
            className="logo-btn"
            aria-label={showBack ? 'Math Pop - back to home' : 'Math Pop'}
            onClick={() => {
              setLogoPlaying((n) => n + 1);
              playLogoSound();
              if (showBack) onBack();
            }}
          >
            <h1 className="logo">
              <LogoMark playing={logoPlaying} />
              <LogoWord hidden={compact} playing={logoPlaying} />
            </h1>
          </button>
        </div>
        <div className="brand-actions">
          <SoundOffButton />
          {/* The player's language, on every page: one tap switches between
              English and Japanese. */}
          {/* The player's language, on every page (like PitchPop's): a small
              EN / 日本語 pill that opens a menu. */}
          {players.lang && (
            <span className="lang-wrap" onPointerDown={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="lang-btn"
                aria-haspopup="menu"
                aria-expanded={langOpen}
                aria-label="Language"
                onClick={() => setLangOpen((o) => !o)}
              >
                {players.lang === 'ja' ? '日本語' : 'EN'}
              </button>
              {langOpen && (
                <span className="lang-menu" role="menu">
                  {[
                    ['en', 'English', 'English screens and voice'],
                    ['ja', '日本語', players.jaVoice ? "Toddler games and Pip's Closet in Japanese: screens and voice" : 'This device has no Japanese voice. Add one in Settings → Accessibility → Spoken Content → Voices.'],
                  ].map(([id, label, sub]) => (
                    <button
                      key={id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={players.lang === id}
                      disabled={id === 'ja' && !players.jaVoice}
                      className={`lang-item${players.lang === id ? ' lang-item-on' : ''}`}
                      onClick={() => {
                        players.onSetLang(id);
                        setLangOpen(false);
                      }}
                    >
                      <b>{label}</b>
                      <span>{sub}</span>
                    </button>
                  ))}
                </span>
              )}
            </span>
          )}
          {/* The session timer, on every page: the countdown while it runs
              (everyone sees it), and for the owner a tap opens the timer
              sheet (behind the parental gate) to start the next player's. */}
          {players.timer && (
            <button
              type="button"
              className={`hdr-timer${players.timer.left <= 120 ? ' hdr-timer-low' : ''}`}
              aria-label={Number.isFinite(players.timer.left) ? `Timer: ${clockText(players.timer.left)} left` : 'Set a timer'}
              onClick={players.timer.onOpen || undefined}
              disabled={!players.timer.onOpen}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
                <path d="M12 9.5v4.2l2.6 1.6M9.5 3h5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
              {Number.isFinite(players.timer.left) ? <span>{clockText(players.timer.left)}</span> : null}
            </button>
          )}
          <ProfileSwitcher
            profile={players.profile}
            profiles={players.profiles}
            onChange={players.onChange}
            onOpenSettings={players.onOpenPlayers}
          />
          <AccountButton user={players.user} onClick={players.onOpenAccount} />
        </div>
      </div>
      {showBack && (
        <div className="nav-row">
          <button className="back-link" onClick={onBack}>
            ← Back
          </button>
          {/* The grade is the player's, set on the home page or the Players
              screen; inside a game it's only shown. */}
        </div>
      )}
    </>
  );
}

// A Singapore-math number bond: the whole on top, its two parts below,
// joined by lines; the missing one shows "?".
function NumberBond({ whole, parts }) {
  const cell = (value, x, y, key) => (
    <g key={key}>
      <circle cx={x} cy={y} r="30" className={`bond-circle${value === '?' ? ' bond-circle-missing' : ''}`} />
      <text x={x} y={y + 11} className="bond-text">
        {value}
      </text>
    </g>
  );
  return (
    <svg className="number-bond" viewBox="0 0 220 170" role="img" aria-label={`Number bond: ${whole} is ${parts[0]} and ${parts[1]}`}>
      <line x1="110" y1="44" x2="52" y2="124" className="bond-line" />
      <line x1="110" y1="44" x2="168" y2="124" className="bond-line" />
      {cell(whole, 110, 40, 'w')}
      {cell(parts[0], 52, 128, 'l')}
      {cell(parts[1], 168, 128, 'r')}
    </svg>
  );
}

function ProgressDots({ current, total }) {
  const items = [];
  for (let i = 1; i <= total; i++) {
    items.push(<span key={`d${i}`} className={`progress-dot${i <= current ? ' progress-dot-filled' : ''}`} />);
    if (i < total) {
      items.push(<span key={`l${i}`} className={`progress-line${i < current ? ' progress-line-filled' : ''}`} />);
    }
  }
  return (
    <div className="progress-wrap">
      <div className="progress-dots">{items}</div>
      <span className="progress-count">
        {current} / {total}
      </span>
    </div>
  );
}

// The settings page's tabs: [id, name, owner only].
const SETTINGS_TABS = [
  ['players', 'Players & learning', false],
  ['family', 'Family', false],
  ['times', 'Play times', false],
  ['owner', 'Owner', true],
];

// The pictures on the home page's game tabs.
function TabIcon({ id }) {
  const p = { width: 22, height: 22, viewBox: '0 0 24 24', 'aria-hidden': true };
  const c = 'currentColor';
  if (id === 'all') return <svg {...p}><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill={c} /></svg>;
  if (id === 'popular') return <svg {...p}><path d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3-4.6-4.4 6.3-.8z" fill={c} /></svg>;
  if (id === 'speed') return <svg {...p}><path d="M13 2L5 13h6l-1 9 8-12h-6z" fill={c} /></svg>;
  if (id === 'puzzles') return <svg {...p}><path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4v-4a2 2 0 1 0 0-4z" fill={c} /></svg>;
  if (id === 'board') return <svg {...p}><path d="M12 3a3 3 0 0 1 2 5.2l2 5.8h-8l2-5.8A3 3 0 0 1 12 3zM7 15h10l1 3H6zM5 19h14v2H5z" fill={c} /></svg>;
  if (id === 'life') return <svg {...p}><path d="M3 9l2-5h14l2 5zM4 10h16v10H4zM9 13v7h6v-7z" fill={c} fillRule="evenodd" /></svg>;
  if (id === 'create') return <svg {...p}><path d="M14.5 3.5l6 6L11 19l-6 1 1-6zM4 21h7" stroke={c} strokeWidth="2.2" fill="none" strokeLinejoin="round" strokeLinecap="round" /></svg>;
  return <svg {...p}><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill={c} /></svg>;
}

export default function App() {
  // The website opened with ?coloring (from the iPhone app's "Print in
  // Safari") starts on the coloring pages.
  const [view, setView] = useState(() => (!IS_NATIVE && new URLSearchParams(window.location.search).has('coloring') ? 'coloring' : 'home'));
  // The section open on the 'section' screen (curriculum.js).
  const [sectionId, setSectionId] = useState(null);
  const [returnView, setReturnView] = useState('home');
  const [progress, setProgress] = useState(loadProgress);
  // The days MathPop is used on this phone, for when to ask for a rating.
  useEffect(noteDayUsed, []);
  // Progress from another phone of the family (familySync.js).
  useEffect(() => {
    const reload = () => setProgress(loadProgress());
    window.addEventListener('mathpop-family-synced', reload);
    return () => window.removeEventListener('mathpop-family-synced', reload);
  }, []);

  // ---------- Players and the family account (same as PitchPop) ----------
  // Signed in on this device before: open with the account's players (the
  // copy kept here), checked with the account below.
  const [cloudUser, setCloudUser] = useState(rememberedAccount);
  const [profileOwner, setProfileOwner] = useState(() => (rememberedAccount() && loadAccountPlayers() ? 'account' : 'guest'));
  const [profiles, setProfiles] = useState(() => (profileOwner === 'account' ? loadAccountPlayers() : loadGuestPlayers()));
  const [profile, setProfile] = useState(() => {
    const active = loadActive(profileOwner);
    return profiles.some((p) => p.id === active) ? active : profiles[0].id;
  });
  // Edits on the Players screen stay in this draft until "Save".
  const [draftProfiles, setDraftProfiles] = useState(profiles);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  // After signing in with guest players on this device: who to offer to move
  // into the account, and the account's players meanwhile.
  const [guestMove, setGuestMove] = useState(null);
  const currentProfile = profiles.find((p) => p.id === profile) || profiles[0];
  // For the owner's timeline of each family (cloud.js logActivity).
  setActivityWho(cloudUser?.id, profile);
  useEffect(() => {
    if (view && view !== 'home') logActivity({ kind: 'screen', what: view });
  }, [view, profile]);
  // Each player plays at their own grade.
  // The grade a player was set up with only picks where Daily Math starts;
  // after that the games follow the sheets (the player's Daily Math step).
  const profileGrade = gradeInfo(currentProfile.grade).id;
  const level = gradeOfStep(dailyFor(currentProfile.id, profileGrade).step);
  // The player's own name turns up in word problems, and MathPop calls
  // them by it.
  setStoryPlayer(currentProfile.name);

  useEffect(() => {
    savePlayers(profiles, profileOwner);
  }, [profiles, profileOwner]);

  // Anonymous usage stats (stats.js): the app was opened.
  useEffect(() => {
    statAppOpened();
  }, []);
  // The stats page is only for the accounts allowed to see it.
  // The owner (cloud.js ownerStatus): remembered on this device, so the
  // owner-only tools (like the play timer) work offline too.
  const [statsViewer, setStatsViewer] = useState(() => readJson(OWNER_DEVICE_KEY) === true);

  // Roughly where this family plays from (time zone and region), for the
  // owner's per-family stats.
  useEffect(() => {
    if (!cloudUser?.id) return;
    const platform = !IS_NATIVE ? 'web' : Math.min(window.screen.width, window.screen.height) >= 600 ? 'ipad' : 'iphone';
    const version = IS_NATIVE
      ? CapacitorApp.getInfo().then((i) => `${i.version} (${i.build})`).catch(() => null)
      : Promise.resolve(null);
    version.then((v) => saveFamilyPlace(cloudUser.id, platform, v));
  }, [cloudUser?.id]);
  const [shareNote, setShareNote] = useState('');

  // The parental gate (ParentGate.jsx): a grown-up check only right before
  // buying or leaving the app, nowhere else. `then` runs once it's passed.
  const [gate, setGate] = useState(null);
  // The owner's account skips it (App Store reviewers and other families
  // still get it: Apple's Kids category asks for it).
  const withGate = (then) => (statsViewer ? then() : setGate(() => then));
  // Play time (playTime.js): today's minutes left for this player. When they
  // run out, a game in progress may finish (up to 3 minutes more), then the
  // Time's up screen closes the app for today; a grown-up can add time.
  const timeLeft = usePlayClock(currentProfile.id);
  const [timeZeroAt, setTimeZeroAt] = useState(null);
  const [gameEndAt, setGameEndAt] = useState(0);
  const [timeWarn, setTimeWarn] = useState(false);
  const [, setGraceTick] = useState(0);
  useEffect(() => {
    if (timeLeft <= 0 && !timeZeroAt) setTimeZeroAt(Date.now());
    if (timeLeft > 0 && timeZeroAt) setTimeZeroAt(null);
    if (timeLeft > 0 && timeLeft <= 120 && timeLeft > 117 && !timeWarn) {
      setTimeWarn(true);
      speak(langFor(currentProfile.id) === 'ja' ? 'あと 2ふん だよ！' : 'Two minutes left!');
      setTimeout(() => setTimeWarn(false), 6000);
    }
    if (timeZeroAt) setGraceTick((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);
  // An earn timer's sheet: the sheet stays open while time is up.
  // "Go to the main page" on the time's-up card: the main page, settings and
  // the sheets stay open; games and rounds show the card again.
  const [upHome, setUpHome] = useState(false);
  useEffect(() => {
    if (timeLeft > 0 && upHome) setUpHome(false);
  }, [timeLeft, upHome]);
  const playView = ['game', 'games', 'madminute', 'question', 'feedback', 'complete', 'review'].includes(view);
  const sheetOpen = view === 'daily' && earning() && dailyLeft(currentProfile.id) > 0;
  const timeUp = earning()
    ? false
    : upHome
    ? timeLeft <= 0 && playView
    : timeLeft <= 0 && !sheetOpen && (view !== 'game' || gameEndAt > (timeZeroAt || Infinity) || Date.now() - (timeZeroAt || Date.now()) > 180000);
  // Timer and play-time controls open straight away (no grown-up check);
  // the check stays only for buying, sharing and links (Apple requires it).
  const addTime = (id) => addMinutes(id, 15);
  const [timerSheet, setTimerSheet] = useState(false);
  const [statsApp, setStatsApp] = useState('mathpop');
  const [earnedNote, setEarnedNote] = useState(0);
  // The settings page's tab, remembered on this device.
  const [settingsTab, setSettingsTab] = useState(() => {
    try {
      const t = localStorage.getItem('mathpop-settings-tab-v1');
      return SETTINGS_TABS.some((x) => x[0] === t) ? t : 'players'; // (the old Learning tab is now in Players)
    } catch {
      return 'players';
    }
  });
  // An owner-only tab when this isn't the owner: Players.
  const activeSettingsTab = SETTINGS_TABS.some(([id, , owner]) => id === settingsTab && (statsViewer || !owner)) ? settingsTab : 'players';
  function pickSettingsTab(id) {
    setSettingsTab(id);
    try {
      localStorage.setItem('mathpop-settings-tab-v1', id);
    } catch {
      /* private mode */
    }
  }
  // Game lock (gameLock.js): set by the owner for each player. Locked
  // games show the Daily Math sheets instead.
  useLocks();
  const lockMode = lockFor(currentProfile.id);
  // The math-sheet timer ran out: the games are locked until a sheet is done
  // (a game being played gets a little time to finish first).
  // Pip's Island counts as a game (locks and game time), though it's on the
  // home card, not in the games list.
  const inGame = view === 'game' || view === 'island';
  const timerLocked = timeLeft <= 0 && earning() && (!inGame || gameEndAt > (timeZeroAt || Infinity) || Date.now() - (timeZeroAt || Date.now()) > 180000);
  // Sheets first: each finished math sheet gives game time (5 minutes
  // unless a grown-up changes it), counting down in the header while a game
  // is played. When it runs out, the game being played may finish (up to 3
  // minutes more), then the games wait for the next sheet.
  // A grown-up's secret code (secretUnlock.js) unlocks every game until midnight.
  const secretUnlocked = useSecretUnlock();
  const gameLeft = useGameClock(currentProfile.id, lockMode === 'sheets' && inGame && !secretUnlocked);
  const [gameZeroAt, setGameZeroAt] = useState(null);
  const [, setGameGraceTick] = useState(0);
  useEffect(() => {
    if (secretUnlocked) return undefined;
    if (gameLeft <= 0 && inGame && !gameZeroAt) {
      setGameZeroAt(Date.now());
      speak("Game time's up! Finish this game, then do a math sheet for more.");
      const t = setTimeout(() => setGameGraceTick((n) => n + 1), 180500);
      return () => clearTimeout(t);
    }
    if (gameLeft > 0 && gameZeroAt) setGameZeroAt(null);
    if (lockMode === 'sheets' && inGame && gameLeft === 60) speak('One minute of games left!');
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameLeft]);
  const inGrace = inGame && gameZeroAt && gameEndAt < gameZeroAt && Date.now() - gameZeroAt < 180000;
  const sheetLocked = lockMode === 'locked' || (lockMode === 'sheets' && gameLeft <= 0 && !inGrace);
  const gamesLocked = !secretUnlocked && (sheetLocked || timerLocked);
  const lockShown = sheetLocked ? lockMode : 'timer';
  // The home page's game tab (GAME_TABS), remembered on this device.
  const [homeTab, setHomeTab] = useState(() => {
    try {
      // v2: everyone starts on All games (v1 remembered Popular first).
      const t = localStorage.getItem('mathpop-home-tab-v2');
      return GAME_TABS.some((x) => x[0] === t) ? t : 'all';
    } catch {
      return 'all';
    }
  });
  // The real most played games (all players), kept on the phone between
  // visits; the top three get the MOST POPULAR badge, the Popular tab shows six.
  const [popTop, setPopTop] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem('mathpop-popular-v1'));
      return Array.isArray(v) && v.length ? v : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    loadPopularGames(6).then((v) => {
      if (!v || !v.length) return;
      setPopTop(v);
      try {
        localStorage.setItem('mathpop-popular-v1', JSON.stringify(v));
      } catch {
        /* private mode */
      }
    });
  }, []);
  const popular = (popTop || POPULAR).slice(0, 3);
  const baseTab = GAME_TABS.find((x) => x[0] === homeTab) || GAME_TABS[0];
  const tabInfo = baseTab[0] === 'popular' && popTop ? [baseTab[0], baseTab[1], popTop, baseTab[3]] : baseTab;
  const inTab = (id) => !tabInfo[2] || tabInfo[2].includes(id);
  const tabOrder = (id) => (tabInfo[2] ? tabInfo[2].indexOf(id) : popular.includes(id) ? popular.indexOf(id) - 10 : NEW_GAMES.includes(id) ? -1 : undefined);
  function pickTab(t) {
    setHomeTab(t[0]);
    playStickerPick();
    speak(t[3]);
    try {
      localStorage.setItem('mathpop-home-tab-v2', t[0]);
    } catch {
      /* private mode */
    }
  }
  // Daily Math: a new key for each sheet.
  const [dailyRun, setDailyRun] = useState(0);
  const openTimer = () => setTimerSheet(true);
  const openOutsideGated = (url) => withGate(() => openOutside(url));

  function rateApp() {
    withGate(() => rateNow(openOutside));
  }

  function shareWeek(text) {
    shareWeekNow(text);
  }
  async function shareWeekNow(text) {
    try {
      if (navigator.share) {
        await navigator.share({ text, url: APP_STORE_URL });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${APP_STORE_URL}`);
      setShareNote('Copied! Paste it into a message.');
    } catch {
      /* closed the share sheet */
    }
  }

  // MathPop Plus (plus.js): whether this family has it, and why.
  const [realPlusStatus, setPlusStatus] = useState(cachedPlus);
  // The owner only: see MathPop the way a family without Plus does (no
  // trial), switched in Settings → Owner. Nothing about the account
  // changes; it's just how this device shows MathPop.
  const [previewFree, setPreviewFree] = useState(() => readJson(PREVIEW_FREE_KEY) === true);
  const viewingFree = statsViewer && previewFree;
  // Viewing as a family (Families → View as): their plan, not this phone's.
  const plusStatus = viewingFree ? { plus: false, why: null, trialOver: true } : viewedPlus() || realPlusStatus;
  const changePreviewFree = (on) => {
    setPreviewFree(on);
    writeJson(PREVIEW_FREE_KEY, on);
  };
  // Without MathPop Plus, each day: one math sheet and one game (and a
  // sheet already started can be finished). Past that, the Plus offer
  // (PlusOffer.jsx) for a grown-up: Apple's 7-day free trial.
  const [plusOffer, setPlusOffer] = useState(null);
  const freeTier = !plusStatus.plus;
  // Pip's Island from the home card. With sheets first and no game time
  // left, a small pop-up says to do a sheet (instead of the locked page).
  const [islandPop, setIslandPop] = useState(false);
  // Pip's Closet opened from Pip's Island: Back goes back to the island.
  const [closetFromIsland, setClosetFromIsland] = useState(false);
  const openIsland = () => {
    if (gamesLocked && lockMode === 'sheets') {
      setIslandPop(true);
      speak(`Do a math sheet first, then build on your island for ${minutesPerSheet()} minutes!`);
      return;
    }
    // Without Plus: one visit to the island a day for each child.
    if (freeTier) {
      if (!freeIslandLeft(currentProfile.id)) {
        setPlusOffer('island');
        return;
      }
      spendFreeIsland(currentProfile.id);
    }
    setView('island');
  };
  const startSheet = () => {
    const d = dailyFor(currentProfile.id, profileGrade);
    if (freeTier && d.done >= SHEETS_A_DAY && !savedSheet(d)) {
      setPlusOffer('sheet');
      return;
    }
    unlockAudio();
    setDailyRun((n) => n + 1);
    setView('daily');
  };
  function openGame(id) {
    if (freeTier && !freeGameLeft(currentProfile.id)) {
      setPlusOffer('game');
      return;
    }
    unlockAudio();
    setGameId(id);
    setView('game');
  }
  // After a child's first sheet of the day, once a day: the offer, on the
  // home page.
  const OFFER_KEY = 'mathpop-plus-offer-v1';
  const [offerDue, setOfferDue] = useState(false);
  function offerLater() {
    setPlusOffer(null);
    setOfferDue(false);
    writeJson(OFFER_KEY, dayKey());
  }
  useEffect(() => {
    let live = true;
    refreshPlus(cloudUser).then((s) => live && setPlusStatus(s));
    return () => {
      live = false;
    };
  }, [cloudUser]);
  // Apple's free week of Plus: a reminder two days before it ends (set
  // when the free week started; kept up to date here), gone once it's over
  // or turned off. In its last two days, a note on the home page too.
  const trialEnds = realPlusStatus.appleTrialEnds || null;
  useEffect(() => {
    if (trialEnds) remindBeforeTrialEnds(trialEnds);
    else cancelTrialReminder();
  }, [trialEnds]);
  const TRIAL_NOTE_KEY = 'mathpop-trial-note-v1';
  const [trialNoteHidden, setTrialNoteHidden] = useState(() => readJson(TRIAL_NOTE_KEY, null) === dayKey());
  const trialDays = freeWeekDaysLeft(realPlusStatus);
  const showTrialNote = trialDays > 0 && trialDays <= 2 && !trialNoteHidden && !viewingFree;
  // The player whose full report is open.
  const [reportFor, setReportFor] = useState(null);

  const [plusBack, setPlusBack] = useState('players');
  // Where Back goes from "What the games teach".
  const [guideBack, setGuideBack] = useState('home');
  // MathPop Plus opens freely; only the Buy buttons in it ask for the
  // parental gate (Apple's Kids category needs it before a purchase).
  function openPlus(back = 'players') {
    setPlusBack(typeof back === 'string' ? back : 'players');
    setView('plus');
  }

  function openReport(player) {
    if (!plusStatus.plus) return openPlus();
    setReportFor(player);
    setView('report');
    rateSoon(4000);
  }

  // The first time MathPop opens (a guest with only the untouched
  // "Player 1"): ask who's playing and their grade.
  const [welcomeDone, setWelcomeDone] = useState(() => Boolean(readJson(WELCOME_KEY)));
  const showWelcome =
    !welcomeDone && view === 'home' && profileOwner === 'guest' && profiles.length === 1 && isUntouchedStarter(profiles[0], progress);

  // Without a family account: the sign-up card for a grown-up
  // (SignupCard.jsx), once the family has tried MathPop (below).
  const [accountMode, setAccountMode] = useState('sign-in');
  // In the free trial, the card says the trial goes on in the account.
  const trialOffer = !plusStatus.plus;
  // A finished round also counts as trying MathPop (and families who
  // already went through the welcome card are asked straight away).
  const [playedOnce, setPlayedOnce] = useState(() => Boolean(readJson(PLAYED_KEY) || readJson(WELCOME_KEY)));
  // A family account is required (like PitchPop): a new family tries one
  // Daily Math sheet and a game (or two games, or a round) first, then a
  // grown-up signs up or signs in to keep playing. Offline, kids can play
  // for now (signing up needs the internet); it asks again once back online.
  const [tried, setTried] = useState(() => readJson(TRIED_KEY) || {});
  function markTried(kind) {
    setTried((t) => {
      const next = { ...t, [kind]: kind === 'games' ? (t.games || 0) + 1 : true };
      writeJson(TRIED_KEY, next);
      return next;
    });
  }
  const triedEnough = playedOnce || (tried.sheet && tried.games >= 1) || tried.games >= 2;
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  const [offlinePlay, setOfflinePlay] = useState(false);
  useEffect(() => {
    const on = () => {
      setOnline(true);
      setOfflinePlay(false);
    };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  // Only between screens (home, or a game's or sheet's end), never in the
  // middle of a sheet or game; the account screen itself and the parental
  // gate stay reachable.
  const showSignup = !cloudUser && triedEnough && !offlinePlay && !gate && ['home', 'games', 'plus', 'players', 'stats', 'playerStats', 'guide', 'closet'].includes(view);
  // In the free trial's last two days, once a day on the home page: what
  // each child did this week, for a grown-up deciding whether to keep
  // MathPop (TrialRecap.jsx). Only once a child has finished a round, and
  // never on top of the sign-up or welcome cards.
  const [recapSeen, setRecapSeen] = useState(() => readJson(RECAP_SEEN_KEY));
  const showRecap =
    plusStatus.why === 'trial' &&
    trialDaysLeft(plusStatus) <= 2 &&
    view === 'home' &&
    !showSignup &&
    !showWelcome &&
    recapSeen !== dayKey() &&
    profiles.some((p) => weekSummary(p.id).rounds > 0);
  function recapDone() {
    writeJson(RECAP_SEEN_KEY, dayKey());
    setRecapSeen(dayKey());
  }
  // Signing in or up opens the account screen straight away (no
  // check first: the email and password are the grown-up’s own).
  function signupOpen(mode) {
    setAccountMode(mode);
    setView('account');
  }

  // The welcome card's age buttons: set the grade (and the name, if given)
  // and go straight into a game for that age (the effect below starts it
  // once the grade has changed).
  const [startAfterWelcome, setStartAfterWelcome] = useState(null);
  // Signed in to a family account whose only player is still "Player 1":
  // ask the player's name and about what grade (PlayerSetupCard.jsx).
  const needsPlayerSetup =
    profileOwner === 'account' && !!cloudUser && profiles.length === 1 && /^Player \d+$/.test(profiles[0].name) && !guestMove && view === 'home';
  function finishPlayerSetup(name, grade, lock = 'open') {
    const p = profiles[0];
    setLock(p.id, lock);
    const next = { ...p, name, grade };
    setProfiles((prev) => prev.map((x) => (x.id === p.id ? next : x)));
    saveCloudProfile(next);
    startAtGrade(p.id, grade);
    speak(`Hi ${name}! Let's pop some math!`);
  }
  function finishWelcome(name, grade) {
    if (grade) {
      setProfiles((prev) => prev.map((p, i) => (i === 0 ? { ...p, grade, ...(name ? { name } : {}) } : p)));
      setStartAfterWelcome(grade);
    }
    writeJson(WELCOME_KEY, true);
    setWelcomeDone(true);
  }

  // On Android (Chrome), the website can be installed as an app: the
  // browser offers it (beforeinstallprompt) and the home page shows an
  // Install button until it's installed.
  const [installPrompt, setInstallPrompt] = useState(null);
  useEffect(() => {
    if (IS_NATIVE) return undefined;
    const offer = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const done = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', offer);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('beforeinstallprompt', offer);
      window.removeEventListener('appinstalled', done);
    };
  }, []);
  async function installApp() {
    if (!installPrompt) return;
    installPrompt.prompt();
    try {
      await installPrompt.userChoice;
    } catch {
      /* dismissed */
    }
    setInstallPrompt(null);
  }

  // Goes up each time the home greeting is tapped (its animation).
  const [heroPlaying, setHeroPlaying] = useState(0);
  // Mad Minute: goes up to start a fresh minute.
  const [madKey, setMadKey] = useState(0);
  // Games (Games.jsx): the one being played.
  const [gameId, setGameId] = useState(null);
  // Pip's Closet (pipCloset.js): the home page redraws when stickers or outfits change.
  const [, setClosetTick] = useState(0);
  useEffect(() => {
    const update = () => setClosetTick((n) => n + 1);
    window.addEventListener('mathpop-closet-changed', update);
    return () => window.removeEventListener('mathpop-closet-changed', update);
  }, []);
  // Which tap-and-hear board is open (TapBoards.jsx).
  const [tapBoard, setTapBoard] = useState('shapes');
  useEffect(() => {
    let live = true;
    if (cloudUser)
      ownerStatus().then((ok) => {
        if (!live || ok === null) return;
        writeJson(OWNER_DEVICE_KEY, ok);
        setStatsViewer(ok);
      });
    else setStatsViewer(readJson(OWNER_DEVICE_KEY) === true);
    return () => {
      live = false;
    };
  }, [cloudUser]);
  useEffect(() => {
    saveActive(profileOwner, profile);
  }, [profile, profileOwner]);

  // The account's players, plus any made on this phone that never reached
  // the account (for example while its player list couldn't be saved):
  // those are sent up now. The players this phone has seen in the account
  // are remembered, so one removed on another phone isn't brought back.
  function withUnsyncedPlayers(cloudList) {
    const seen = new Set(readJson(SEEN_PLAYERS_KEY) || []);
    const inCloud = new Set(cloudList.map((p) => p.id));
    const missing = (loadAccountPlayers() || []).filter(
      (p) => !inCloud.has(p.id) && !seen.has(p.id) && !isUntouchedStarter(p, progress),
    );
    missing.forEach(saveCloudProfile);
    let merged = [...cloudList, ...missing];
    // A brand-new "Player 1" another phone made while it couldn't see this
    // phone's players isn't needed once they're there.
    if (missing.length) {
      const starters = merged.filter((p) => isUntouchedStarter(p, progress));
      if (starters.length < merged.length) {
        starters.forEach((p) => deleteCloudProfile(p.id));
        merged = merged.filter((p) => !starters.includes(p));
      }
    }
    writeJson(SEEN_PLAYERS_KEY, [...new Set([...seen, ...inCloud])]);
    return merged;
  }

  // Switches between the guest and account player lists, keeping whoever
  // is playing if they're in the new list.
  function showProfiles(list, owner) {
    setProfiles(list);
    setDraftProfiles(list);
    setProfileOwner(owner);
    setProfile((current) => {
      if (list.some((p) => p.id === current)) return current;
      const active = loadActive(owner);
      return list.some((p) => p.id === active) ? active : list[0].id;
    });
  }

  // Signed in: check with the account, and show its latest players (the
  // copy on this device if it can't be reached). Bumped on every sign-in
  // and sign-out so a slow check can't undo them.
  const authEpoch = useRef(0);
  useEffect(() => {
    let cancelled = false;
    const epoch = authEpoch.current;
    const remembered = rememberedAccount();
    Promise.all([getUser(), loadCloudProfiles()])
      .then(([user, cloudProfiles]) => {
        if (cancelled || epoch !== authEpoch.current) return;
        if (!user) {
          if (remembered) {
            setCloudUser(null);
            showProfiles(loadGuestPlayers(), 'guest');
          }
          return;
        }
        setCloudUser(user);
        const players = cloudProfiles ? withUnsyncedPlayers(cloudProfiles) : null;
        if (players?.length) showProfiles(players, 'account');
        else {
          const cached = loadAccountPlayers();
          if (cached) showProfiles(cached, 'account');
        }
      })
      .catch((err) => console.error('MathPop is using the players saved on this device', err));
    return () => {
      cancelled = true;
    };
  }, []);

  // Back online (or back to the app): send changes made offline and show
  // the account's latest players - unless they're being edited.
  const viewRef = useRef(view);
  viewRef.current = view;
  useEffect(() => {
    if (!cloudUser) return undefined;
    let busy = false;
    const reconnect = async () => {
      if (busy || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
      busy = true;
      const epoch = authEpoch.current;
      const cloudProfiles = await loadCloudProfiles();
      busy = false;
      if (!cloudProfiles || viewRef.current === 'players' || epoch !== authEpoch.current) return;
      const players = withUnsyncedPlayers(cloudProfiles);
      if (players.length) showProfiles(players, 'account');
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') reconnect();
    };
    window.addEventListener('online', reconnect);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', reconnect);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [cloudUser]);

  // A "reset your password" email link: straight to choosing a new one.
  useEffect(
    () =>
      onAuthEvent((event) => {
        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecovery(true);
          setView('account');
        }
      }),
    [],
  );

  // In the iPhone app: an account email's link, handed over by the
  // website (appLink.js), signs the family in here.
  const handleSignedInRef = useRef(null);
  handleSignedInRef.current = (user) => handleSignedIn(user);
  useEffect(
    () =>
      listenForAppLinks(async ({ accessToken, refreshToken, recovery }) => {
        const user = await signInFromLink(accessToken, refreshToken);
        if (!user) return;
        if (recovery) {
          authEpoch.current += 1;
          setCloudUser(user);
          setPasswordRecovery(true);
          setView('account');
        } else {
          handleSignedInRef.current(user);
        }
      }),
    [],
  );

  function starterPlayer() {
    return { id: newPlayerId('Player 1'), name: 'Player 1', grade: DEFAULT_GRADE };
  }

  async function handleSignedIn(user) {
    authEpoch.current += 1;
    setCloudUser(user);
    if (!user) {
      showProfiles(loadGuestPlayers(), 'guest');
      return;
    }
    const fromCloud = await loadCloudProfiles();
    const cloudProfiles = (fromCloud && withUnsyncedPlayers(fromCloud)) || loadAccountPlayers() || [];
    // Guest players on this device (other than the untouched starter):
    // offer to move them into the account.
    const guests = loadGuestPlayers().filter((p) => !isUntouchedStarter(p, progress));
    let list = cloudProfiles;
    if (!list.length && !guests.length) {
      list = [starterPlayer()];
      list.forEach(saveCloudProfile);
    }
    showProfiles(list.length ? list : loadGuestPlayers(), list.length ? 'account' : 'guest');
    if (guests.length) setGuestMove({ guests, account: list });
    setView((v) => (v === 'account' ? 'home' : v));
  }

  // "Move them": the guest players join the account (with their progress,
  // which is kept per player), and this device's guest list starts over.
  function moveGuestPlayers() {
    const { guests, account } = guestMove;
    const ids = new Set(account.map((p) => p.id));
    const merged = [...account, ...guests.filter((p) => !ids.has(p.id))];
    guests.forEach(saveCloudProfile);
    try {
      localStorage.removeItem(GUEST_PLAYERS_KEY);
    } catch {
      /* ignore */
    }
    showProfiles(merged, 'account');
    setGuestMove(null);
  }

  // "Not now": the guest players stay on this device (back when signed out).
  function keepGuestPlayers() {
    if (!guestMove.account.length) {
      const list = [starterPlayer()];
      list.forEach(saveCloudProfile);
      showProfiles(list, 'account');
    }
    setGuestMove(null);
  }

  // Deleting the account: its players are gone; the guest players on this
  // device remain.
  function handleAccountDeleted() {
    authEpoch.current += 1;
    try {
      localStorage.removeItem(ACCOUNT_PLAYERS_KEY);
      localStorage.removeItem(SEEN_PLAYERS_KEY);
    } catch {
      /* ignore */
    }
    setCloudUser(null);
    showProfiles(loadGuestPlayers(), 'guest');
  }

  function changeProfile(id) {
    // Picking a player says hi to them ("Hi, Melody!"), in Japanese for a
    // player who plays in Japanese.
    const player = id !== profile && profiles.find((p) => p.id === id);
    if (player) {
      const name = (player.name || '').trim();
      if (langFor(id) === 'ja') speakInLanguage(name ? `こんにちは、${name}!` : 'こんにちは!', 'ja-JP');
      else speak(name ? `Hi, ${name}!` : 'Hi!');
    }
    setProfile(id);
    // A round in progress was built for the other player's grade.
    setView((v) => (['question', 'feedback', 'complete', 'review'].includes(v) ? 'home' : v));
  }

  // How each player answers (write, pick or type), switched right on the
  // Daily Math sheet. Kept with the family account (familySync), per player;
  // older versions kept it in this device's settings.
  const [, setAnswerTick] = useState(0);
  useEffect(() => {
    const again = () => setAnswerTick((t) => t + 1);
    window.addEventListener('mathpop-family-synced', again);
    return () => window.removeEventListener('mathpop-family-synced', again);
  }, []);
  const answerFor = (id) => readJson(ANSWER_KEY)?.[id] || settings.answerBy?.[id] || settings.inputMethod || 'type';
  function setAnswerFor(id, mode) {
    writeJson(ANSWER_KEY, { ...(readJson(ANSWER_KEY) || {}), [id]: mode });
    setAnswerTick((t) => t + 1);
    window.dispatchEvent(new Event('mathpop-sync-soon'));
  }
  // And the language they play in (English, or Japanese for Pre-K).
  // Japanese only when this device has a Japanese voice to say it (without
  // one, iOS reads Japanese text with its English voice, which is gibberish).
  const [jaVoice, setJaVoice] = useState(true);
  useEffect(() => {
    languagesWithVoices(['ja-JP']).then((l) => setJaVoice(l.length > 0));
  }, []);
  const langFor = (id) => (settings.langBy?.[id] === 'ja' && jaVoice ? 'ja' : 'en');
  // The header's language menu: sets the current player's language (kept
  // with the rest of the settings).
  function setLang(next) {
    const id = currentProfile.id;
    setSettings((prev) => {
      const updated = { ...prev, langBy: { ...prev.langBy, [id]: next } };
      saveSettings(updated);
      return updated;
    });
  }

  function openPlayers() {
    setDraftProfiles(profiles.map((p) => ({ ...p, answerBy: answerFor(p.id), lang: langFor(p.id) })));
    setView('players');
  }

  function openAccount() {
    setAccountMode('sign-in');
    setView('account');
  }

  function updateDraftProfile(id, changes) {
    setDraftProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, ...changes } : p)));
  }

  function addPlayer(rawName) {
    const name = rawName.trim();
    if (!name) return;
    setDraftProfiles((prev) => [...prev, { id: newPlayerId(name), name, grade: currentProfile.grade || DEFAULT_GRADE }]);
  }

  function removePlayer(id) {
    const target = draftProfiles.find((p) => p.id === id);
    if (!target || draftProfiles.length === 1) return;
    if (
      window.confirm(`Are you sure you want to remove ${target.name}?`) &&
      window.confirm(`Are you really sure? ${target.name}'s grade and progress will be deleted.`)
    ) {
      setDraftProfiles((prev) => prev.filter((p) => p.id !== id));
    }
  }

  // Players & learning saves each change as it's made (PlayersSettings):
  // the new list of players, kept on the device and with the account.
  function commitPlayers(list) {
    const cleaned = list.map(({ answerBy: _a, lang: _l, ...p }) => ({ ...p, name: p.name.trim() || 'Player' }));
    const keptIds = new Set(cleaned.map((p) => p.id));
    if (profileOwner === 'account') {
      cleaned.forEach(saveCloudProfile);
      profiles.filter((p) => !keptIds.has(p.id)).forEach((p) => deleteCloudProfile(p.id));
    }
    setProfiles(cleaned);
    setDraftProfiles(cleaned);
    if (!keptIds.has(profile)) setProfile(cleaned[0].id);
  }
  const renamePlayer = (id, name) => commitPlayers(profiles.map((p) => (p.id === id ? { ...p, name } : p)));
  const addChild = (name) => profiles.length < MAX_CHILDREN && commitPlayers([...profiles, { id: newPlayerId(name), name, grade: currentProfile.grade || DEFAULT_GRADE }]);
  function removeChild(id) {
    const target = profiles.find((p) => p.id === id);
    if (!target || profiles.length === 1) return false;
    if (!window.confirm(`Remove ${target.name}? Their level and progress will be deleted.`)) return false;
    if (!window.confirm(`Are you really sure? This can't be undone.`)) return false;
    commitPlayers(profiles.filter((p) => p.id !== id));
    return true;
  }

  function savePlayersScreen() {
    const answerBy = { ...settings.answerBy };
    const langBy = { ...settings.langBy };
    draftProfiles.forEach((p) => {
      answerBy[p.id] = p.answerBy;
      langBy[p.id] = p.lang;
    });
    const newSettings = { ...settings, answerBy, langBy };
    setSettings(newSettings);
    saveSettings(newSettings);
    const cleaned = draftProfiles.map(({ answerBy: _a, lang: _l, ...p }) => ({ ...p, name: p.name.trim() || 'Player' }));
    const keptIds = new Set(cleaned.map((p) => p.id));
    if (profileOwner === 'account') {
      cleaned.forEach(saveCloudProfile);
      profiles.filter((p) => !keptIds.has(p.id)).forEach((p) => deleteCloudProfile(p.id));
    }
    setProfiles(cleaned);
    setDraftProfiles(cleaned);
    if (!keptIds.has(profile)) setProfile(cleaned[0].id);
    setView('home');
  }

  const headerPlayers = {
    profile: currentProfile.id,
    profiles,
    user: cloudUser,
    onChange: changeProfile,
    onOpenPlayers: openPlayers,
    onOpenAccount: openAccount,
    // Sheets first: the game time left, counting down while a game is played.
    timer: lockMode === 'sheets' && gameLeft > 0 ? { left: gameLeft } : null,
  };
  // The loading screen shown as the app opens, while the fonts and the
  // handwriting reader get ready. At least OPENING_MIN_MS so it doesn't
  // just flicker, and at most OPENING_MAX_MS (e.g. on a slow connection).
  const [opening, setOpening] = useState(true);
  useEffect(() => {
    const started = performance.now();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setOpening(false);
    };
    const cap = setTimeout(finish, OPENING_MAX_MS);
    let wait;
    Promise.all([document.fonts?.ready, loadDigitModel()].map((p) => Promise.resolve(p).catch(() => {}))).then(() => {
      wait = setTimeout(finish, Math.max(0, OPENING_MIN_MS - (performance.now() - started)));
    });
    return () => {
      clearTimeout(cap);
      clearTimeout(wait);
    };
  }, []);
  const [settings, setSettings] = useState(loadSettings);
  // The header's language button (needs the settings, so added here).
  headerPlayers.lang = langFor(currentProfile.id);
  headerPlayers.onSetLang = setLang;
  headerPlayers.jaVoice = jaVoice;
  const playerProgress = progress[currentProfile.id] || {};
  const levelStats = playerProgress[level] || { total: 0, correct: 0 };

  const [operation, setOperation] = useState('multiply');
  // Time in each game or topic (screenTime.js), for the owner's timeline.
  useEffect(() => {
    screenStart(view === 'game' ? `game-${gameId}` : view === 'question' ? `topic-${operation}` : view);
  }, [view, profile, gameId, operation]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [problem, setProblem] = useState(null);
  // Print worksheet: the options panel, and the sheet being printed.
  const [printPanel, setPrintPanel] = useState(false);
  const [printCount, setPrintCount] = useState(10);
  const [printKey, setPrintKey] = useState(true);
  const [printSet, setPrintSet] = useState(null);
  // The coloring pages being printed (ColoringPages.jsx).
  const [coloringPrint, setColoringPrint] = useState(null);
  const [options, setOptions] = useState([]);
  const [answerCorrect, setAnswerCorrect] = useState(false);
  const [chosen, setChosen] = useState(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionResults, setSessionResults] = useState({});
  const [sessionLog, setSessionLog] = useState([]);
  const [firstAttempt, setFirstAttempt] = useState(true);
  // Toddler counting: every thing has been tapped and counted (ToddlerCount.jsx).
  const [countDone, setCountDone] = useState(false);
  // The help under an addition problem, open or not (closes on each new one).
  const [showHelp, setShowHelp] = useState(false);
  useEffect(() => setShowHelp(false), [problem]);
  // "Learn it first" (learnFirst.js): a new topic, or one got wrong twice in
  // a row, is explained before it's answered: 'new' | 'again' | null.
  const [teach, setTeach] = useState(null);

  const [exploreSession, setExploreSession] = useState(loadExploreSession);
  const [explorePlayed, setExplorePlayed] = useState(null);
  const [voiceQuality, setVoiceQuality] = useState('piper');

  useEffect(() => {
    prewarmVoices();
    getVoiceQuality().then(setVoiceQuality);

    // Mobile browsers only allow audio to start playing when it's tied to
    // a real tap. Speech is generated asynchronously, so by the time it's
    // ready the tap that triggered it may no longer count — priming a
    // silent clip on the very first tap anywhere unlocks audio for the
    // rest of the session.
    // Not in the iPhone app: it may play without a tap, and starting the
    // sound on any tap (opening the account, say) stopped other music, like
    // Spotify over CarPlay. There it starts with the first sound played.
    if (Capacitor.isNativePlatform()) return undefined;
    const unlock = () => {
      unlockAudio();
      document.removeEventListener('pointerdown', unlock);
    };
    document.addEventListener('pointerdown', unlock, { once: true });
    return () => document.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    if (view !== 'question' || !problem) return;
    // Not for the toddler games (they're shown, not explained) or a problem
    // already tried once.
    const kind = gradeInfo(level).id !== 'p' && !problem.toddler && firstAttempt ? teachKind(currentProfile.id, problem.op, playerProgress) : null;
    setTeach(kind);
    if (kind) {
      markTaught(currentProfile.id, problem.op);
      return;
    }
    if (problem.type !== 'sentence') speakProblem(problem);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, problem]);

  // Done learning (or skipped): now the question, read out as usual.
  function endTeach() {
    stopSpeaking();
    setTeach(null);
    if (problem && problem.type !== 'sentence') speakProblem(problem);
  }

  useEffect(() => {
    if (view === 'complete') speakResults(sessionCorrect, SESSION_ROUNDS, problem?.lang);
    if (view === 'complete' && !playedOnce) {
      writeJson(PLAYED_KEY, true);
      setPlayedOnce(true);
    }
  }, [view]);

  // The first game, picked on the welcome card: counting for toddlers, a
  // mix of the grade's problems for everyone else.
  useEffect(() => {
    if (!startAfterWelcome || gradeInfo(currentProfile.grade).id !== startAfterWelcome) return;
    setStartAfterWelcome(null);
    startOperation(startAfterWelcome === 'p' ? 'count' : 'random', 'home');
  }, [startAfterWelcome, currentProfile.grade]);

  // The daily reminder (reminder.js), set by a grown-up from the end of a round.
  const [reminder, setReminder] = useState(reminderState);
  // (iOS asks to allow notifications itself the first time.)
  function askReminder() {
    turnOnReminder(currentProfile.name, reminder.hour).then(setReminder);
  }
  function stopReminder() {
    turnOffReminder().then(setReminder);
  }

  function goHome() {
    // Whatever Pip was saying on the last screen stops.
    stopSpeaking();
    setView('home');
  }

  function sessionBack() {
    setView(returnView);
  }

  // ---------- Stickers (the same sticker book as PitchPop) ----------
  // A sticker for every finished round. Signed-in families keep them in
  // each player's sticker book, synced across their phones.
  const signedIn = profileOwner === 'account' && !!cloudUser;
  const pageRef = useRef(null);
  // Sticky tabs (.home-tabs) get .home-tabs-stuck while stuck at the top,
  // so only then do they cover the strip above them.
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;
    const check = () => {
      const top = page.getBoundingClientRect().top + parseFloat(getComputedStyle(page).paddingTop || '0');
      page.querySelectorAll('.home-tabs').forEach((el) => {
        el.classList.toggle('home-tabs-stuck', page.scrollTop > 0 && el.getBoundingClientRect().top <= top + 1);
      });
    };
    check();
    page.addEventListener('scroll', check, { passive: true });
    return () => page.removeEventListener('scroll', check);
  }, [view]);
  const [, setStickerTick] = useState(0);
  const profilesRef = useRef(profiles);
  profilesRef.current = profiles;
  useEffect(() => {
    const reload = () => {
      setStickerTick((t) => t + 1);
      // A new sticker can unlock something for Pip: saved for good (and synced).
      profilesRef.current.forEach((p) => rememberUnlocks(p.id));
    };
    window.addEventListener('mathpop-stickers-changed', reload);
    // Stickers earned before stars that were never picked become stars.
    profilesRef.current.forEach((p) => settlePending(p.id));
    return () => window.removeEventListener('mathpop-stickers-changed', reload);
  }, []);
  const profileIds = profiles.map((p) => p.id).join(',');
  useEffect(() => {
    if (!signedIn || !profileIds) return undefined;
    const stopStickers = startStickerSync(profileIds.split(','));
    // Pip's Closet too (closetSync.js), so Pip is dressed the same on every phone.
    const stopCloset = startClosetSync(profileIds.split(','));
    // Daily Math too (dailySync.js): sheets done on any phone, offline or not, count everywhere.
    const stopDaily = startDailySync(profilesRef.current.map((p) => ({ id: p.id, grade: gradeInfo(p.grade).id })));
    // And everything else (familySync.js): stars, levels, islands, best scores...
    const stopFamily = startFamilySync(profileIds.split(','));
    return () => {
      stopFamily();
      stopStickers();
      stopCloset();
      stopDaily();
    };
  }, [signedIn, profileIds]);


  // Only the languages this device has a voice for.
  const [exploreLanguages, setExploreLanguages] = useState(EXPLORE_LANGUAGES);
  useEffect(() => {
    if (view !== 'explore') return;
    let live = true;
    languagesWithVoices(EXPLORE_LANGUAGES.map((l) => l.lang)).then((ok) => {
      if (live) setExploreLanguages(EXPLORE_LANGUAGES.filter((l) => ok.includes(l.lang)));
    });
    return () => {
      live = false;
    };
  }, [view]);
  const exploreLang = exploreLanguages.find((l) => l.key === settings.exploreLang) || EXPLORE_LANGUAGES[0];
  const exploreLangRow = useRef(null);
  useEffect(() => {
    exploreLangRow.current?.querySelector('[aria-checked="true"]')?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [view, exploreLanguages, settings.exploreLang]);

  function exploreTap(n) {
    speakInLanguage(exploreLang.say[n], exploreLang.lang);
    setExplorePlayed(n);
    if (navigator.vibrate) navigator.vibrate(15);
    setExploreSession((prev) => {
      const next = {
        taps: prev.taps + 1,
        counts: { ...prev.counts, [n]: (prev.counts[n] || 0) + 1 },
      };
      saveExploreSession(next);
      return next;
    });
  }

  function updateExploreLang(key) {
    // Say the language's name in that language, so kids who can't read
    // hear which one they picked.
    const picked = EXPLORE_LANGUAGES.find((l) => l.key === key);
    if (picked) speakInLanguage(picked.label, picked.lang);
    const newSettings = { ...settings, exploreLang: key };
    setSettings(newSettings);
    saveSettings(newSettings);
  }


  // `from` is the screen Back returns to; Play again keeps the last one.
  // Fix my mistakes (Today's practice): the problems this player got wrong
  // lately, newest first, then more of the same topics to make ten.
  const mistakeQueue = useRef([]);
  const mistakeOps = useRef([]);
  // "Just for me" (myPath.js): the steps for this round, where the player
  // was when it started, and what they mastered in it (for "Level up!").
  const pathQueue = useRef([]);
  const pathBefore = useRef(null);
  const [levelUp, setLevelUp] = useState(null);
  // Topics whose level (autoLevel.js) went up in this round.
  const levelMoves = useRef([]);
  const [topicUps, setTopicUps] = useState([]);
  // About half the questions are asked by name ("Marcus, how many
  // apples?"), when they're read out (sound.js).
  function roundProblem(op) {
    const p = nextRoundProblem(op);
    return p.type === 'sentence' ? p : { ...p, callName: p.callName ?? Math.random() < 0.5 };
  }

  function nextRoundProblem(op) {
    const lang = langFor(currentProfile.id);
    if (op === 'path') {
      const next = pathQueue.current.shift();
      // A mistake to fix comes back as it was.
      if (next?.problem) return { ...next.problem, pathGrade: level };
      const step = next || pathBefore.current?.current[0] || { topic: 'random', grade: level };
      return { ...makeProblem(step.topic, step.grade, lang), pathGrade: step.grade };
    }
    if (op !== 'mistakes') return makeProblem(op, level, lang, currentProfile.id);
    if (mistakeQueue.current.length) return mistakeQueue.current.shift();
    return makeProblem(mistakeOps.current.length ? shuffle(mistakeOps.current)[0] : 'random', level, lang);
  }

  // A round left part way (Back, the logo, another screen) is kept, so
  // starting the same game again carries on where it stopped: same
  // question, same score. Kept on this phone too, so it survives closing
  // the app. Cleared when the round is finished or a different game is
  // started.
  const PAUSED_KEY = 'mathpop-paused-round-v1';
  const pausedRef = useRef(null);
  if (pausedRef.current === null) pausedRef.current = readJson(PAUSED_KEY) || {};
  function savePaused(next) {
    pausedRef.current = next;
    writeJson(PAUSED_KEY, next);
  }
  const prevView = useRef(view);
  useEffect(() => {
    const was = prevView.current;
    prevView.current = view;
    const inRound = (v) => v === 'question' || v === 'feedback';
    if (!inRound(was) || inRound(view) || view === 'complete' || !problem) return;
    savePaused({
      ...pausedRef.current,
      [currentProfile.id]: {
        op: operation,
        level,
        at: was,
        roundIndex,
        problem,
        options,
        chosen,
        answerCorrect,
        sessionCorrect,
        sessionResults,
        sessionLog,
        firstAttempt,
        returnView,
        queues: { mistake: mistakeQueue.current, mistakeOps: mistakeOps.current, path: pathQueue.current, pathBefore: pathBefore.current },
      },
    });
  }, [view]);
  function clearPaused() {
    if (!pausedRef.current[currentProfile.id]) return;
    const { [currentProfile.id]: _gone, ...rest } = pausedRef.current;
    savePaused(rest);
  }
  function resumePaused(op) {
    const r = pausedRef.current[currentProfile.id];
    if (!r || r.op !== op || r.level !== level) return false;
    mistakeQueue.current = r.queues?.mistake || [];
    mistakeOps.current = r.queues?.mistakeOps || [];
    pathQueue.current = r.queues?.path || [];
    pathBefore.current = r.queues?.pathBefore || null;
    setOperation(r.op);
    setRoundIndex(r.roundIndex);
    setSessionCorrect(r.sessionCorrect);
    setSessionResults(r.sessionResults || {});
    setSessionLog(r.sessionLog || []);
    setFirstAttempt(r.firstAttempt ?? true);
    setCountDone(false);
    setProblem(r.problem);
    setOptions(r.options || makeOptions(r.problem));
    setChosen(r.at === 'feedback' ? r.chosen : null);
    setAnswerCorrect(Boolean(r.answerCorrect));
    setTypedAnswer('');
    setLevelUp(null);
    setTopicUps([]);
    levelMoves.current = [];
    setReturnView(r.returnView || 'home');
    setView(r.at === 'feedback' ? 'feedback' : 'question');
    clearPaused();
    return true;
  }

  function startOperation(op, from) {
    // Today's practice ("Just for me") needs a family account.
    if (op === 'path' && !signedIn) {
      signupOpen('sign-up');
      return;
    }
    // The same game left part way: carry on where it stopped.
    if (resumePaused(op)) {
      if (from) setReturnView(from);
      return;
    }
    clearPaused();
    // Without Plus (plus.js): one free round a day, then the "ask a
    // grown-up" screen.
    if (!plusStatus.plus) {
      if (!freeRoundLeft(currentProfile.id)) {
        setView('locked');
        return;
      }
      spendFreeRound(currentProfile.id);
    }
    if (from) setReturnView(from);
    if (op === 'mistakes') {
      const list = mistakeRound(currentProfile.id, gradeInfo(level).id, SESSION_ROUNDS);
      mistakeQueue.current = list;
      mistakeOps.current = [...new Set(list.map((p) => p.op))];
    }
    if (op === 'path') {
      // Up to 2 mistakes to fix and 2 problems a grown-up picked, then the
      // steps they're on, all mixed together.
      pathBefore.current = pathStatus(currentProfile.id, level, playerProgress);
      const fixes = mistakeRound(currentProfile.id, level, 2).map((problem) => ({ problem }));
      const picked = assignedTopics(currentProfile.id, level)
        .slice(0, 2)
        .map((t) => ({ grade: level, topic: t.id, id: `${level}:${t.id}` }));
      const steps = pathRound(pathBefore.current, SESSION_ROUNDS - fixes.length - picked.length);
      pathQueue.current = shuffle([...fixes, ...picked, ...steps]);
    }
    setLevelUp(null);
    setTopicUps([]);
    levelMoves.current = [];
    const first = roundProblem(op);
    setOperation(op);
    setRoundIndex(0);
    setSessionCorrect(0);
    setSessionResults({});
    setSessionLog([]);
    setFirstAttempt(true);
    setCountDone(false);
    setProblem(first);
    setOptions(makeOptions(first));
    setChosen(null);
    setTypedAnswer('');
    setView('question');
  }

  function chooseAnswer(value) {
    const correct = value === problem.correct;
    setChosen(value);
    setAnswerCorrect(correct);
    setShowHelp(false);
    if (correct && problem.promptKind === 'count' && problem.toddler) sayCountCelebration(problem);
    else playFeedbackAndSpeak(correct, problem.speechAnswer ?? problem.correct, problem.voiceLang || problem.lang);
    if (navigator.vibrate) navigator.vibrate(correct ? 20 : [20, 40, 20]);

    // Each problem is answered once: it counts toward the score and log,
    // and the feedback screen shows the answer and moves on.
    if (firstAttempt) {
      if (correct) {
        setSessionCorrect((c) => c + 1);
      }
      // Wrong the first time: keep it for Fix my mistakes; right: it's fixed.
      // A "Just for me" problem can be from another grade than the player's.
      const grade = problem.pathGrade || level;
      if (correct) clearMistake(currentProfile.id, problem);
      else recordMistake(currentProfile.id, grade, problem);
      recordPathAnswer(currentProfile.id, grade, problem.op, correct);
      recordTeachAnswer(currentProfile.id, problem.op, correct);
      if (operation !== 'path' && operation !== 'mistakes') {
        const moved = recordLevelAnswer(currentProfile.id, level, problem.op, correct);
        if (moved === 'up') levelMoves.current = [...levelMoves.current.filter((t) => t !== problem.op), problem.op];
      }

      setSessionResults((prev) => {
        const opStats = prev[problem.op] || { correct: 0, wrong: 0 };
        return {
          ...prev,
          [problem.op]: {
            correct: opStats.correct + (correct ? 1 : 0),
            wrong: opStats.wrong + (correct ? 0 : 1),
          },
        };
      });

      setSessionLog((prev) => [
        ...prev,
        {
          op: problem.op,
          correct,
          prompt: problemPromptText(problem),
          // A picture answer (a cat, a red marble) is kept as "{{cat}}" so it's drawn.
          yourAnswer: problem.choiceKind === 'emoji' || problem.choiceKind === 'thing' ? `{{${value}}}` : problem.choiceNames?.[value] || value,
          answerText: problemAnswerText(problem),
        },
      ]);

      setProgress((prev) => {
        const mine = prev[currentProfile.id] || {};
        const p = mine[grade] || { total: 0, correct: 0, byOp: {} };
        const opStats = p.byOp[problem.op] || { total: 0, correct: 0 };
        const next = {
          ...prev,
          [currentProfile.id]: {
            ...mine,
            [grade]: {
              total: p.total + 1,
              correct: p.correct + (correct ? 1 : 0),
              byOp: {
                ...p.byOp,
                [problem.op]: { total: opStats.total + 1, correct: opStats.correct + (correct ? 1 : 0) },
              },
            },
          },
        };
        saveProgress(next);
        return next;
      });

      setFirstAttempt(false);
    }

    setView('feedback');
  }

  function nextProblem() {
    if (roundIndex + 1 >= SESSION_ROUNDS) {
      // Every finished round earns a sticker (picked on the "All done!" screen).
      earnSticker(currentProfile.id);
      recordRound(currentProfile.id, operation, gradeInfo(level).id, sessionCorrect, SESSION_ROUNDS);
      if (operation === 'path' && pathBefore.current) {
        const after = pathStatus(currentProfile.id, level, progress[currentProfile.id] || {});
        const stillOn = new Set(after.current.map((n) => n.id));
        const got = pathBefore.current.current.filter((n) => !stillOn.has(n.id));
        if (got.length) setLevelUp({ got, next: after.current[0] || null });
      }
      setTopicUps(levelMoves.current.map((op) => ({ op, ...topicLevel(currentProfile.id, level, op) })));
      levelMoves.current = [];
      statRoundDone({ grade: gradeInfo(level).id, topic: operation, lang: problem?.lang || 'en', correct: sessionCorrect, total: SESSION_ROUNDS });
      clearPaused();
      setView('complete');
      return;
    }
    const next = roundProblem(operation);
    setRoundIndex((r) => r + 1);
    setProblem(next);
    setOptions(makeOptions(next));
    setChosen(null);
    setTypedAnswer('');
    setFirstAttempt(true);
    setCountDone(false);
    setView('question');
  }

  // Once the worksheet or coloring pages are on the page, open the print
  // dialog: the browser's on the website, and in the iPhone app iOS's own
  // print screen (AirPrint), printing the page with its @media print rules.
  function printPage(name) {
    if (IS_NATIVE) Printer.printWebView({ name }).catch(() => {});
    else window.print();
  }
  useEffect(() => {
    if (!printSet) return;
    const id = setTimeout(() => printPage('MathPop worksheet'), 50);
    return () => clearTimeout(id);
  }, [printSet]);
  useEffect(() => {
    if (!coloringPrint) return;
    const id = setTimeout(() => printPage('MathPop coloring pages'), 300);
    return () => clearTimeout(id);
  }, [coloringPrint]);

  function printColoring(pack) {
    setPrintSet(null);
    setColoringPrint({ pages: pack.pages, id: Date.now() });
  }

  function printWorksheet() {
    setPrintPanel(false);
    setColoringPrint(null);
    setPrintSet({ problems: makeWorksheet(operation, level, printCount, langFor(currentProfile.id)), withKey: printKey, id: Date.now() });
  }

  // A round in Japanese (Pre-K, for a player set to 日本語) has its
  // buttons and messages in Japanese too.
  const tr = (en, ja) => (problem?.lang === 'ja' ? ja : en);

  const modeLabel = isSkillConcept(operation)
    ? SKILL_META[operation].label.toLowerCase()
    : operation.startsWith('section:')
      ? (gradeSection(gradeInfo(level).id, operation.slice(8))?.title || 'mixed').toLowerCase()
      : operation === 'random'
      ? 'random mix'
      : operation === 'path'
      ? 'just-for-you'
      : operation === 'mistakes'
      ? 'fix-my-mistakes'
      : operation === 'sentence'
        ? 'word problem'
        : OPERATIONS[operation].label.toLowerCase();

  if (opening) {
    return (
      <div className="opening" role="status" aria-label="MathPop is opening">
        <img className="opening-mark" src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
        <span className="logo opening-word">
          <span className="ink">Math</span>
          <span className="pop-blue">P</span>
          <span className="pop-purple">o</span>
          <span className="pop-green">p</span>
        </span>
        <span className="opening-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </div>
    );
  }

  const toddlerScreen = (view === 'question' || view === 'feedback') && !!problem?.toddler;
  // Every question fills the screen: the problem card (and its picture)
  // grows to fit above the answers.
  const questionFit = view === 'question' && !!problem && !problem.toddler;
  // Toddler counting: the answers wait until every thing has been counted.
  const countLocked = problem?.promptKind === 'count' && !!problem?.toddler && !countDone;

  return (
    // The home page fits one screen, like PitchPop's: the section cards
    // share whatever height is left (it still scrolls on a very short one).
    // Toddler games fill the screen too (the picture grows to fit).
    <div ref={pageRef} className={view === 'home' || toddlerScreen || questionFit ? 'page page-fit' : 'page'}>
      <div className={view === 'home' ? 'app home-fit' : toddlerScreen ? 'app toddler-fit' : questionFit ? 'app question-fit' : 'app'}>
        {/* Pull down at the top to sync with the family account now. */}
        <PullRefresh scroller={pageRef} on={signedIn && ['home', 'games', 'players', 'stats', 'playerStats'].includes(view)} />
        {view === 'home' && (
          <>
            <AppHeader level={level} showBack={false} players={headerPlayers} logoSignal={heroPlaying} />
            {showTrialNote && (
              <div className="trial-note" role="note">
                <button type="button" className="trial-note-x" aria-label="Hide" onClick={() => { writeJson(TRIAL_NOTE_KEY, dayKey()); setTrialNoteHidden(true); }}>
                  <Icon name="cross" />
                </button>
                <span className="trial-note-tag"><Icon name="sparkle" /> For grown-ups</span>
                <strong>
                  Your free week of MathPop Plus ends {trialDays === 1 ? 'today' : weekdayName(trialEnds)}
                </strong>
                <small>
                  {profiles
                    .map((p) => [p.name, weekSummary(p.id).days])
                    .filter(([, d]) => d > 0)
                    .map(([n, d]) => `${n} played ${d} ${d === 1 ? 'day' : 'days'}`)
                    .join(' · ') || 'Then your subscription starts.'}
                  {profiles.some((p) => weekSummary(p.id).days > 0) ? ' this week. Then your subscription starts.' : ''}
                </small>
                <button type="button" className="trial-note-go" onClick={() => withGate(() => openPlus('home'))}>
                  See details or cancel
                </button>
              </div>
            )}
            {/* Another family's friend request: a card for the kids, answered
                by a grown-up (Friends.jsx). */}
            {cloudUser && (
              <FriendRequestCard
                key={`frq-${currentProfile.id}`}
                players={profiles}
                playerId={currentProfile.id}
                wearFor={(id) => closetFor(id).wear}
                gated={withGate}
                // A grown-up just said yes to new friends: a happy moment to
                // ask for a rating (Apple's own star box, src/rateApp.js).
                onAnswered={(yes) => yes && rateSoon(7000)}
              />
            )}
            {/* Tapping anywhere on the card (not a button) opens Pip's Island. */}
            <section
              onClick={(e) => {
                if (e.target.closest('button, a, input, [role="button"], [role="dialog"]')) return;
                playStickerPick();
                statHomeTap('island');
                openIsland();
              }}
              className={`home-hero home-hero-b${heroPlaying ? ' home-hero-play' : ''}${closetFor(currentProfile.id).wear.place ? ` home-hero-place${DARK_PLACES.includes(closetFor(currentProfile.id).wear.place) ? ' home-hero-dark' : ''}` : ''}`}
              key={`hero-${heroPlaying}`}
            >
              {/* The place Pip is in (Pip's Closet) fills the whole card. */}
              {closetFor(currentProfile.id).wear.place && <PlaceBackdrop id={closetFor(currentProfile.id).wear.place} />}
              {/* Pip the bubble waves hello (tap Pip for a pop), in front of
                  a few floating bubbles. Cheering on a streak. */}
              <span className="home-hero-bubbles" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
              <div className="home-hero-main">
              {viewingFree && (
                <button type="button" className="preview-free-pill" onClick={() => changePreviewFree(false)}>
                  Viewing as a free family · Back to Plus
                </button>
              )}
              <h2 className="home-hello">{hello(currentProfile.name, langFor(currentProfile.id))}</h2>
              {/* After an update: a small gold "What's new" button (WhatsNew.jsx). */}
              <WhatsNewButton key={`wn-${currentProfile.id}`} playerId={currentProfile.id} lang={langFor(currentProfile.id)} />
              {/* Grade and streak in one quiet line (the grade is set by a
                  grown-up in Players & grades). The free trial, small. */}
              <div className="home-chips">
                <span className="home-chip">{`Level ${levelOf(dailyFor(currentProfile.id, profileGrade).step).n} · ${gradeLike(dailyFor(currentProfile.id, profileGrade).step).replace(/^like /, '')}`}</span>
                {streakDays(currentProfile.id) >= 2 && <span className="home-chip">{`🔥 ${streakDays(currentProfile.id)} days`}</span>}
                {Number.isFinite(dailyLeft(currentProfile.id)) && dailyLeft(currentProfile.id) > 0 && <span className="home-chip">{`${minutesText(dailyLeft(currentProfile.id))} left today`}</span>}
                {/* The free trial / Plus chip on its own line, under the level. */}
                {(plusStatus.why === 'trial' || !plusStatus.plus) && <span className="home-chips-break" aria-hidden="true" />}
                {(plusStatus.why === 'trial' || !plusStatus.plus) && (
                  <button type="button" className="home-chip home-chip-plus" onClick={() => openPlus('home')}>
                    {plusStatus.why === 'trial'
                      ? `Free trial · ${trialDaysLeft(plusStatus)} ${trialDaysLeft(plusStatus) === 1 ? 'day' : 'days'} left`
                      : 'Try Plus free · 7 days'}
                  </button>
                )}
              </div>
              </div>
              {/* Pip on Pip's Island in the sea: tap anywhere to build
                  (Dress is on the island). */}
              {cloudUser && <StickerBubbles key={`sb-${currentProfile.id}`} playerId={currentProfile.id} />}
              {cloudUser && <PopNews key={`pn-${currentProfile.id}`} playerId={currentProfile.id} />}
              {/* The sky and sea behind the island: a soft wavy horizon and a
                  couple of drifting clouds (not over a place from the closet). */}
              {/* Golden hour: a warm sky with the sun low behind the island,
                  and light on the sea. */}
              <span className="home-sun" aria-hidden="true" />
              <span className="home-shine" aria-hidden="true" />
              <HomeIsland
                playerId={currentProfile.id}
                wear={closetFor(currentProfile.id).wear}
                onPip={() => {
                  playStickerPick();
                  // Pip opens the island too (Dress is there); while the
                  // island waits for a sheet, Pip still opens the closet.
                  if (gamesLocked && lockMode === 'sheets') {
                    statHomeTap('closet');
                    setClosetFromIsland(false);
                    setView('closet');
                  } else {
                    statHomeTap('island');
                    openIsland();
                  }
                }}
                onOpen={() => {
                  playStickerPick();
                  statHomeTap('island');
                  openIsland();
                }}
              />
            </section>

            {/* Daily Math (DailyMath.jsx): 3 short sheets a day on a mastery ladder. */}
            {/* Time's up (after "Go to the main page"): games wait for a sheet. */}
            {timeLeft <= 0 && upHome && !earning() && (
              <div className="pt-home-note">
                <b>{earning() ? 'Math sheet time!' : "Game time's up"}</b>
                <span>{earning() ? `Do a math sheet to play ${session().earnMinutes || session().minutes} more minutes.` : 'Games are closed for now.'}</span>
              </div>
            )}
            <DailyHomeCard playerId={currentProfile.id} grade={profileGrade} onStart={() => statHomeTap('daily') || startSheet()} />

            {gamesLocked ? (
              <GamesLocked playerId={currentProfile.id} grade={profileGrade} mode={lockShown} onSheet={startSheet} />
            ) : (
              <>
            {/* Games first, right under the greeting: Mad Minute and the games
                in Games.jsx, all of them showing, three across. */}
            <div className="home-games-head">
              <p className="home-topics-label">Games</p>
              <button
                type="button"
                className="gg-link"
                onClick={() => {
                  setGuideBack('home');
                  setView('guide');
                }}
              >
                What do they teach?
              </button>
            </div>
            <div className="home-tabs" role="tablist" aria-label="Game groups">
              {GAME_TABS.map((t) => (
                <button key={t[0]} type="button" role="tab" aria-selected={homeTab === t[0]} className={`home-tab${homeTab === t[0] ? ' home-tab-on' : ''}`} onClick={() => pickTab(t)}>
                  <TabIcon id={t[0]} />
                  {t[1]}
                </button>
              ))}
            </div>
            <div className="home-games">
              {gradeInfo(level).id !== 'p' && inTab('madminute') && (
                <button
                  className="home-game"
                  style={{ '--card-from': '#ef5b5b', order: tabOrder('madminute') }}
                  onClick={() => {
                    statHomeTap('madminute');
                    unlockAudio();
                    setMadKey((k) => k + 1);
                    setView('madminute');
                  }}
                >
                  <span className="home-game-title">Mad Minute</span>
                  {popular.includes('madminute') && (
                    <span className="home-game-popular">
                      MOST
                      <small>POPULAR!</small>
                    </span>
                  )}
                  <CardArt id="madminute" />
                  {madMinuteBest(currentProfile.id, gradeInfo(level).id) > 0 && (
                    <span className="home-game-best">Best {madMinuteBest(currentProfile.id, gradeInfo(level).id)}</span>
                  )}
                </button>
              )}
              {gamesFor(gradeInfo(level).id).filter((g) => inTab(g.id)).map((g) => (
                <button
                  key={g.id}
                  className="home-game"
                  style={{ '--card-from': cardColors(g.id, g.color[0]).bg, '--card-ink': cardColors(g.id, g.color[0]).ink, order: tabOrder(g.id) }}
                  onClick={() => statHomeTap(`game-${g.id}`) || openGame(g.id)}
                >
                  <span className="home-game-title">{gameTitle(g.id, gradeInfo(level).id, langFor(currentProfile.id))}</span>
                  {NEW_GAMES.includes(g.id) && !popular.includes(g.id) && <span className="home-game-popular home-game-new">NEW!</span>}
                  {popular.includes(g.id) && (
                    <span className="home-game-popular">
                      MOST
                      <small>POPULAR!</small>
                    </span>
                  )}
                  {hasCardArt(g.id) ? (
                    <CardArt id={g.id} />
                  ) : (
                    <span className="home-game-art" aria-hidden="true">
                      <GameArt id={g.id} />
                    </span>
                  )}
                  {gameBest(currentProfile.id, gradeInfo(level).id, g.id) > 0 && (
                    <span className="home-game-best">Best {gameBest(currentProfile.id, gradeInfo(level).id, g.id)}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Today's practice: today's "Just for me" rounds (myPath.js),
                each made from this player's history. Hidden for now. */}
              </>
            )}

            {SHOW_PRACTICE && (() => {
              const path = pathStatus(currentProfile.id, level, playerProgress);
              const label = (n) => ALL_META[n.topic]?.label || n.topic;
              const assigned = assignedTopics(currentProfile.id, level);
              const toFix = loadMistakes(currentProfile.id, level).length;
              // The youngest players see what they'll play, not how many
              // mistakes are saved up.
              const little = ['p', 'k'].includes(gradeInfo(level).id);
              const parts = [
                ...(toFix && !little ? [`${toFix} to fix`] : []),
                ...assigned.slice(0, 1).map((t) => `from a grown-up: ${t.title}`),
                ...path.current.slice(0, 2).map(label),
              ];
              return (
                <PlayButton
                  key={`${currentProfile.id}-${level}`}
                  playerId={currentProfile.id}
                  signedIn={signedIn}
                  working={parts.length ? parts.join(' · ') : 'You’ve done every step!'}
                  onStart={() => startOperation('path', 'home')}
                  onGuestPlay={() => startOperation(gradeInfo(level).id === 'p' ? 'count' : 'random', 'home')}
                />
              );
            })()}

            {installPrompt && (
              <button type="button" className="install-banner" onClick={installApp}>
                <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
                <span>
                  <strong>Install MathPop on this phone</strong>
                  <span>Opens like an app, right from the home screen</span>
                </span>
                <span className="install-banner-btn">Install</span>
              </button>
            )}
            {SHOW_PRACTICE && <p className="home-topics-label">Practice a topic</p>}
            {/* Every section, and Explore Numbers, as small tiles under it
                (hidden for now). */}
            {SHOW_PRACTICE && (() => {
              // Japanese Math shows only when the player's language is 日本語.
              const sections = gradeSections(gradeInfo(level).id).filter((sec) => sec.id !== 'japanese' || langFor(currentProfile.id) === 'ja');
              const n = sections.length + 1 + (TAP_BOARDS_FOR.includes(gradeInfo(level).id) ? TAP_BOARDS.length + 1 : 0);
              // Three across (two or three for the youngest grades).
              const cols = n <= 3 ? n : 3;
              return (
                <div
                  className="home-tiles"
                  style={{
                    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${Math.ceil(n / cols)}, minmax(54px, 1fr))`,
                  }}
                >
                  {sections.map((section) => (
                    <button
                      key={section.id}
                      className="home-tile"
                      style={{ '--card-from': section.from, '--card-to': section.to }}
                      onClick={() => {
                        setSectionId(section.id);
                        setView('section');
                      }}
                    >
                      <span className="home-tile-icon" aria-hidden="true">
                        <SectionIcon id={section.id} />
                      </span>
                      <span className="home-tile-title">{section.tile || section.short || section.title}</span>
                    </button>
                  ))}
                  <button
                    className="home-tile"
                    style={{ '--card-from': '#f7a24f', '--card-to': '#e8792f' }}
                    onClick={() => setView('explore')}
                  >
                    <span className="home-tile-icon" aria-hidden="true">
                      <SectionIcon id="explore" />
                    </span>
                    <span className="home-tile-title">Explore Numbers</span>
                  </button>
                  {/* The youngest players' tap-and-hear boards (TapBoards.jsx). */}
                  {TAP_BOARDS_FOR.includes(gradeInfo(level).id) &&
                    TAP_BOARDS.map((b) => (
                      <button
                        key={b.id}
                        className="home-tile"
                        style={{ '--card-from': b.color, '--card-to': b.color }}
                        onClick={() => {
                          setTapBoard(b.id);
                          setView('tap');
                        }}
                      >
                        <span className="home-tile-icon" aria-hidden="true">
                          <SectionIcon id={`tap-${b.id}`} />
                        </span>
                        <span className="home-tile-title">{b.title}</span>
                      </button>
                    ))}
                  {TAP_BOARDS_FOR.includes(gradeInfo(level).id) && (
                    <button className="home-tile" style={{ '--card-from': '#f5a524', '--card-to': '#e08a12' }} onClick={() => setView('coloring')}>
                      <span className="home-tile-icon" aria-hidden="true">
                        <SectionIcon id="coloring" />
                      </span>
                      <span className="home-tile-title">Coloring Pages</span>
                    </button>
                  )}
                </div>
              );
            })()}


            {!IS_NATIVE && (
              <a className="all-apps-link" href="https://marikalam.github.io/apps/">
                ← More apps
              </a>
            )}
          </>
        )}


        {view === 'guide' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={() => (guideBack === 'players' ? setView('players') : goHome())} />
            <h2 className="screen-title">What the games teach</h2>
            <GameGuide titleOf={(id) => gameTitle(id, gradeInfo(level).id, 'en')} />
          </>
        )}

        {gamesLocked && ['game', 'games', 'madminute', 'island'].includes(view) && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <GamesLocked playerId={currentProfile.id} grade={profileGrade} mode={lockShown} onSheet={startSheet} />
          </>
        )}

        {view === 'madminute' && !gamesLocked && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <h2 className="screen-title">Mad Minute</h2>
            {/* Full screen in a red arena, like the other games. */}
            <div className="gfull" data-theme="arena">
              <div className="gfull-bar">
                <button type="button" className="bub-back" aria-label="Back" onClick={goHome}>
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <b className="gfull-title">Mad Minute</b>
              </div>
              <div className="gfull-body">
            <MadMinute
              key={`${currentProfile.id}-${level}-${madKey}`}
              playerId={currentProfile.id}
              grade={gradeInfo(level).id}
              onDone={(right, total) => {
                earnSticker(currentProfile.id);
                recordRound(currentProfile.id, 'madminute', gradeInfo(level).id, right, Math.max(1, total));
                statRoundDone({ grade: gradeInfo(level).id, topic: 'madminute', lang: 'en', correct: right, total: Math.max(1, total) });
              }}
              stickerSlot={
                <p className="star-earned">
                  +1 <span className="closet-star">★</span> ·{' '}
                  {langFor(currentProfile.id) === 'ja'
                    ? `ほし ${stickerCount(currentProfile.id)}こ`
                    : `${stickerCount(currentProfile.id)} ${stickerCount(currentProfile.id) === 1 ? 'star' : 'stars'}`}
                </p>
              }
            />
              </div>
            </div>
          </>
        )}

        {view === 'games' && !gamesLocked && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <h2 className="screen-title">Games</h2>
            <GamesMenu
              playerId={currentProfile.id}
              lang={langFor(currentProfile.id)}
              grade={gradeInfo(level).id}
              onPick={openGame}
            />
          </>
        )}

        {view === 'game' && gameId && !gamesLocked && (
          <>
            {/* Back: a game's own screen (like a chess lesson) goes to its menu first. */}
            <AppHeader level={level} players={headerPlayers} showBack onBack={() => handleBack() || goHome()} />
            {/* Art Studio skips the title, so the drawing paper can be bigger. */}
            {gameId !== 'artStudio' && <h2 className="screen-title">{gameTitle(gameId, gradeInfo(level).id, langFor(currentProfile.id))}</h2>}
            <Game
              key={`${currentProfile.id}-${level}-${gameId}-${langFor(currentProfile.id)}`}
              game={gameId}
              lang={langFor(currentProfile.id)}
              playerId={currentProfile.id}
              grade={gradeInfo(level).id}
              step={dailyFor(currentProfile.id, profileGrade).step}
              onDone={(id, score) => {
                setGameEndAt(Date.now());
                earnSticker(currentProfile.id);
                markTried('games');
                if (!plusStatus.plus) spendFreeGame(currentProfile.id);
                // Counts in the player's week (and syncs to the family's other phones).
                recordRound(currentProfile.id, `game-${id}`, gradeInfo(level).id, score, score, { game: true });
                statRoundDone({ grade: gradeInfo(level).id, topic: `game-${id}`, lang: langFor(currentProfile.id) === 'ja' && hasJa(id) ? 'ja' : 'en', correct: score, total: Math.max(1, score) });
              }}
              onExit={goHome}
              onBack={() => handleBack() || goHome()}
              stickerSlot={
                <p className="star-earned">
                  +1 <span className="closet-star">★</span> ·{' '}
                  {langFor(currentProfile.id) === 'ja' && hasJa(gameId)
                    ? `ほし ${stickerCount(currentProfile.id)}こ`
                    : `${stickerCount(currentProfile.id)} ${stickerCount(currentProfile.id) === 1 ? 'star' : 'stars'}`}
                </p>
              }
            />
          </>
        )}

        {view === 'daily' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <DailySheet
              key={`${currentProfile.id}-${dailyRun}`}
              playerId={currentProfile.id}
              grade={profileGrade}
              answerMode={answerFor(currentProfile.id)}
              onAnswerMode={(m) => setAnswerFor(currentProfile.id, m)}
              onDone={(right, total) => {
                earnSticker(currentProfile.id);
                markTried('sheet');
                if (!plusStatus.plus && cloudUser && readJson(OFFER_KEY) !== dayKey()) setOfferDue(true);
                // Sheets first: a finished sheet gives more game time.
                const earned = lockFor(currentProfile.id) === 'sheets' ? earnGameTime(currentProfile.id) : 0;
                if (earned) {
                  setEarnedNote(earned);
                  setTimeout(() => speak(`You earned ${earned} more minutes of games!`), 4500);
                  setTimeout(() => setEarnedNote(0), 7000);
                }
                statRoundDone({ grade: gradeInfo(level).id, topic: 'daily-math', lang: 'en', correct: right, total });
              }}
              onExit={(to) => {
                if (to === 'again') setDailyRun((n) => n + 1);
                else goHome();
              }}
            />
          </>
        )}

        {view === 'island' && !gamesLocked && (
          <>
            <Island
              onBack={() => {
                goHome();
                // Without Plus: leaving the day's free visit, once a day for
                // each child, Pip says see you tomorrow (and what Plus adds).
                if (freeTier && !(!cloudUser && triedEnough && !offlinePlay) && islandByeDue(currentProfile.id)) setPlusOffer('island-bye');
              }}
              key={currentProfile.id}
              playerId={currentProfile.id}
              grade={profileGrade}
              lang={langFor(currentProfile.id)} plus={!freeTier} onNeedPlus={setPlusOffer}
            />
          </>
        )}

        {view === 'closet' && (
          <>
            <AppHeader
              level={level}
              players={headerPlayers}
              showBack
              onBack={() => {
                if (closetFromIsland) {
                  setClosetFromIsland(false);
                  setView('island');
                } else goHome();
              }}
            />
            <h2 className="screen-title">{langFor(currentProfile.id) === 'ja' ? 'ピップの クローゼット' : "Pip's Closet"}</h2>
            <PipCloset key={currentProfile.id} playerId={currentProfile.id} lang={langFor(currentProfile.id)} plus={!freeTier} onNeedPlus={setPlusOffer} />
          </>
        )}

        {view === 'tap' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <h2 className="screen-title">{TAP_BOARDS.find((b) => b.id === tapBoard)?.title}</h2>
            <TapBoard key={tapBoard} board={tapBoard} lang={langFor(currentProfile.id)} />
          </>
        )}

        {view === 'coloring' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <h2 className="screen-title">Coloring Pages</h2>
            <p className="screen-sub">
              Print these and color them with crayons. Each page is one sheet of paper.
            </p>
            <div className="coloring-packs">
              {COLORING_PACKS.map((pack) => (
                <section key={pack.id} className="coloring-pack">
                  <div className="coloring-thumbs" aria-hidden="true">
                    {pack.pages.slice(0, 3).map((page, i) => (
                      <ColoringPage key={i} page={page} className="coloring-thumb" />
                    ))}
                  </div>
                  <div className="coloring-pack-info">
                    <h3 className="coloring-pack-title">{pack.title}</h3>
                    <p className="coloring-pack-sub">
                      {pack.sub} · {pack.pages.length} pages
                    </p>
                    <button type="button" className="pill-btn-primary coloring-print-btn" onClick={() => printColoring(pack)}>
                      <Icon name="printer" /> Print
                    </button>
                  </div>
                </section>
              ))}
            </div>
          </>
        )}

        {view === 'explore' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            {/* No limit: tap numbers for as long as you like. */}
            <div className="explore-lang-row" role="radiogroup" aria-label="Language" ref={exploreLangRow}>
              {exploreLanguages.map((l) => (
                <button
                  key={l.key}
                  role="radio"
                  aria-checked={l.key === exploreLang.key}
                  className={`explore-lang-btn${l.key === exploreLang.key ? ' explore-lang-btn-active' : ''}`}
                  onClick={() => updateExploreLang(l.key)}
                >
                  <span className="explore-lang-label">{l.label}</span>
                  {l.name !== l.label && <span className="explore-lang-name">{l.name}</span>}
                </button>
              ))}
            </div>
            <div className="explore-counter">
              {exploreSession.taps} {exploreSession.taps === 1 ? 'tap' : 'taps'}
            </div>
            <div className="explore-grid">
              {EXPLORE_NUMBERS.map((n) => (
                <button
                  key={n}
                  className={`explore-btn${n === 10 ? ' explore-btn-wide' : ''}${explorePlayed === n ? ' explore-btn-played' : ''}`}
                  style={{ background: EXPLORE_COLORS[n] }}
                  aria-label={`Say the number ${n}`}
                  onClick={() => exploreTap(n)}
                >
                  <span className="explore-digit">{n}</span>
                  {(() => {
                    const word = (exploreLang.show || exploreLang.say)[n];
                    return <span className={`explore-word${word.length > 5 ? ' explore-word-long' : ''}`}>{word}</span>;
                  })()}
                </button>
              ))}
            </div>
          </>
        )}

        {view === 'section' &&
          (() => {
            const section = gradeSection(gradeInfo(level).id, sectionId);
            if (!section) return null;
            return (
              <>
                <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
                <h2 className="screen-title">
                  <Icon name={section.icon} /> {section.title}
                </h2>
                <p className="screen-sub">{gradeInfo(level).label} · {section.sub}</p>
                {section.topics.length > 1 && (
                  <button
                    className="home-cta section-mix"
                    style={{ '--card-from': section.from, '--card-to': section.to }}
                    onClick={() => statHomeTap(`section:${section.id}`) || startOperation(`section:${section.id}`, 'section')}
                  >
                    <span className="home-cta-icon" aria-hidden="true">
                      <Icon name="dice" size="1.6em" />
                    </span>
                    <span className="home-cta-text">
                      <span className="home-cta-title">Mix it up</span>
                      <span className="home-cta-sub">All {section.topics.length} topics together</span>
                    </span>
                    <span className="home-cta-arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                )}
                <div className="topic-list">
                  {section.topics.map((topic) => {
                    const stats = levelStats.byOp?.[topic.id];
                    return (
                      <button key={topic.id} className="topic-card" onClick={() => statHomeTap(topic.id) || startOperation(topic.id, 'section')}>
                        <span className="topic-card-icon" style={{ '--c': section.to }} aria-hidden="true">
                          <Icon name={TOPIC_ICONS[topic.id] || section.icon} size="1.35em" />
                        </span>
                        <span className="topic-card-text">
                          <span className="topic-card-title">{topic.title}</span>
                          <span className="topic-card-sub">{topic.sub}</span>
                        </span>
                        <span className="topic-card-side">
                          <span className="topic-card-from">{topic.from}</span>
                          {hasLevels(level, topic.id) && (
                            <span className="topic-level">Level {topicLevel(currentProfile.id, level, topic.id).level}</span>
                          )}
                          {stats?.total ? (
                            <span className="topic-card-score">
                              {Math.round((stats.correct / stats.total) * 100)}% · {stats.total}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            );
          })()}

        {view === 'skills' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <h2 className="screen-title">Skill Builders</h2>
            <p className="screen-sub" style={{ marginBottom: '4px' }}>2nd-grade math concepts, unit by unit</p>
            <div className="skill-units">
              {SKILL_UNITS.map((unit) => (
                <div key={unit.id} className="skill-unit">
                  <p className="skill-unit-title">
                    Unit {unit.id}: {unit.title}
                  </p>
                  <div className="skill-card-grid">
                    {unit.concepts.map((concept) => (
                      <button
                        key={concept.id}
                        className="skill-card"
                        style={{ background: SKILL_META[concept.id].color }}
                        onClick={() => statHomeTap(concept.id) || startOperation(concept.id, 'skills')}
                      >
                        <span className="skill-card-symbol"><Icon name={SKILL_META[concept.id].symbol} /></span>
                        <span className="skill-card-text">
                          <span className="skill-card-title">{concept.title}</span>
                          <span className="skill-card-sub">{concept.sub}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* No Plus and today's free round is played: come back tomorrow,
            or a grown-up starts the free trial or subscribes. */}
        {view === 'locked' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <div className="locked-screen">
              <div className="locked-art" aria-hidden="true">
                <Icon name="star" size="96px" />
              </div>
              <h2 className="screen-title">That was today’s free round!</h2>
              <p className="screen-sub">
                Come back tomorrow for another one, or ask a grown-up to unlock MathPop for as many rounds as you like.
              </p>
              {!cloudUser && (
                <button className="pill-btn-primary pill-btn-full" onClick={() => signupOpen('sign-up')}>
                  Grown-ups: get 7 more free days with a family account
                </button>
              )}
              <button
                className={!cloudUser ? 'pill-btn-secondary pill-btn-full' : 'pill-btn-primary pill-btn-full'}
                onClick={() => openPlus('home')}
              >
                Grown-ups: unlock MathPop
              </button>
              <button className="back-link back-link-center" onClick={goHome}>
                Back home
              </button>
            </div>
          </>
        )}

        {view === 'plus' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={() => setView(plusBack)} />
            <PlusScreen status={plusStatus} user={cloudUser} onStatus={setPlusStatus} onSignIn={openAccount} openOutside={openOutsideGated} gated={withGate} />
          </>
        )}

        {view === 'history' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={() => setView('players')} />
            <h2 className="screen-title">History</h2>
            <PlayerStats key={currentProfile.id} players={profiles} current={currentProfile.id} topicName={statTopicName} />
          </>
        )}

        {view === 'playerStats' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={() => setView('players')} />
            <h2 className="screen-title">Player stats</h2>
            <PlayerStats players={profiles} current={currentProfile.id} topicName={statTopicName} />
          </>
        )}

        {view === 'report' && reportFor && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={() => setView('players')} />
            <h2 className="screen-title">{reportFor.name}’s report</h2>
            <ReportScreen
              player={reportFor}
              grade={gradeInfo(reportFor.grade).id}
              gradeName={gradeInfo(reportFor.grade).label}
              progress={(progress[reportFor.id] || {})[gradeInfo(reportFor.grade).id]}
            />
          </>
        )}

        {view === 'stats' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={() => setView('account')} />
            {/* The owner's stats for both apps (the server shows them only to the owner). */}
            <h2 className="screen-title">Stats</h2>
            <div className="home-tabs settings-tabs stats-apps" role="tablist" aria-label="Which app">
              {[['mathpop', 'MathPop'], ['pitchpop', 'PitchPop']].map(([id, name]) => (
                <button key={id} type="button" role="tab" aria-selected={statsApp === id} className={`home-tab${statsApp === id ? ' home-tab-on' : ''}`} onClick={() => setStatsApp(id)}>
                  {name}
                </button>
              ))}
            </div>
            {statsApp === 'pitchpop' ? <PitchPopStats /> : <StatsScreen topicName={statTopicName} gradeName={(id) => gradeInfo(id).short} />}
          </>
        )}

        {view === 'account' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <h2 className="screen-title">Account</h2>
            <AccountScreen
              user={cloudUser}
              playerCount={profiles.length}
              onSignedIn={handleSignedIn}
              onAccountDeleted={handleAccountDeleted}
              onOpenPlayers={openPlayers}
              onOpenStats={statsViewer ? () => setView('stats') : null}
              onDone={goHome}
              recoveryMode={passwordRecovery}
              onPasswordUpdated={() => setPasswordRecovery(false)}
              startMode={accountMode}
            />
          </>
        )}

        {view === 'players' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={goHome} />
            <h2 className="screen-title">Settings</h2>
            {/* Tabs, so each part is easy to find: Players, Learning,
                Controls (owner), Family, Owner (owner). */}
            <div className="home-tabs settings-tabs" role="tablist" aria-label="Settings">
              {SETTINGS_TABS.filter((t) => statsViewer || !t[2]).map(([id, name]) => (
                <button key={id} type="button" role="tab" aria-selected={activeSettingsTab === id} className={`home-tab${activeSettingsTab === id ? ' home-tab-on' : ''}`} onClick={() => pickSettingsTab(id)}>
                  {name}
                </button>
              ))}
            </div>
            {activeSettingsTab === 'players' && (
              <>
                {/* Players and how they learn, together: who plays, their
                    daily sheets, when games open, then the game guide. */}
                <section className="pl-wrap">
                  <SyncStatus user={profileOwner === 'account' ? cloudUser : null} onOpenAccount={openAccount} />
                  <PlayersSettings
                    players={profiles}
                    progressFor={(p) => (progress[p.id] || {})[gradeInfo(p.grade).id]}
                    onRename={renamePlayer}
                    onAdd={addChild}
                    onRemove={removeChild}
                    syncNote={profileOwner === 'account' ? 'They sync to every phone and tablet signed in to your family account.' : ''}
                  />
                  {voiceQuality === 'basic-system' && voiceUpgradeTip() && <p className="screen-sub voice-tip">{voiceUpgradeTip()}</p>}
                </section>
                {statsViewer && (
                  <section className="pl-wrap">
                    <h4 className="pl-group-title">Game lock</h4>
                    <GameLockCard players={profiles} gated={(f) => f()} />
                  </section>
                )}
                <section className="pl-wrap">
                  <h4 className="pl-group-title">Games</h4>
                  <div className="pl-group">
                    <button
                      type="button"
                      className="pl-row"
                      onClick={() => {
                        setGuideBack('players');
                        setView('guide');
                      }}
                    >
                      <span className="pl-row-main">
                        <b>What each game teaches</b>
                        <small>Every game and the math it practices</small>
                      </span>
                      <svg className="pl-chev" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                </section>
              </>
            )}
            {activeSettingsTab === 'times' && <PlayTimes signedIn={Boolean(cloudUser)} onSignIn={openAccount} />}
            {activeSettingsTab === 'family' && (
              <>
            <h3 className="section-label"><Icon name="sparkle" /> Friends</h3>
            <FriendsSettings players={profiles} signedIn={Boolean(cloudUser)} onSignIn={openAccount} />
            {/* For grown-ups: what each player has done (History), how each
                is doing, their week, and rating MathPop. */}
            <button className="rate-row ps-open" onClick={() => statHomeTap('history') || setView('history')}>
              <span className="rate-row-stars" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22">
                  <path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4M12 7v5l3 2" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span>
                <strong>History</strong>What {currentProfile.name} has done: each day, how long they played and their progress.
              </span>
            </button>
            <button className="rate-row ps-open" onClick={() => setView('playerStats')}>
              <span className="rate-row-stars" aria-hidden="true">
                <Icon name="growth" />
              </span>
              <span>
                <strong>Player stats</strong>How each child is doing: Daily Math sheets, scores, times and games.
              </span>
            </button>
            <h3 className="section-label"><Icon name="growth" /> This week</h3>
            <div className="week-cards">
              {profiles.map((p) => (
                <WeekCard key={p.id} player={p} topicName={statTopicName} onShare={shareWeek} onReport={openReport} />
              ))}
            </div>
            {shareNote && <p className="share-note">{shareNote}</p>}
            <button className="rate-row plus-row" onClick={() => openPlus('players')}>
              <span className="rate-row-stars" aria-hidden="true">
                <Icon name="sparkle" />
              </span>
              <span>
                <strong>MathPop Plus</strong>
                {plusStatus.why === 'founder'
                  ? 'Free for you, for good: you’re a founding family.'
                  : plusStatus.why === 'paid'
                    ? 'On: all of MathPop, the full report and assigned practice.'
                    : plusStatus.why === 'early'
                      ? 'Free for everyone right now: the full report and assigned practice.'
                      : plusStatus.why === 'trial'
                        ? `Free trial: ${trialDaysLeft(plusStatus)} ${trialDaysLeft(plusStatus) === 1 ? 'day' : 'days'} left. Subscribe to keep it.`
                        : 'Unlock all of MathPop: as many rounds as they like, every day.'}
              </span>
            </button>
            <button className="rate-row" onClick={rateApp}>
              <span className="rate-row-stars" aria-hidden="true">
                <Icon name="star" />
              </span>
              <span>
                <strong>Enjoying MathPop?</strong>A rating on the App Store helps other families find it.
              </span>
            </button>
              </>
            )}
            {activeSettingsTab === 'owner' && statsViewer && (
              <OwnerPanel app="mathpop" viewingFree={viewingFree} onPreviewFree={changePreviewFree} onOpenStats={() => setView('stats')} />
            )}
          </>
        )}

        {view === 'question' && problem && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={sessionBack} />
            <ProgressDots current={roundIndex + 1} total={SESSION_ROUNDS} />
            <div className="question-title-row">
              <h2 className="screen-title">
                {problem.questionTitle || (problem.type === 'clock' ? 'What time is it?' : "What's the answer?")}
              </h2>
              {/* Print a worksheet of this game (the app prints with iOS's own
                  print screen), tucked in the corner. */}
              <button className="print-open-btn" onClick={() => setPrintPanel(true)} aria-label="Print a worksheet" title="Print a worksheet">
                <Icon name="printer" />
              </button>
              {/* Show me how: a small "?" at the end of the title line, out
                  of the way; orange while the help is open. */}
              <button
                className={`help-q-btn${showHelp ? ' help-q-btn-on' : ''}`}
                onClick={() => {
                  unlockAudio();
                  setShowHelp((open) => !open);
                }}
                aria-label={tr('Show me how', 'やりかたを みせて')}
                aria-expanded={showHelp}
                title={tr('Show me how', 'やりかたを みせて')}
              >
                ?
              </button>
            </div>
            {/* "Show me how: talks this problem through out loud. For
                adding up to two digits, the make-a-ten blocks show too.
                It sits above the problem, away from the answer buttons at
                the bottom, so it isn't tapped by mistake when answering. */}
            {teach && (
              <ExplainPanel
                problem={problem}
                title={teach === 'new' ? tr("New! Let's learn it", 'あたらしい もんだい！') : tr("Let's go over it together", 'いっしょに やってみよう')}
                onClose={endTeach}
              >
                <div className="teach-actions">
                  <button className="pill-btn-primary pill-btn-full" onClick={endTeach}>
                    {tr('Got it! Let me try', 'わかった！ やってみる')}
                  </button>
                  <button className="back-link back-link-center" onClick={endTeach}>
                    {tr('Skip', 'スキップ')}
                  </button>
                </div>
              </ExplainPanel>
            )}
            {showHelp && !teach && (
              <ExplainPanel problem={problem} onClose={() => setShowHelp(false)}>
                {problem.op === 'add' && problem.type !== 'sentence' && problem.type !== 'skill' && problem.a < 100 && problem.b < 100 && (
                  <AdditionHelp a={problem.a} b={problem.b} bare />
                )}
              </ExplainPanel>
            )}
            {problem.promptKind === 'count' && problem.toddler ? (
              <CountBoard
                key={`${roundIndex}-${problem.countN}`}
                problem={problem}
                color={ALL_META[problem.op].color}
                onCounted={() => setCountDone(true)}
                onHear={() => speakProblem(problem)}
              />
            ) : (
            <button
              className={`problem-card${problem.toddler ? (problem.promptKind === 'say' ? ' toddler-say' : ' toddler-card') : ''}`}
              style={{ background: ALL_META[problem.op].color }}
              onClick={() => speakProblem(problem)}
              aria-label={
                problem.type === 'sentence'
                  ? problem.text
                  : problem.type === 'clock'
                    ? 'Hear the question read aloud'
                    : problem.type === 'skill'
                      ? problem.speech || problem.prompt
                      : `Hear ${problem.a} ${problem.symbol} ${problem.b} read aloud`
              }
            >
              {problem.type === 'clock' ? (
                <PinchZoom key={`${roundIndex}-${problem.hour}-${problem.minute}`}>
                  <ClockFace hour={problem.hour} minute={problem.minute} />
                </PinchZoom>
              ) : problem.type === 'skill' && problem.visual ? (
                <span className="problem-visual-wrap">
                  {/* Measuring pictures can be pinched to zoom (PinchZoom.jsx). */}
                  {canZoom(problem) ? (
                    <PinchZoom key={roundIndex}>
                      <TopicVisual v={problem.visual} />
                    </PinchZoom>
                  ) : (
                    <TopicVisual v={problem.visual} />
                  )}
                  <span className="problem-text problem-text-sentence problem-text-fit-small">
                    <FitText min={18} max={34}><RichText text={problem.prompt} size={34} /></FitText>
                  </span>
                </span>
              ) : problem.type === 'skill' && problem.promptKind === 'count' ? (
                <span className="prek-count" aria-hidden="true">
                  {Array.from({ length: problem.countN }, (_, i) => (
                    <Thing key={i} id={problem.countThing || problem.countEmoji} size={52} />
                  ))}
                </span>
              ) : problem.type === 'skill' && problem.promptKind === 'pattern' ? (
                <span className="prek-pattern" aria-hidden="true">
                  {problem.patternItems.map((item, i) => (
                    <Thing key={i} id={item} size={problem.patternItems.length > 6 ? 44 : 56} />
                  ))}
                  <span className="prek-pattern-next">?</span>
                </span>
              ) : problem.type === 'skill' && problem.promptKind === 'say' ? (
                <span className="prek-say">
                  <Speaker size={34} /> {problem.sayText}
                </span>
              ) : problem.type === 'skill' && problem.promptKind === 'bond' ? (
                <NumberBond whole={problem.bondWhole} parts={problem.bondParts} />
              ) : problem.type === 'skill' && problem.promptKind === 'compare' ? (
                <>
                  <span className="problem-text compare-row">
                    <span>{problem.compareLeft}</span>
                    <span className="compare-blank" id="compare-blank">?</span>
                    <span>{problem.compareRight}</span>
                  </span>
                  {problemPicture(problem) && <span className="problem-picture">{problemPicture(problem)}</span>}
                </>
              ) : problem.type === 'skill' && problem.promptKind === 'stack' ? (
                <span className="stack-problem">
                  <span className="stack-row">{problem.stackTop}</span>
                  <span className="stack-row stack-row-op">
                    <span className="stack-op">{problem.stackSymbol}</span>
                    {problem.stackBottom}
                  </span>
                  <span className="stack-rule" />
                </span>
              ) : (
                <>
                  <span
                    className={
                      problem.type === 'sentence' || (problem.type === 'skill' && problem.prompt.length > 24)
                        ? 'problem-text problem-text-sentence'
                        : 'problem-text'
                    }
                  >
                    {problem.type === 'sentence' ? (
                      // Word problems: as big as the card allows.
                      <FitText min={20} max={problemPicture(problem) ? 34 : 50}>
                        <WordProblem text={problem.text} />
                      </FitText>
                    ) : problem.type === 'skill' && problem.prompt.length > 24 ? (
                      <FitText min={20} max={problemPicture(problem) ? 36 : 50}>
                        <RichText text={problem.prompt} size={34} />
                      </FitText>
                    ) : problem.type === 'skill' ? (
                      <RichText text={problem.prompt} size={48} />
                    ) : (
                      `${problem.a} ${problem.symbol} ${problem.b}`
                    )}
                  </span>
                  {/* Ten-frames, a cookie tray or a bar model (ProblemPicture.jsx). */}
                  {problemPicture(problem) && <span className="problem-picture">{problemPicture(problem)}</span>}
                </>
              )}
            </button>
            )}
            {/* The hint, read out loud when tapped (kids who can't read yet). */}
            {problem.type === 'skill' && problem.hint && (
              <button
                type="button"
                className="screen-sub skill-hint skill-hint-btn"
                onClick={() => {
                  unlockAudio();
                  const said = String(problem.hint).replace(/\{\{\w+\}\}/g, '').replace(/ \+ /g, ' plus ').replace(/ [−-] /g, ' minus ').replace(/ × /g, ' times ').replace(/ ÷ /g, ' divided by ').replace(/ = /g, ' equals ');
                  if (problem.lang === 'ja') speakInLanguage(problem.hint, 'ja-JP');
                  else speak(said);
                }}
                aria-label={`Hint: ${problem.hint}. Tap to hear it.`}
              >
                <Icon name="bulb" /> <RichText text={problem.hint} size={22} />
                <span className="skill-hint-speaker" aria-hidden="true">
                  <Speaker size={20} color="#8a6a1f" />
                </span>
              </button>
            )}
            {!(problem.promptKind === 'count' && problem.toddler) && <p className="screen-sub tap-to-hear">{tr('Tap the problem to hear it', 'もんだいを タップすると きこえるよ')}</p>}

            {/* Toddler "listen and pick" games: the answers are the big part. */}
            <div
              style={teach ? { display: 'none' } : undefined}
              className={`answer-area${problem.toddler && problem.promptKind === 'say' ? ' answer-area-fill' : ''}${
                answerFor(currentProfile.id) === 'write' && problem.type !== 'clock' && problem.answerType !== 'choice' ? ' answer-area-write' : ''
              }`}
            >
            {answerFor(currentProfile.id) === 'write' && problem.type !== 'clock' && problem.answerType !== 'choice' ? (
              <WritePad onSubmit={chooseAnswer} />
            ) : answerFor(currentProfile.id) === 'type' && problem.type !== 'clock' && problem.answerType !== 'choice' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{
                  background: 'linear-gradient(135deg, rgba(59, 111, 239, 0.2) 0%, rgba(47, 174, 107, 0.2) 100%)',
                  border: '2px solid rgba(255,255,255,0.2)',
                  borderRadius: '10px',
                  padding: '12px',
                  textAlign: 'center',
                  minHeight: '45px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#fff' }}>
                    {typedAnswer || '0'}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                    <button
                      key={num}
                      onClick={() => setTypedAnswer(typedAnswer + num)}
                      style={{
                        padding: '12px 8px',
                        fontSize: '20px',
                        fontWeight: 'bold',
                        borderRadius: '10px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #5B8FFF 0%, #3B6FEF 100%)',
                        color: '#fff',
                        cursor: 'pointer',
                        transition: 'transform 0.1s, box-shadow 0.1s',
                        boxShadow: '0 4px 12px rgba(59, 111, 239, 0.3)',
                      }}
                      onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.95)'; e.currentTarget.style.boxShadow = '0 2px 6px rgba(59, 111, 239, 0.3)'; }}
                      onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 111, 239, 0.3)'; }}
                      onTouchStart={(e) => { e.currentTarget.style.transform = 'scale(0.95)'; e.currentTarget.style.boxShadow = '0 2px 6px rgba(59, 111, 239, 0.3)'; }}
                      onTouchEnd={(e) => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 111, 239, 0.3)'; }}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                  <button
                    onClick={() => setTypedAnswer(typedAnswer + '0')}
                    style={{
                      padding: '12px 8px',
                      fontSize: '20px',
                      fontWeight: 'bold',
                      borderRadius: '10px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #5B8FFF 0%, #3B6FEF 100%)',
                      color: '#fff',
                      cursor: 'pointer',
                      transition: 'transform 0.1s, box-shadow 0.1s',
                      boxShadow: '0 4px 12px rgba(59, 111, 239, 0.3)',
                    }}
                    onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.95)'; e.currentTarget.style.boxShadow = '0 2px 6px rgba(59, 111, 239, 0.3)'; }}
                    onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 111, 239, 0.3)'; }}
                    onTouchStart={(e) => { e.currentTarget.style.transform = 'scale(0.95)'; e.currentTarget.style.boxShadow = '0 2px 6px rgba(59, 111, 239, 0.3)'; }}
                    onTouchEnd={(e) => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 111, 239, 0.3)'; }}
                  >
                    0
                  </button>
                  <button
                    onClick={() => setTypedAnswer(typedAnswer.slice(0, -1))}
                    style={{
                      padding: '12px 8px',
                      fontSize: '16px',
                      fontWeight: 'bold',
                      borderRadius: '10px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #FF6B6B 0%, #EE5A52 100%)',
                      color: '#fff',
                      cursor: 'pointer',
                      transition: 'transform 0.1s, box-shadow 0.1s',
                      boxShadow: '0 4px 12px rgba(255, 107, 107, 0.3)',
                    }}
                    onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.95)'; e.currentTarget.style.boxShadow = '0 2px 6px rgba(255, 107, 107, 0.3)'; }}
                    onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(255, 107, 107, 0.3)'; }}
                    onTouchStart={(e) => { e.currentTarget.style.transform = 'scale(0.95)'; e.currentTarget.style.boxShadow = '0 2px 6px rgba(255, 107, 107, 0.3)'; }}
                    onTouchEnd={(e) => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(255, 107, 107, 0.3)'; }}
                    title="Delete"
                  >
                    ←
                  </button>
                  <button
                    className="pill-btn-submit"
                    onClick={() => typedAnswer && chooseAnswer(parseInt(typedAnswer))}
                    disabled={!typedAnswer}
                    style={{ padding: '12px 8px', fontSize: '14px', fontWeight: '600', gridColumn: '3 / 5' }}
                  >
                    Submit
                  </button>
                </div>
              </div>
            ) : problem.promptKind === 'compare' && options.every((o) => ['<', '>', '='].includes(o)) ? (
              <CompareChoices options={options} onChoose={chooseAnswer} />
            ) : (
              <div className={`options-grid${options.length === 3 ? ' options-grid-3' : ''}`}>
                {options.map((value) => (
                  <button
                    key={value}
                    className={`option-btn${problem.choiceKind ? ` option-btn-${problem.choiceKind}` : ''}${countLocked ? ' option-btn-waiting' : countDone && problem.promptKind === 'count' && problem.toddler ? ' option-btn-ready' : ''}`}
                    onClick={() => chooseAnswer(value)}
                    disabled={countLocked}
                    aria-label={problem.choiceKind === 'size' ? `The ${value} one` : problem.choiceNames?.[value] || String(value)}
                  >
                    {problem.choiceKind === 'shape' ? (
                      <ShapeIcon shape={value} color={problem.shapeColors[value]} size={problem.toddler ? 110 : 72} />
                    ) : problem.choiceKind === 'size' ? (
                      problem.sizeThing ? (
                        <Thing id={problem.sizeThing} size={value === 'big' ? 150 : 50} />
                      ) : (
                        <span className={`prek-size prek-size-${value}`}>{problem.sizeEmoji}</span>
                      )
                    ) : problem.choiceKind === 'group' && problem.groups?.[value] ? (
                      <span className="prek-group">
                        {Array.from({ length: problem.groups[value].n }, (_, i) => (
                          <Thing key={i} id={problem.groups[value].thing} size={problem.groups[value].n > 4 ? 58 : 72} />
                        ))}
                      </span>
                    ) : problem.choiceKind === 'kana' ? (
                      <span className="kana-choice">
                        {value}
                        <small>{romaji(value)}</small>
                      </span>
                    ) : problem.choiceKind === 'pshape' ? (
                      <PatternShape id={value} color={problem.shapeColor} size={58} />
                    ) : problem.choiceKind === 'thing' || problem.choiceKind === 'emoji' ? (
                      <Thing id={value} size={64} />
                    ) : (
                      <RichText text={value} size={40} />
                    )}
                  </button>
                ))}
              </div>
            )}
            </div>
          </>
        )}


        {view === 'feedback' && problem && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={sessionBack} />
            <ProgressDots current={roundIndex + 1} total={SESSION_ROUNDS} />
            {answerCorrect && problem.promptKind === 'count' && problem.toddler ? (
              <>
                <h2 className="screen-title">
                  {problem.lang === 'ja' ? `${problem.speechAnswer}！ やったね！` : <>Yay, <RichText text={problemAnswerText(problem)} size={36} />!</>}
                </h2>
                <CountCelebration problem={problem} color={ALL_META[problem.op].color} />
                <button className="pill-btn-primary pill-btn-full" onClick={nextProblem}>
                  {roundIndex + 1 >= SESSION_ROUNDS ? tr('Finish', 'おわり') : tr('Next', 'つぎ')} →
                </button>
              </>
            ) : (
            <>
            <div className={`feedback-icon-wrap${answerCorrect ? ' feedback-correct' : ' feedback-incorrect'}`}>
              {answerCorrect && (
                <div className="feedback-confetti" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              )}
              <span className="feedback-icon">{answerCorrect ? <CheckIcon /> : <XIcon />}</span>
            </div>
            <h2 className="screen-title">{answerCorrect ? tr('Great job!', 'すごい！') : tr('Not quite!', 'おしい！')}</h2>
            {/* Right or wrong, the answer is shown and the round moves on (a
                wrong one isn't asked again); Show me how explains it. */}
            <p className="screen-sub">
              {answerCorrect ? tr("That's right!", 'せいかい！') : <RichText text={tr(`You picked ${problem.choiceKind === 'emoji' || problem.choiceKind === 'thing' ? `{{${chosen}}}` : problem.choiceNames?.[chosen] || String(chosen)}. Here's the answer:`, 'こたえは これだよ。')} size={26} />}
            </p>
            <div className="answer-card" style={{ background: ALL_META[problem.op].color }}>
              <div className="answer-equation"><RichText text={problemAnswerText(problem)} size={44} /></div>
              {/* Fractions: the bigger pizza gets eaten, or equal ones slide together. */}
              {compareAfterPicture(problem, ALL_META[problem.op].color) && (
                <div className="answer-picture">{compareAfterPicture(problem, ALL_META[problem.op].color)}</div>
              )}
              {/* Rows & columns: the row and column light up where they meet. */}
              {problem.visual?.kind === 'table' && problem.visual.ask && (
                <div className="answer-picture">
                  <TopicVisual v={{ ...problem.visual, reveal: true }} />
                </div>
              )}
            </div>
            {!answerCorrect &&
              (showHelp ? (
                <ExplainPanel problem={problem} onClose={() => setShowHelp(false)} />
              ) : (
                <button className="help-btn help-btn-soft" onClick={() => { unlockAudio(); setShowHelp(true); }}>
                  <span className="help-btn-icon" aria-hidden="true"><Icon name="hand" /></span>
                  {tr('Show me how', 'やりかたを みせて')}
                </button>
              ))}
            <button className="pill-btn-primary pill-btn-full" onClick={nextProblem}>
              {roundIndex + 1 >= SESSION_ROUNDS ? tr('Finish', 'おわり') : tr('Next problem', 'つぎの もんだい')} →
            </button>
            </>
            )}
          </>
        )}

        {view === 'complete' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={sessionBack} />
            <div className="complete-wrap">
              {/* The party: confetti, and Pip (in their outfit) jumping for joy. */}
              <Confetti />
              <span className="complete-pip">
                <Pip size={110} mood="cheer" wear={closetFor(currentProfile.id).wear} scene />
              </span>
              <h2 className="screen-title">{tr('All done!', 'できた！')}</h2>
              <p className="screen-sub">
                {tr(`You went through ${SESSION_ROUNDS} ${modeLabel} problems.`, `${SESSION_ROUNDS}もん ぜんぶ おわったよ！`)}
              </p>
              <div className="results-score-ring">
                <span className="results-score-number">
                  <CountUp to={sessionCorrect} />
                </span>
                <span className="results-score-total">/ {SESSION_ROUNDS}</span>
              </div>
              {/* "Just for me": the steps mastered in this round, and what's next. */}
              {levelUp && (
                <div className="level-up">
                  <Icon name="rocket" size="44px" />
                  <span>
                    <strong>Level up!</strong> You’ve got {levelUp.got.map((n) => ALL_META[n.topic]?.label || n.topic).join(' and ')}.
                    {levelUp.next && ` Next: ${ALL_META[levelUp.next.topic]?.label || levelUp.next.topic}.`}
                  </span>
                </div>
              )}
              {/* Topics that went up a level by themselves (autoLevel.js). */}
              {topicUps.map((t) => (
                <div key={t.op} className="level-up">
                  <Icon name="rocket" size="44px" />
                  <span>
                    <strong>Level up!</strong> {ALL_META[t.op]?.label || t.op} is now level {t.level}. Great work!
                  </span>
                </div>
              ))}
              {/* The star this round earned (they unlock Pip's outfits). */}
              <p className="star-earned">
                  +1 <span className="closet-star">★</span> ·{' '}
                  {langFor(currentProfile.id) === 'ja'
                    ? `ほし ${stickerCount(currentProfile.id)}こ`
                    : `${stickerCount(currentProfile.id)} ${stickerCount(currentProfile.id) === 1 ? 'star' : 'stars'}`}
                </p>
              {Object.keys(sessionResults).length > 0 && (
                <div className="result-breakdown">
                  <p className="result-label">By operation:</p>
                  {Object.entries(sessionResults).map(([op, results]) => (
                    <div key={op} className="result-row">
                      <span className="result-op-symbol" style={{ background: ALL_META[op].color }}>
                        <Icon name={ALL_META[op].symbol} />
                      </span>
                      <span className="result-op-name">{ALL_META[op].label}</span>
                      <span className="result-numbers">
                        <span className="result-correct"><Icon name="tick" size="0.9em" /> {results.correct}</span>
                        <span className="result-wrong"><Icon name="cross" size="0.9em" /> {results.wrong}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {sessionLog.length > 0 && (
                <button className="pill-btn-secondary pill-btn-full" onClick={() => setView('review')}>
                  Review answers
                </button>
              )}
              {/* What the stars are going towards in Pip's Closet. */}
              {(() => {
                const next = nextItem(currentProfile.id);
                const left = next ? next.need - stickerCount(currentProfile.id) : 0;
                return (
                  <button type="button" className="closet-earned" onClick={() => setView('closet')}>
                    {langFor(currentProfile.id) === 'ja'
                      ? newItems(currentProfile.id).length
                        ? 'ピップの クローゼット：あたらしい ものが あるよ！'
                        : next
                          ? `あと ほし ${left}こで ${next.ja}！`
                          : 'ピップの クローゼット'
                      : newItems(currentProfile.id).length
                        ? "Pip's Closet: something new is unlocked!"
                        : next
                          ? `${left} more ${left === 1 ? 'star' : 'stars'} for Pip's ${next.name}`
                          : "Pip's Closet"}
                  </button>
                );
              })()}
              {/* Come back tomorrow: the streak to keep going, and (iPhone
                  app) a daily reminder a grown-up can set. */}
              {(() => {
                const days = streakDays(currentProfile.id);
                const who = isUntouchedStarter(currentProfile, progress) || /^Player \d+$/.test(currentProfile.name) ? '' : `, ${currentProfile.name}`;
                return (
                  <div className="tomorrow-card">
                    <Pip size={64} mood="wave" />
                    <div className="tomorrow-text">
                      <strong>{tr(`See you tomorrow${who}!`, 'また あしたね！')}</strong>
                      <span>
                        {days >= 2
                          ? tr(`That's ${days} days in a row. Come back tomorrow for ${days + 1}!`, `${days}にち つづいたよ！ あしたも あそぼう！`)
                          : tr('Play again tomorrow to start a streak. Pip will have new problems ready.', 'あしたも あそぶと れんぞくきろくが はじまるよ！')}
                      </span>
                      {canRemind &&
                        (reminder.on ? (
                          <button type="button" className="tomorrow-remind tomorrow-remind-on" onClick={stopReminder}>
                            Reminder on: every day at {hourLabel(reminder.hour)} · Turn off
                          </button>
                        ) : (
                          <button type="button" className="tomorrow-remind" onClick={askReminder}>
                            <Icon name="clock" /> Grown-ups: remind us every day
                          </button>
                        ))}
                      {reminder.denied && <span className="tomorrow-denied">Notifications are off for MathPop. Turn them on in the iPhone's Settings → MathPop.</span>}
                    </div>
                  </div>
                );
              })()}
              <div className="feedback-actions">
                <button className="pill-btn-secondary" onClick={goHome}>
                  Home
                </button>
                <button className="pill-btn-primary" onClick={() => startOperation(operation)}>
                  Play again →
                </button>
              </div>
            </div>
          </>
        )}

        {view === 'review' && (
          <>
            <AppHeader level={level} players={headerPlayers} showBack onBack={() => setView('complete')} />
            <h2 className="screen-title">Review Answers</h2>
            <p className="screen-sub" style={{ marginBottom: '4px' }}>
              {sessionCorrect} / {sessionLog.length} correct
            </p>
            <div className="review-list">
              {sessionLog.map((entry, i) => (
                <div key={i} className={`review-row${entry.correct ? ' review-row-correct' : ' review-row-wrong'}`}>
                  <span className={`review-icon${entry.correct ? ' review-icon-correct' : ' review-icon-wrong'}`}>
                    {entry.correct ? <CheckIcon /> : <XIcon />}
                  </span>
                  <div className="review-body">
                    <p className="review-prompt">
                      {i + 1}. <RichText text={entry.prompt} size={22} />
                    </p>
                    {!entry.correct && <p className="review-your-answer">You answered: <RichText text={String(entry.yourAnswer)} size={22} /></p>}
                    <p className="review-correct-answer"><RichText text={entry.answerText} size={22} /></p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {printPanel && (
          <div className="print-panel-backdrop" onClick={() => setPrintPanel(false)}>
            <div
              className="print-panel"
              role="dialog"
              aria-label="Print a worksheet"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="print-panel-title"><Icon name="printer" /> Print a worksheet</h2>
              <p className="print-panel-sub">
                New {modeLabel} problems at this level, to do on paper.
              </p>
              <div className="print-count" role="radiogroup" aria-label="How many questions">
                {[10, 20].map((n) => (
                  <button
                    key={n}
                    role="radio"
                    aria-checked={printCount === n}
                    className={`print-count-btn${printCount === n ? ' print-count-btn-active' : ''}`}
                    onClick={() => setPrintCount(n)}
                  >
                    {n} questions
                  </button>
                ))}
              </div>
              <label className="print-key-toggle">
                <input type="checkbox" checked={printKey} onChange={(e) => setPrintKey(e.target.checked)} />
                Include an answer key (on its own page)
              </label>
              <button className="pill-btn-primary print-go" onClick={printWorksheet}>
                Print
              </button>
              <button className="print-cancel" onClick={() => setPrintPanel(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {coloringPrint && <ColoringPrint key={coloringPrint.id} pages={coloringPrint.pages} />}
        {printSet && (
          <PrintSheet
            key={printSet.id}
            problems={printSet.problems}
            title={modeLabel.charAt(0).toUpperCase() + modeLabel.slice(1)}
            levelLabel={gradeInfo(level).label}
            withKey={printSet.withKey}
          />
        )}
      </div>
      {islandPop && (
        <div className="handoff-backdrop" role="dialog" aria-modal="true" aria-labelledby="island-pop-title" onClick={() => setIslandPop(false)}>
          <div className="handoff-card" onClick={(e) => e.stopPropagation()}>
            <div className="handoff-icon" aria-hidden="true">
              🏝️
            </div>
            <h2 id="island-pop-title" className="handoff-title">
              Sheet first!
            </h2>
            <p className="handoff-text">Do a math sheet, then build on your island for {minutesPerSheet()} minutes.</p>
            <button
              className="pill-btn-primary pill-btn-full handoff-open"
              onClick={() => {
                setIslandPop(false);
                startSheet();
              }}
            >
              Do a math sheet
            </button>
            <button className="handoff-stay" onClick={() => setIslandPop(false)}>
              Not now
            </button>
          </div>
        </div>
      )}
      {guestMove && (
        <div className="handoff-backdrop" role="dialog" aria-modal="true" aria-labelledby="guest-move-title">
          <div className="handoff-card">
            <div className="handoff-icon" aria-hidden="true">
              <Icon name="family" size="1em" />
            </div>
            <h2 id="guest-move-title" className="handoff-title">
              Move your guest players into your account?
            </h2>
            <p className="handoff-text">
              {guestMove.guests.length === 1
                ? guestMove.guests[0].name
                : `${guestMove.guests
                    .slice(0, -1)
                    .map((p) => p.name)
                    .join(', ')} and ${guestMove.guests[guestMove.guests.length - 1].name}`}
              {guestMove.guests.length === 1 ? ' was' : ' were'} added on this device as a guest. Move{' '}
              {guestMove.guests.length === 1 ? 'them' : 'them all'}, with their grades and progress, into your family
              account?
            </p>
            <button className="pill-btn-primary pill-btn-full handoff-open" onClick={moveGuestPlayers}>
              Move them
            </button>
            <button className="handoff-stay" onClick={keepGuestPlayers}>
              Not now
            </button>
          </div>
        </div>
      )}
      <EmailHandoff />
      {timeWarn && <div className="pt-warn">{langFor(currentProfile.id) === 'ja' ? 'あと 2ふん' : '2 minutes left'}</div>}
      {earnedNote > 0 && <div className="pt-warn pt-earned">You earned {earnedNote} more minutes of games!</div>}
      {timeUp && (
        <TimesUp
          name={currentProfile.name}
          ja={langFor(currentProfile.id) === 'ja'}
          onAdd={() => addTime(currentProfile.id)}
          onTimer={openTimer}
          onSheet={startSheet}
          onHome={() => {
            setUpHome(true);
            goHome();
          }}
        />
      )}
      {gate && (
        <ParentGate
          onPass={() => {
            const then = gate;
            setGate(null);
            then();
          }}
          onCancel={() => setGate(null)}
        />
      )}
      {(plusOffer || (offerDue && view === 'home')) && !showSignup && !gate && !needsPlayerSetup && (
        <PlusOffer
          reason={plusOffer || 'first'}
          name={currentProfile.name !== 'Player 1' ? currentProfile.name : ''}
          onTrial={() => {
            offerLater();
            openPlus('home');
          }}
          onLater={offerLater}
        />
      )}
      {needsPlayerSetup && !showSignup && !gate && <PlayerSetupCard onDone={finishPlayerSetup} />}
      {showSignup && (
        <SignupCard
          trial={trialOffer}
          offline={!online}
          names={profiles.map((p) => p.name).filter((n) => n && n !== 'Player 1')}
          onSignUp={() => signupOpen('sign-up')}
          onSignIn={() => signupOpen('sign-in')}
          onOffline={() => setOfflinePlay(true)}
        />
      )}
      {showWelcome && !showSignup && <WelcomeCard onDone={finishWelcome} onSkip={() => finishWelcome()} />}
      {showRecap && (
        <TrialRecap
          players={profiles}
          daysLeft={trialDaysLeft(plusStatus)}
          topicName={statTopicName}
          onKeep={() => {
            recapDone();
            openPlus('home');
          }}
          onLater={recapDone}
        />
      )}
    </div>
  );
}
