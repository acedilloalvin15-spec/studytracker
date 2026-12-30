# Focus Cadence

Focus Cadence is a free study-planning web app that helps students organize their academic responsibilities, manage deadlines, plan weekly classes, prepare for exams, and create study reviewers.

Built with **Next.js**, **Tailwind CSS**, **shadcn/ui**, and **Supabase** for authentication and data storage.

## Repository structure

The application lives in `studytrack-complete/studytrack/`:

| Path | What it holds |
| --- | --- |
| `app/` | Next.js App Router pages and API routes |
| `components/` | React components (shadcn/ui components in `components/ui/`) |
| `lib/` | Core logic: reviewer generator, offline queue, Supabase clients |
| `hooks/` | Shared React hooks |
| `supabase/` | SQL schema and Row Level Security policies for the Supabase SQL editor |
| `public/` | Static assets, service worker, and the Android APK download |

The root `package.json` is an npm workspace, so the usual commands work from the repository root.

## Getting started

1. Install Node.js 20 or newer.
2. Run `npm install` at the repository root (this installs the app workspace).
3. Copy `studytrack-complete/studytrack/.env.example` to `studytrack-complete/studytrack/.env.local` and fill in your Supabase project URL and anon key.
4. Run the SQL files in `studytrack-complete/studytrack/supabase/` in your Supabase project (start with `schema.sql`).
5. Run `npm run dev` and open http://localhost:3000.

Other commands: `npm run build`, `npm run start`, and `npm run lint` (TypeScript check). Pull requests are checked by the CI workflow in `.github/workflows/ci.yml`.

**Deployment note:** when deploying to Vercel, set the project's Root Directory to `studytrack-complete/studytrack` so the app's `vercel.json` and Next.js config are used.

## Features and Functions

### 1. User Accounts and Authentication

- Create an account and log in using an email address and password.
- Supports Google sign-in when it has been enabled for the application.
- Includes forgot-password and reset-password functions.
- Checks email addresses during signup to help block common typing mistakes, temporary email services, and domains that cannot receive email.
- Uses email confirmation to verify that a user can receive messages at the address provided.

### 2. Dashboard

- Shows a summary of the student's academic activities for the day.
- Displays upcoming deadlines.
- Provides an overview of scheduled classes.
- Shows the student's exam review plan.
- Helps students see important study tasks and activities in one place.

### 3. Task and Deadline Management

- Add, edit, delete, and mark deadlines as complete.
- Search and filter tasks.
- Sort tasks to make deadlines easier to organize.
- Keep track of academic requirements and other study-related activities.

### 4. Subject Management

- Add and manage subjects.
- Assign colors to subjects to make them easier to identify throughout the app.

### 5. Weekly Class Schedule

- View classes in a weekly timetable.
- Organize class schedules by subject.
- Keep class information together with other academic plans.

### 6. Exam Review Planner

- Add and manage exams.
- Automatically generate a day-by-day review plan to help students prepare for upcoming exams.

### 7. Reviewer Maker

Students can create study materials from their own learning resources.

- Upload PDF, Word, or text files, or paste text directly.
- Generate a summary, key terms, flashcards, and a practice quiz.
- Create a new set of flashcards or quiz questions when needed.
- Check generated answers against the supplied text before saving. Unsupported answers, duplicate or ambiguous quiz questions, and questions that reveal their own answers are removed.
- The reviewer maker uses built-in text-processing rules and does not require an AI service or AI API key.
- Each saved reviewer contains the generated study materials, not the original uploaded file.

**File and offline limitations:**
- Pasted text and `.txt` files can be processed offline using the same reviewer-generation rules.
- PDF and Word files are processed by the server, require an internet connection, and are not retained.
- Uploaded PDF and Word files must be under 4 MB.
- Scanned pages and pictures inside documents cannot be read by the reviewer maker.

### 8. Calendar

- View deadlines, exams, and classes in a monthly calendar.
- See important academic activities in calendar form.

### 9. Profile and Settings

- Manage profile information.
- Configure reminder preferences.
- Change the app theme.
- Change the account password.
- Access the account deletion function.

### 10. Reminders and Notifications

- View reminders through the notification bell inside the app.
- Manage the email-reminder preference in settings.
- The email-reminder switch stores the user's preference; automatic email delivery is not included.

### 11. Mobile-Friendly and Android App (APK)

- Use Focus Cadence in a desktop or mobile web browser.
- Download and install the Android app (APK) from the profile menu (`Download Android app`) on an Android phone.
- The installed Android app opens in an app-like, full-screen window.

### 12. Offline Access

After the app has first been opened while connected to the internet, Focus Cadence can keep selected information available on the device.

- Previously visited pages can be opened while offline.
- The latest saved deadlines, subjects, class schedule, exams, and reviewers can be viewed.
- An offline notice appears when there is no internet connection.
- Adding, editing, deleting, and generating new reviewers require an internet connection, except that pasted text and `.txt` files can be used with the offline reviewer rules.
- The first visit requires an internet connection.
- Logging out removes the saved copy from that device.
- Offline mode is available on the live production website, not when running the local development server.

## Application Pages

| Page | Main Function |
| --- | --- |
| `/` | Landing page |
| `/signup` | Create a user account |
| `/login` | Log in to an account |
| `/forgot-password` | Request a password reset |
| `/reset-password` | Set a new password |
| `/dashboard` | View today's summary, upcoming deadlines, classes, and review plan |
| `/tasks` | Add, edit, delete, complete, search, filter, and sort deadlines |
| `/subjects` | Manage subjects and their colors |
| `/schedule` | View and manage the weekly class timetable |
| `/review` | Manage exams and view the automatic day-by-day review plan |
| `/reviewers` | Create summaries, key terms, flashcards, and practice quizzes from study materials |
| `/calendar` | View deadlines, exams, and classes in a monthly calendar |
| `/settings` | Manage profile, reminders, theme, password, and account settings |

## Data Privacy and Security

- Supabase is used for authentication and database storage.
- Row Level Security (RLS) protects user data so each student can access only their own rows.
- Reviewer generation does not send study text to an AI service.
- PDF and Word files are processed by the server and are not kept.
- Saved reviewers contain generated study content rather than the original uploaded document.

## Technology Stack

- **Next.js** – web application framework
- **Tailwind CSS** – styling
- **shadcn/ui** – user interface components
- **Supabase** – authentication and database
