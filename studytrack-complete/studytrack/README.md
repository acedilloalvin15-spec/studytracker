# Study Pulse

A free study planner for students: deadlines, weekly class schedule, exam review planner, calendar, and reminders.

Built with Next.js, Tailwind CSS, shadcn/ui, and Supabase (login + database).

## Pages

| Page | What it does |
| --- | --- |
| `/` | Landing page |
| `/signup`, `/login`, `/forgot-password`, `/reset-password` | Accounts (email + password, Google optional) |
| `/dashboard` | Today's summary, upcoming deadlines, classes, and review plan |
| `/tasks` | Add, edit, delete, and complete deadlines; filter, search, sort |
| `/subjects` | Your subjects and their colors |
| `/schedule` | Weekly class timetable |
| `/review` | Exams and the automatic day-by-day review plan |
| `/reviewers` | Upload a PDF, Word, or text file (or paste text) and get a summary, key terms, flashcards, and a practice quiz. Built with simple rules, no AI needed |
| `/calendar` | Monthly view of deadlines, exams, and classes |
| `/notifications` | Upcoming and overdue reminders; mark them as read |
| `/assistant` | Study assistant chat: asks about the app, guides students, and quizzes them on a reviewer |
| `/settings` | Profile, reminders, theme, change password, delete account |

## Set up on your computer (step by step)

1. Install **Node.js 20 or newer** from nodejs.org.
2. Open a terminal in this folder and run: `npm install`
3. Create a free project at **supabase.com**.
4. In Supabase, open **SQL Editor > New query**, paste everything from `supabase/schema.sql`, and click **Run**.
5. In Supabase, open **Project Settings > API** and copy the **Project URL** and the **anon public key**.
6. Copy `.env.example` to a new file named `.env.local`, then paste the two values in.
7. In Supabase, open **Authentication > URL Configuration**. Set **Site URL** to `http://localhost:3000` and add `http://localhost:3000/auth/callback` under **Redirect URLs**.
8. Run `npm run dev` and open http://localhost:3000.
9. Sign up. If Supabase asks you to confirm your email, check your inbox, click the link, then log in.

Tip: while testing, you can turn off **Authentication > Providers > Email > Confirm email** so signup logs you in right away. Turn it back on before launching.

## Put it online (Vercel, step by step)

1. Upload this folder to a new GitHub repository.
2. Go to **vercel.com**, click **Add New > Project**, and pick the repository.
3. Under **Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (and `NEXT_PUBLIC_SITE_URL` with your final web address).
4. Click **Deploy**.
5. Copy your live address (for example `https://studytrack.vercel.app`). In Supabase **Authentication > URL Configuration**, set **Site URL** to it and add `https://YOUR-ADDRESS/auth/callback` under **Redirect URLs**.
6. Open the live site, sign up, and test every page on your phone.

## Optional: Google sign-in

1. In Google Cloud Console, create an **OAuth client ID** (Web application).
2. Add the callback URL shown in Supabase under **Authentication > Providers > Google**.
3. Paste the Client ID and Client Secret into that Supabase page and enable it.

## Optional: "Delete my account" button

Add `SUPABASE_SERVICE_ROLE_KEY` (from Supabase **Project Settings > API**) to your environment variables. Never share this key or put it in browser code. Without it, the button shows a friendly message instead of deleting.

## Good to know

- Reminders appear in the notification bell beside your profile. Opening the notifications page marks the current items as read; users can also mark items individually. The list includes deadlines, exams, personal events, upcoming classes, and study sessions. The "Email reminders" switch only saves your choice; email delivery is not included.
- All data is protected with Row Level Security, so each student only sees their own rows.

For an existing database, run `supabase/notifications.sql` in Supabase SQL Editor to enable notification history, read state, and push subscriptions. New installs get these tables from `supabase/schema.sql`.

To receive reminders while the app is closed, users must enable **Background notifications** once from the notifications page and allow browser notifications. For deployment, generate VAPID keys with `npx web-push generate-vapid-keys`; configure `NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_PRIVATE_KEY`, `WEB_PUSH_SUBJECT`, `CRON_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY` in Vercel. Use the same VAPID public key for the public and server settings. Add GitHub Actions repository secrets `NOTIFICATION_DISPATCH_URL` (the deployed app URL plus `/api/notifications/dispatch`) and `CRON_SECRET` (the same value as in Vercel); the scheduled workflow calls the protected dispatcher every 15 minutes. Task reminders follow the profile lead-time setting, exams remind three days ahead, timed events 30 minutes ahead, untimed events and study sessions at 9 a.m. local time, and classes 15 minutes before start. Keep the VAPID private key, cron secret, and Supabase service-role key server-only. Unique per-user notification keys prevent repeated scheduled runs from creating duplicate records; push messages use the same key to replace duplicate device alerts.

## Study assistant (Study Buddie)

Study Buddie answers greetings and calculations directly, uses help articles for app questions, and can use approved answers and a selected reviewer. Students can attach a PDF, DOCX, TXT, or Markdown file in chat. The server extracts its text without retaining the file or extracted text. When `ANTHROPIC_API_KEY` is configured, Study Buddie can use the extracted text to answer the student's specific question or create a reviewer; generated reviewer content is checked against the source text. The attachment is sent to Anthropic for that request. Without the key, the app uses its built-in source-based answer and reviewer tools. Students can also open **Teach** in the assistant chat to save private keyword-and-answer examples for their own account; matching examples are used directly, and relevant examples can guide the AI model when configured. Students can review and remove their examples at any time. This is personalized knowledge, not automatic model fine-tuning: thumbs-up/down feedback is saved but does not change answers by itself.

To enable stronger open-ended answers and live web search, set the server-only `ANTHROPIC_API_KEY` environment variable; `ASSISTANT_MODEL` can optionally select a model. Without an API key, it falls back to its built-in facts and Wikipedia/DuckDuckGo lookups. Anthropic API usage and web searches may incur charges. Never expose the key in client-side code.

New installs get the assistant tables from `supabase/schema.sql`. For an existing database, run `supabase/assistant-knowledge.sql` in Supabase SQL Editor to enable curated answers, personal teachings, and anonymous unanswered-question collection. If those assistant tables already exist, you can instead run `supabase/assistant-teachings.sql` to add just the personal teaching feature. To review common unanswered questions, use:

```sql
select question, count(*) as reports
from public.assistant_unanswered
group by question
order by reports desc;
```

After verifying an answer, add it to `assistant_knowledge` so matching questions can use it:

```sql
insert into public.assistant_knowledge (keywords, answer)
values (array['study plan', 'weekly study schedule'], 'Your verified answer here.');
```

Only add accurate, non-sensitive answers. These curated answers are shared with all authenticated students. Unanswered questions are stored without a user ID, but may still contain details students included in their text.

## Reviewer maker (no AI)

The reviewer maker runs **without any AI and needs no API key or setup**. It reads headings, glossary lines, definitions, names, dates and numbers in the student's text and builds the summary, key terms, flashcards and quiz from them, so every answer is copied from the student's own notes. The "New quiz" and "New flashcards" buttons work the same way.

**Accuracy check** (`lib/reviewer-verify.ts`): before a reviewer is saved, every answer is compared with the student's text. Unsupported answers, duplicate or ambiguous quiz questions, and questions that give away their own answer are dropped.

- The text is processed on our own server (or on the phone when offline) and is not sent to any AI service. Each reviewer keeps only the generated content, never the original file.
- Offline, pasted text and `.txt` files use the same rules on the phone.
- PDF and Word files are read by the server (no file is kept) and need internet. Files must be under 4 MB (a Vercel limit). Scanned pages and pictures can't be read.

## Using Study Pulse on an Android phone

Study Pulse works in any phone browser, and it can be installed like an app:

1. Open your live website in **Chrome** on the Android phone and log in.
2. Tap the **three dots** at the top right.
3. Tap **Install app** (or **Add to Home screen**), then tap **Install**.
4. Open Study Pulse from the new icon on the home screen. It opens full screen like a normal app.

It needs an internet connection to load and save data.

## Real email addresses only

Study Pulse checks the email twice:

1. **Before signup** (`/api/auth/check-email`): it blocks typos like `gmial.com`, common temporary-inbox sites, and domains that do not exist or cannot receive email.
2. **After signup**: the student must click the confirmation link we email them. An address that does not exist can never be confirmed, so it can never log in. This is the part that truly proves the email is real.

To turn the confirmation on:

1. In Supabase, open **Authentication > Sign In / Providers > Email** and turn **Confirm email** ON, then **Save**.
2. Set up your own email sender, because Supabase's built-in sender only emails your own team members and is limited to about 2 emails per hour. Open **Authentication > Emails > SMTP Settings**, turn on **Enable custom SMTP**, and enter the details from an email service such as Brevo. Use the SMTP login and SMTP key the service gives you, plus a sender email you verified with that service.
3. Test with a second real email address: sign up, open the email, click the link, then log in.

Notes: no website can know an address is real without sending a message to it, which is why the confirmation email matters. The list of temporary-inbox sites is a short one, not complete.

## Using Study Pulse offline

- The app saves the pages you open and your latest deadlines, subjects, schedule, exams, and reviewers on the device.
- Without internet, you can still open pages you have visited before and read your saved data. An "You're offline" note appears.
- Adding, editing, deleting, and making new reviewers need internet.
- Open the app once online first, so there is something to save. The first visit always needs internet.
- Logging out removes the saved copy from that device.
- Offline mode only runs on the live (production) site, not in `npm run dev`.
