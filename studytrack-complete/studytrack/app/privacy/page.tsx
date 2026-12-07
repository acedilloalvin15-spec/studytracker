import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal/legal-page'

export const metadata: Metadata = { title: 'Privacy Policy' }

// Change this if you want people to contact a different email address.
const CONTACT_EMAIL = 'acedilloalvin15@gmail.com'

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="December 7, 2026">
      <p>
        Focus Cadence is a free study planner for students. This page explains what information the website collects, why, and
        what you can do about it.
      </p>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li>Your name and email address when you create an account, or when you sign in with Google.</li>
          <li>Your password, if you sign up with email. It is handled by our sign-in provider (Supabase) and stored in a protected form. We cannot read it.</li>
          <li>What you add to the app: subjects, deadlines, class schedule, exams, review plans, and the reviewers you make.</li>
          <li>Notification history and the browser push subscription and time zone for each device where you enable background notifications.</li>
          <li>Teaching examples you choose to save for your own Study Buddie account.</li>
          <li>Files you upload to the Reviewer maker or attach to a Study Buddie chat, only while text is extracted or a reviewer is made.</li>
        </ul>
      </section>

      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To run your account and show you your own deadlines, schedule, and reviewers.</li>
          <li>To send you the email that confirms your address or resets your password.</li>
          <li>To make a reviewer from the file or text you choose to give us.</li>
          <li>To send reminders to devices where you have enabled browser notifications, including when the app is closed.</li>
        </ul>
        <p className="mt-2">We do not sell your information and we do not show ads.</p>
      </section>

      <section>
        <h2>Files, text, and pictures</h2>
        <p>
          The text of material you give the reviewer maker or attach in Study Buddie is extracted on our server when you are online. If the site owner
          has configured an Anthropic API key, Study Buddie sends the extracted text and your request to Anthropic to answer questions or create a reviewer;
          generated reviewers are checked against the extracted text. Without that key, Study Buddie uses its built-in source-based answer and reviewer tools.
          We do not keep the original file or extracted attachment text.
          The Reviewer maker saves its generated reviewer; Study Buddie saves the chat message, reply and attachment filename. Please do not upload private or sensitive documents. If you add a profile picture, we store that
          small picture so it can be shown on your profile.
        </p>
        <p>
          Study Buddie, the study assistant, saves your messages and its replies so you can see your chat later, and you can clear it at any time. Teaching examples you save are private to your account and can be removed in the Teach dialog. When the site owner has configured an Anthropic API key, your current question, up to 10 recent chat messages, the summary and key terms from a selected reviewer, and relevant saved teaching examples may be sent to Anthropic to generate an answer. The assistant may also use Anthropic&apos;s web search tool; relevant search queries and results are processed by that service. Anthropic&apos;s data use is covered by its own terms and privacy policy. Without that key, the assistant does not send chat, reviewer, or teaching content to an AI model; for general questions it sends search terms to Wikipedia and, if that has no answer, DuckDuckGo&apos;s instant answer service. Please do not type passwords or sensitive personal details into the assistant. You can give a reply a thumbs up or thumbs down; we keep that rating to improve the help we give.
        </p>
      </section>

      <section>
        <h2>Services that help us run Focus Cadence</h2>
        <ul>
          <li>Supabase stores accounts, your study data, profile pictures, and your assistant chats.</li>
          <li>Vercel hosts the website.</li>
          <li>GitHub Actions runs the scheduled reminder job. Browser push services deliver notifications to subscribed devices.</li>
          <li>Google provides Google sign-in, if you choose it.</li>
        </ul>
      </section>

      <section>
        <h2>Data saved on your device</h2>
        <p>
          To work offline, the app saves a copy of your latest study data and the pages you opened in your browser. Logging out
          removes that copy from the device.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <ul>
          <li>You can change your name and details in Settings.</li>
          <li>You can turn off push notifications on the Notifications page or in your browser or device settings.</li>
          <li>You can delete your reviewers, tasks, and other items at any time.</li>
          <li>You can delete your whole account in Settings. This permanently removes your data.</li>
        </ul>
      </section>

      <section>
        <h2>Children</h2>
        <p>
          Focus Cadence is meant for students. If you are young, please ask a parent or teacher before you sign up.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We may update this page, and the date at the top will change. Questions about your data? Email{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-primary hover:underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </LegalPage>
  )
}
