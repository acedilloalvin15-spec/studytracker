// The assistant answers from these help articles first, so its answers about Focus Cadence stay accurate.
// Edit or add articles here. Each article has keywords that help find it for a question.

export type HelpArticle = {
  id: string
  title: string
  keywords: string[]
  body: string
}

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'getting-started',
    title: 'Getting started with Focus Cadence',
    keywords: ['start', 'begin', 'new', 'setup', 'set up', 'first', 'signup', 'sign up', 'account', 'login', 'log in'],
    body: `Focus Cadence is a study planner for students. To begin, create an account with your email or sign in with Google.
A good first step is to add your subjects, then add your class schedule, then add tasks and exams. The dashboard shows what is due soon.`,
  },
  {
    id: 'subjects',
    title: 'Subjects',
    keywords: ['subject', 'subjects', 'class', 'course', 'color', 'colour'],
    body: `The Subjects page lists your subjects. Each subject has a name and a color, so its tasks, exams and reviewers are easy to spot.
Add a subject before you add tasks or a reviewer that belongs to it.`,
  },
  {
    id: 'schedule',
    title: 'Weekly class schedule',
    keywords: ['schedule', 'timetable', 'class time', 'weekly', 'monday', 'tuesday', 'classes'],
    body: `The Schedule page is your weekly class timetable. Add each class with its subject, day and time.
Your classes also appear on the Calendar and the Dashboard.`,
  },
  {
    id: 'tasks',
    title: 'Tasks and deadlines',
    keywords: ['task', 'tasks', 'deadline', 'due', 'assignment', 'homework', 'todo', 'to do', 'complete', 'mark done', 'checkbox'],
    body: `The Tasks page holds your assignments and to-dos. Each task can have a subject, a due date and a done checkbox.
Tasks due soon show on the Dashboard, and reminders appear in the notification bell.`,
  },
  {
    id: 'exams-and-review-plan',
    title: 'Exams and the review plan',
    keywords: ['exam', 'exams', 'test', 'quiz', 'review plan', 'study plan', 'review', 'revise', 'revision', 'plan', 'prepare'],
    body: `The Review page lets you add an exam with its date and subject. Focus Cadence then makes a day-by-day review plan,
spreading study sessions over the days before the exam. Mark a session as done when you finish it.`,
  },
  {
    id: 'reviewer-maker',
    title: 'Reviewer maker',
    keywords: ['reviewer', 'reviewers', 'notes', 'upload', 'pdf', 'word', 'docx', 'txt', 'summary', 'key terms', 'paste', 'make a reviewer', 'create reviewer'],
    body: `The Reviewer page turns your notes into a study reviewer. Upload a PDF, Word (.docx) or text (.txt) file, or paste your text.
Choose how many quiz questions you want (5, 10 or 15). Focus Cadence then builds a summary, key terms, flashcards and a practice quiz.
The reviewer is made with simple rules, not AI, so every answer comes from your own text.
Files must be under 4 MB. Scanned pages and pictures cannot be read. Save your PDF as a text-based file if it does not work.
You can make new quiz questions or flashcards from the same reviewer with the New quiz and New flashcards buttons.`,
  },
  {
    id: 'calendar',
    title: 'Calendar',
    keywords: ['calendar', 'month', 'month view', 'deadlines', 'view'],
    body: `The Calendar page shows deadlines, exams, weekly classes, planned review sessions and personal events in a monthly view. Select a day to see its schedule, and add, edit or remove personal events from the calendar.`,
  },
  {
    id: 'reminders',
    title: 'Reminders and notifications',
    keywords: ['reminder', 'reminders', 'notification', 'notifications', 'bell', 'alert', 'alerts', 'email reminder'],
    body: `Reminders appear in the notification bell inside the app. You can choose when to be reminded in Settings:
three days before, one day before, or on the due day.
The Email reminders switch only saves your choice. Emails are not sent yet.`,
  },
  {
    id: 'settings-and-account',
    title: 'Settings, profile and account',
    keywords: ['settings', 'profile', 'password', 'theme', 'dark mode', 'light mode', 'avatar', 'picture', 'delete account', 'delete my account', 'change password', 'name'],
    body: `The Settings page lets you update your profile, school and year level, reminder preferences and theme (light or dark).
You can change your password there too. You can add a profile picture, and you can delete your account. Deleting your account removes your study data.`,
  },
  {
    id: 'offline-and-install',
    title: 'Using Focus Cadence offline and on your phone',
    keywords: ['offline', 'no internet', 'install', 'app', 'android', 'phone', 'apk', 'iphone', 'home screen', 'pwa', 'sync'],
    body: `Focus Cadence works as a web app. You can install it on your phone's home screen from the browser menu, or download the Android app from the site.
Some things work offline: you can view your data, and changes you make offline are saved and synced when you are back online.
Making a reviewer from a PDF or Word file needs internet. Pasted text and .txt files work offline.`,
  },
  {
    id: 'privacy-and-data',
    title: 'Privacy and your data',
    keywords: ['privacy', 'data', 'safe', 'secure', 'security', 'share', 'private', 'who can see', 'delete data'],
    body: `Only you can see your study data. Your data is protected so each student sees only their own information.
Do not upload private or sensitive documents. We do not keep the original file you upload to make a reviewer.
You can read the full Privacy Policy on the privacy page, and you can delete your account in Settings.`,
  },

  // ---- Step-by-step how-tos (phrases here are matched as a whole and score higher) ----
  {
    id: 'howto-add-subject',
    title: 'How to add a subject',
    keywords: ['add subject', 'create subject', 'new subject', 'make subject', 'edit subject', 'delete subject', 'remove subject', 'subject color', 'subject colour'],
    body: `To add a subject:
1. Open Subjects. On a computer it is in the side menu. On a phone, tap your profile picture (top right) and choose Subjects.
2. Tap Add subject.
3. Type the subject name. You can also add the teacher and pick a color.
4. Tap Add subject to save.
To change or remove one later, use the edit or delete button on its card. I can't add it for you, but it only takes a moment.`,
  },
  {
    id: 'howto-add-task',
    title: 'How to add a task or deadline',
    keywords: ['add task', 'create task', 'new task', 'add assignment', 'add homework', 'add deadline', 'edit task', 'delete task', 'remove task', 'mark task done', 'complete task', 'finish task'],
    body: `To add a task:
1. Open Tasks (bottom bar on a phone) and tap Add task. You can also tap Add task on the Dashboard.
2. Type a title, choose the subject, the priority, the due date and the due time. Notes are optional.
3. Save it.
Tick the checkbox next to a task when it is done. To edit or delete a task, open it from the Tasks page. Add the subject first if you have none yet.`,
  },
  {
    id: 'howto-add-class',
    title: 'How to add a class to your schedule',
    keywords: ['add class', 'create class', 'new class', 'add schedule', 'class schedule', 'edit class', 'delete class', 'remove class', 'timetable'],
    body: `To add a class:
1. Open Schedule (bottom bar on a phone).
2. Tap Add class (or the plus button on the day you want).
3. Choose the subject and the day, then set when it starts and ends. The room is optional.
4. Save it.
Your classes then show on the Schedule, the Calendar and the Dashboard. You need at least one subject first.`,
  },
  {
    id: 'howto-add-exam',
    title: 'How to add an exam and get a review plan',
    keywords: ['add exam', 'create exam', 'new exam', 'exam date', 'review plan', 'study plan', 'review schedule', 'edit exam', 'delete exam'],
    body: `To add an exam:
1. Open Review (bottom bar on a phone).
2. Tap Add exam.
3. Choose the subject, the exam date and, if you like, an exam name.
4. Save it. Focus Cadence then builds a day-by-day review plan before the exam.
When you finish a review session, mark it as done. If your plan looks old, update it from the Review page.`,
  },
  {
    id: 'howto-make-reviewer',
    title: 'How to make a reviewer from your notes',
    keywords: ['make reviewer', 'create reviewer', 'new reviewer', 'reviewer maker', 'upload notes', 'upload pdf', 'flashcards', 'flashcard', 'practice quiz', 'key terms'],
    body: `To make a reviewer:
1. Open Reviewer (side menu on a computer, or your profile menu on a phone).
2. Under Make a new reviewer, upload a PDF, Word (.docx) or text (.txt) file, or paste your notes.
3. Choose how many quiz questions you want (5, 10 or 15) and start.
You get a summary, key terms, flashcards and a practice quiz built only from your own text. Files must be under 4 MB, and scanned pictures can't be read. Then pick that reviewer in this chat and ask me to quiz you.`,
  },
  {
    id: 'howto-theme',
    title: 'How to change dark mode or the theme',
    keywords: ['dark mode', 'light mode', 'theme', 'night mode', 'change theme', 'appearance', 'dark theme'],
    body: `The theme is in Settings. Open Settings, find the Appearance card and choose Light, Dark or System. System follows your phone's setting.`,
  },
  {
    id: 'howto-password-profile',
    title: 'How to change your password, name or picture',
    keywords: ['change password', 'reset password', 'forgot password', 'change name', 'profile picture', 'avatar', 'change picture', 'school', 'year level', 'update profile'],
    body: `Open Settings.
- Profile: change your name, school, year level and profile picture.
- Change password: type a new password and save.
If you forgot your password, use Forgot password on the login page and follow the link sent to your email.`,
  },
  {
    id: 'howto-logout-delete',
    title: 'How to log out or delete your account',
    keywords: ['log out', 'logout', 'sign out', 'delete account', 'delete my account', 'remove account', 'close account'],
    body: `To log out, tap your profile picture (top right) and choose Log out. Logging out also removes the offline copy of your data from that device.
To delete your account, open Settings and use the Delete account card at the bottom. This removes your study data and can't be undone.`,
  },
  {
    id: 'howto-install',
    title: 'How to install the app on your phone',
    keywords: ['install app', 'install', 'add to home screen', 'home screen', 'download app', 'android app', 'apk', 'pwa'],
    body: `On Android, open the site in Chrome, tap the three dots menu and choose Add to Home screen (or Install app). You can also tap your profile picture and choose Download Android app.
On iPhone, open the site in Safari, tap the Share button and choose Add to Home Screen.`,
  },
  {
    id: 'about-assistant',
    title: 'About Study Buddie',
    keywords: ['study buddie', 'assistant', 'chatbot', 'what can you do', 'who are you', 'your name', 'help me', 'features'],
    body: `I'm Study Buddie, the Focus Cadence assistant. I can: explain school topics (math, science, history, English, computers and more), do quick calculations, look things up on the web, show you how to use any page of the app step by step, give study tips, and quiz you on a reviewer (pick one at the bottom of the chat).
I can't change your data for you (like adding a task), but I can tell you exactly where to tap. Tap the thumbs down on a weak answer so it can be improved.`,
  },
  {
    id: 'notifications-bell',
    title: 'Notifications and reminders',
    keywords: ['notification bell', 'bell', 'remind me', 'reminder time', 'reminders settings', 'email reminders', 'due soon'],
    body: `Reminders show in the bell at the top of the app. In Settings, under Reminders, choose three days before, one day before, or on the due day. The email reminders switch only saves your choice. Emails are not sent yet.`,
  },
]

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'on', 'for', 'is', 'are', 'was', 'be', 'i', 'my', 'me', 'how',
  'do', 'does', 'can', 'what', 'where', 'when', 'why', 'it', 'this', 'that', 'with', 'at', 'from', 'your', 'you',
  'please', 'help', 'want', 'need', 'make', 'get', 'use',
])

const FILLER = /\b(a|an|the|my|new|your|our|some|any|another|please)\b/g

/** Light plural handling so "subjects" matches "subject". */
function stem(w: string): string {
  return w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
    .map(stem)
}

/** Lower-cases, drops filler words ("a", "the", "my"...) and extra spaces so "add a subject" matches "add subject". */
export function normalizeQuestion(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(FILLER, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Scores keyword lists against a question. Phrases (two or more words) match as a whole and count 4,
 * single words count 2. Used by the help articles, the built-in facts and the teachable answers.
 */
export function scoreKeywords(question: string, keywords: string[]): number {
  const normalized = ` ${normalizeQuestion(question)} `
  const wordSet = new Set(normalized.split(' ').filter(Boolean).map(stem))
  let score = 0
  for (const raw of keywords) {
    const kw = normalizeQuestion(raw)
    if (!kw) continue
    if (kw.includes(' ')) {
      if (normalized.includes(` ${kw} `) || normalized.includes(` ${kw}s `)) score += 4
    } else if (wordSet.has(stem(kw))) {
      score += 2
    }
  }
  return score
}

/** Picks the help articles that best match a question. Simple keyword scoring, no AI needed. */
export function findHelpArticles(question: string, limit = 3): HelpArticle[] {
  const words = new Set(tokenize(question))

  const scored = HELP_ARTICLES.map((article) => {
    let score = scoreKeywords(question, article.keywords)
    for (const word of tokenize(article.title)) if (words.has(word)) score += 1
    return { article, score }
  })

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.article)
}

/** The single best help article for a question, with its score (4 or more means a phrase matched). */
export function findHelpArticle(question: string): { article: HelpArticle; score: number } | null {
  let best: { article: HelpArticle; score: number } | null = null
  const words = new Set(tokenize(question))
  for (const article of HELP_ARTICLES) {
    let score = scoreKeywords(question, article.keywords)
    for (const word of tokenize(article.title)) if (words.has(word)) score += 1
    if (score > 0 && (!best || score > best.score)) best = { article, score }
  }
  return best
}
