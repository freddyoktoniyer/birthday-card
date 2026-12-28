# PROJECT: 65th Birthday Digital Invitation Website

## 1. PROJECT OBJECTIVE

Build a premium, modern, elegant, and fully functional digital invitation website for a 65th birthday celebration.

This is not a generic landing page. It must feel like a professionally designed digital invitation card with a sophisticated visual identity and a very simple user experience.

### Primary goals

1. Deliver personalized digital invitations to individual guests.
2. Present birthday celebration information beautifully.
3. Allow guests to confirm attendance with minimal interaction.
4. Collect the number of attendees for each invitation.
5. Provide an administrator dashboard to monitor RSVP responses.
6. Calculate the total number of expected attendees accurately.

### Target audience

Primarily Indonesian adults aged 40 and above.

Important UX consideration:
- The website must be easy to understand without technical knowledge.
- Use familiar Indonesian language.
- Make important information immediately visible.
- Use large and readable typography.
- Keep interactions simple.
- Avoid complicated forms and navigation.

**Core UX principle: A guest should understand the invitation within 5 seconds and complete RSVP within 10–15 seconds.**

---

## 2. TECHNOLOGY STACK

Use the following technology:

### Frontend
- Next.js (App Router).
- TypeScript.
- Tailwind CSS.
- Shadcn/UI where appropriate.
- Lucide Icons.
- Framer Motion for subtle animations only.

### Backend and Database
- Supabase.
- Supabase PostgreSQL.
- Supabase Auth for administrator authentication.
- Supabase Row Level Security (RLS).

### Deployment
- Vercel.
- Supabase hosted database.

Use current stable and compatible package versions.

Do not introduce unnecessary libraries.

---

## 3. DESIGN SYSTEM

### Design concept: MODERN LUXURY

Create a modern luxury birthday invitation with a sophisticated, premium, and timeless appearance.

Visual direction:
- Minimalist luxury.
- Modern editorial design.
- Elegant typography.
- Refined decorative elements.
- Premium event invitation aesthetic.
- Subtle gold accents.

Avoid:
- Childish birthday themes.
- Cartoon illustrations.
- Excessive floral decorations.
- Bright and saturated colors.
- Overly complicated animations.
- Generic SaaS landing page appearance.

### Color palette

| Element | Color |
|---|---|
| Primary Background | #F8F7F3 |
| Secondary Background | #EEEAE2 |
| Champagne Gold | #C6A66B |
| Dark Charcoal | #33312D |
| Secondary Text | #77736C |
| White | #FFFFFF |
| Border | #DED8CC |

Use gold as an accent, not as the primary text color.

### Typography

- Headings: Playfair Display or Cormorant Garamond.
- Body: Inter or Lato.
- Body font size: 16–18px minimum.
- Important event information: 18px or larger.
- Buttons: 16px minimum.

Maintain strong readability and contrast.

### Visual assets

Use high-quality:
- Elegant textures.
- Soft lighting.
- Abstract gold ornaments.
- Minimalist decorative lines.
- Premium editorial imagery.

All decorative elements must support the invitation content rather than compete with it.

---

## 4. WEBSITE ARCHITECTURE

Create two main application areas:

1. Public personalized invitation.
2. Protected administrator dashboard.

Suggested routes:

- `/invite/[token]` — personalized guest invitation.
- `/admin/login` — administrator login.
- `/admin/dashboard` — RSVP overview.
- `/admin/guests` — guest management.
- `/admin/rsvps` — RSVP management.

The invitation must be optimized for mobile devices first.

---

## 5. PUBLIC INVITATION PAGE

### Section A: Opening Experience

Create an elegant opening experience.

Content:

- Small text: "UNDANGAN ISTIMEWA".
- Main heading: "Perayaan Ulang Tahun ke-65".
- Celebrant name: `[NAMA YANG BERULANG TAHUN]`.
- A short and warm invitation message.
- Button: "Buka Undangan".

The opening section should resemble a premium digital invitation card.

Optional:
- Gentle fade-in animation.
- Subtle opening transition.
- Elegant background ornaments.

Do not make the opening animation too long.

Guests must be able to access the invitation immediately.

### Section B: Personalized Greeting

After opening the invitation, display the guest's name.

Example:

"Yth. Bapak/Ibu

Budi Santoso dan Keluarga"

Followed by:

"Dengan penuh sukacita, kami mengundang Bapak/Ibu untuk hadir dalam perayaan ulang tahun ke-65."

The guest name must come from the invitation token.

Requirements:
- Automatically retrieve the correct guest information.
- Display the personalized greeting.
- Support individual guests and family invitations.
- Handle long names gracefully.
- Never expose internal guest IDs or database identifiers in the UI.

If the invitation token is invalid, expired, or unavailable, show a friendly error page.

### Section C: Invitation Message

Display:

"Dengan penuh rasa syukur atas perjalanan kehidupan selama 65 tahun, kami mengundang Bapak/Ibu untuk hadir dan berbagi kebahagiaan dalam perayaan istimewa ini.

Kehadiran Bapak/Ibu akan menjadi sukacita dan kehormatan bagi kami."

Keep the layout clean, centered, and elegant.

### Section D: Event Information

Display event details in a visually prominent layout.

Fields:
- Nama acara.
- Hari dan tanggal.
- Waktu mulai.
- Waktu selesai.
- Nama gedung atau venue.
- Alamat lengkap.

Example placeholder:

Perayaan Ulang Tahun ke-65

Sabtu, [TANGGAL ACARA]

Pukul [JAM MULAI] – [JAM SELESAI]

[LOKASI ACARA]

[ALAMAT LENGKAP]

Add a prominent button:

"Lihat Lokasi"

The button must open Google Maps navigation using the configured venue coordinates or Google Maps URL.

### Section E: Countdown

Add an optional elegant countdown to the event.

Display:
- Hari.
- Jam.
- Menit.
- Detik.

Requirements:
- Calculate based on the event date.
- Use the visitor's local time.
- Hide the countdown after the event has passed.
- Keep the design subtle.

### Section F: RSVP Confirmation

This is the most important feature of the entire application.

Create a very simple and accessible RSVP interaction.

Title:

"Konfirmasi Kehadiran"

Description:

"Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu dapat hadir dalam perayaan ini."

Question:

"Apakah Bapak/Ibu akan hadir?"

Display two large selectable cards:

OPTION 1:
"Ya, Saya Akan Hadir"

OPTION 2:
"Maaf, Saya Tidak Dapat Hadir"

#### If the guest selects ATTENDING:

Show the next question:

"Berapa orang yang akan hadir?"

Provide these options:

- 1 Orang
- 2 Orang
- 3 Orang
- 4 Orang
- 5 Orang

Default selection: none.

The guest must explicitly select an attendee count.

#### If the guest selects NOT ATTENDING:

Hide attendee count options.

Allow the guest to submit immediately.

#### RSVP button

For attending guests:

"Konfirmasi Kehadiran"

For non-attending guests:

"Kirim Konfirmasi"

#### Submission behavior

When the guest submits:
1. Validate the selected attendance status.
2. Validate attendee count when attending.
3. Save the response to Supabase.
4. Associate the response with the correct invitation token.
5. Prevent duplicate RSVP records for the same invitation.
6. Allow a guest to update their response if they revisit their invitation.
7. Show loading feedback during submission.
8. Display appropriate error messages if submission fails.

#### Success state: ATTENDING

"Terima Kasih!"

"Konfirmasi kehadiran Bapak/Ibu telah kami terima.

Kami menantikan kehadiran Bapak/Ibu dalam perayaan istimewa ini."

Display the selected attendee count.

#### Success state: NOT ATTENDING

"Terima Kasih!"

"Terima kasih telah memberikan konfirmasi.

Kami akan tetap mengenang Bapak/Ibu dalam kebahagiaan perayaan ini."

Important:
- Never ask guests to create an account.
- Never require email or password.
- Never require guests to manually enter their name when using a personalized link.
- Never require guests to fill in unnecessary information.

---

## 6. PERSONALIZED INVITATION SYSTEM

Each guest must receive a unique invitation link.

Example:

`https://yourdomain.com/invite/abc123xyz`

The invitation token must:
- Be unique.
- Be randomly generated.
- Be sufficiently difficult to guess.
- Be stored securely in the database.
- Be used to identify the guest invitation.
- Never expose the internal database ID.

When guests open their links:
- Retrieve the correct guest information.
- Display the personalized greeting.
- Retrieve their existing RSVP status if available.
- Allow them to submit or update their response.

One invitation token represents one invitation group.

Example:

Guest: Budi Santoso dan Keluarga.

The guest may confirm:
- 1 attendee.
- 2 attendees.
- 3 attendees.
- 4 attendees.
- 5 attendees.

Each invitation has a configurable maximum attendee count.

For the initial implementation, set the default maximum to 5 people.

Important:
The maximum attendee count must be configurable per invitation from the admin dashboard.

Do not allow guests to exceed their configured maximum.

---

## 7. DATABASE DESIGN

Use Supabase PostgreSQL.

Create appropriate migrations.

### Table: guests

Fields:

- id: UUID primary key.
- invitation_token: unique random token.
- guest_name: text.
- guest_group: text, nullable.
- max_attendees: integer, default 5.
- is_active: boolean, default true.
- created_at: timestamptz.
- updated_at: timestamptz.

### Table: rsvps

Fields:

- id: UUID primary key.
- guest_id: UUID foreign key referencing guests.id.
- attendance_status: text (attending / not_attending).
- attendee_count: integer, nullable.
- submitted_at: timestamptz.
- updated_at: timestamptz.

Database constraints:
- One RSVP record per guest invitation.
- attendee_count must be between 1 and the guest's configured maximum when attending.
- attendee_count must be NULL when not_attending.
- Enforce valid attendance status.
- Use proper foreign key constraints.
- Create useful indexes.

### Table: event_settings

Fields:

- id: UUID primary key.
- event_name: text.
- celebrant_name: text.
- event_date: timestamptz.
- start_time: text.
- end_time: text.
- venue_name: text.
- venue_address: text.
- google_maps_url: text.
- invitation_message: text.
- is_published: boolean.
- updated_at: timestamptz.

The event details must be configurable from the admin dashboard.

---

## 8. ADMIN DASHBOARD

Create a modern, clean, protected admin dashboard.

Administrator authentication must use Supabase Auth.

### Dashboard overview

Display four summary cards:

1. Total Invitations.
2. Confirmed Invitations.
3. Declined Invitations.
4. Total Expected Attendees.

Important calculation:

Total Expected Attendees = SUM(attendee_count) for all attending RSVP records.

Do not calculate the total attendee count by counting RSVP records.

### Guest Management

Create a guest management page.

Features:
- Add guest.
- Edit guest name.
- Delete guest.
- Configure maximum attendee count.
- Activate/deactivate invitation.
- Search guest.
- Generate unique invitation token.
- Generate invitation URL.
- Copy invitation URL.
- Open invitation preview.

### RSVP Management

Display a table with:

- Guest Name.
- Invitation Group.
- Attendance Status.
- Attendee Count.
- Maximum Attendees.
- Submission Date.
- Invitation URL.

Features:
- Search by guest name.
- Filter by attendance status.
- Sort by submission date.
- View guest details.
- Export RSVP data to CSV.

Use clear visual status indicators:

- Hadir.
- Tidak Hadir.
- Belum Konfirmasi.

### Event Settings

Allow administrators to configure:

- Celebrant name.
- Event title.
- Event date.
- Event time.
- Venue.
- Venue address.
- Google Maps URL.
- Invitation message.
- Maximum default attendee count.
- Invitation publication status.

Changes should be reflected on the public invitation page without requiring code changes.

---

## 9. WHATSAPP INVITATION DISTRIBUTION

The system must make it easy for administrators to distribute personalized invitation links through WhatsApp.

In the guest management page, provide:

- Copy invitation link.
- Share via WhatsApp.

Example WhatsApp message:

"Yth. Bapak/Ibu Budi Santoso,

Dengan penuh sukacita, kami mengundang Bapak/Ibu untuk hadir dalam perayaan ulang tahun ke-65 [NAMA].

Informasi lengkap acara dan konfirmasi kehadiran dapat dilihat melalui tautan berikut:

[PERSONALIZED_INVITATION_URL]

Merupakan kebahagiaan bagi kami apabila Bapak/Ibu dapat hadir.

Terima kasih."

Generate the WhatsApp URL using URL encoding.

Do not implement automated bulk WhatsApp messaging unless a proper WhatsApp Business API integration is explicitly configured.

For initial implementation, use WhatsApp click-to-chat.

---

## 10. SECURITY REQUIREMENTS

Security is important because guest information and RSVP responses are private.

Implement:

- Supabase Row Level Security.
- Protected admin routes.
- Server-side authorization.
- Secure invitation token generation.
- Input validation.
- Proper environment variable handling.
- Rate limiting on public RSVP submission.
- Prevent direct access to unauthorized admin data.

Never expose:
- Supabase service role key.
- Admin credentials.
- Private database information.

Public visitors should only be able to retrieve the necessary information for their own invitation token and submit/update their own RSVP.

Do not expose the complete guest list through public API endpoints.

---

## 11. SEO AND SOCIAL SHARING

Configure:
- Page title.
- Meta description.
- Open Graph title.
- Open Graph description.
- Open Graph image.
- WhatsApp link preview.

Suggested title:

"Undangan Ulang Tahun ke-65 [NAMA]"

Suggested description:

"Dengan penuh sukacita, kami mengundang Anda untuk hadir dalam perayaan ulang tahun ke-65 [NAMA]."

Personal invitation links should have an appropriate sharing preview.

Avoid exposing private guest information through Open Graph metadata.

---

## 12. RESPONSIVENESS AND PERFORMANCE

Mobile-first implementation is mandatory.

Test:
- iPhone Safari.
- Android Chrome.
- Desktop Chrome.
- Tablet browsers.

Requirements:
- Responsive layout.
- No horizontal overflow.
- Readable typography.
- Large buttons.
- Proper spacing.
- Optimized images.
- Lazy loading where appropriate.
- Minimal JavaScript where possible.
- Fast page loading.
- Graceful error and loading states.

Avoid heavy 3D effects or animations.

---

## 13. TESTING REQUIREMENTS

Implement and test these scenarios:

### Scenario 1: Attending

- Open a valid personalized invitation.
- Confirm guest name is correct.
- Select "Ya, Saya Akan Hadir".
- Select 2 attendees.
- Submit RSVP.
- Verify database record.
- Verify admin dashboard totals.

### Scenario 2: Not attending

- Open a valid personalized invitation.
- Select "Maaf, Saya Tidak Dapat Hadir".
- Submit RSVP.
- Verify attendee count is NULL.
- Verify admin dashboard totals.

### Scenario 3: Update RSVP

- Open an invitation that already has an RSVP.
- Change attendance status.
- Submit the updated response.
- Verify the existing record is updated instead of creating a duplicate.

### Scenario 4: Attendee limit

- Configure maximum attendees to 3.
- Attempt to submit 4 attendees.
- Verify submission is rejected.

### Scenario 5: Invalid invitation

- Open an invalid invitation token.
- Verify a friendly error page appears.

### Scenario 6: Security

- Attempt to access admin routes without authentication.
- Verify access is denied.
- Attempt to access other guests' private RSVP data.
- Verify access is denied.

---

## 14. DEVELOPMENT EXECUTION PLAN

Work in the following order.

### Phase 1: Project Inspection

- Inspect the existing repository.
- Check framework and dependencies.
- Check current folder structure.
- Check existing Supabase configuration.
- Identify reusable components.
- Do not overwrite existing configurations unnecessarily.

### Phase 2: Design and Frontend

- Build the design system.
- Implement invitation page.
- Implement responsive layout.
- Implement personalized greeting.
- Implement RSVP interaction.
- Implement loading, error, and success states.

### Phase 3: Database and Backend

- Create database migrations.
- Implement Supabase integration.
- Implement invitation token validation.
- Implement RSVP submission.
- Implement RSVP update.
- Configure RLS.

### Phase 4: Admin Dashboard

- Implement admin authentication.
- Implement guest management.
- Implement RSVP management.
- Implement dashboard statistics.
- Implement CSV export.
- Implement WhatsApp sharing.

### Phase 5: Testing and Optimization

- Test complete RSVP flow.
- Test responsive layouts.
- Test database consistency.
- Test security.
- Optimize loading performance.
- Fix all critical bugs.

---

## 15. ACCEPTANCE CRITERIA

The project is considered complete when:

1. A beautiful modern luxury birthday invitation is available.
2. All invitation content is in Indonesian.
3. Guests receive unique personalized invitation URLs.
4. Guest names are automatically displayed.
5. Guests can confirm attendance or decline.
6. Attending guests can select between 1–5 attendees, subject to their invitation limit.
7. RSVP responses are saved to Supabase.
8. Guests can update existing responses.
9. Duplicate RSVP records are prevented.
10. Administrators can manage guests.
11. Administrators can see total expected attendees.
12. Administrators can export RSVP data.
13. Administrators can distribute invitations through WhatsApp.
14. The application is mobile responsive.
15. Public visitors cannot access private guest data or admin functionality.

## FINAL INSTRUCTION

Do not stop after creating a static frontend prototype.

Implement the complete working application, including frontend, Supabase database, RSVP functionality, security policies, and administrator dashboard.

Prioritize simplicity for guests aged 40+, premium visual quality, and reliable RSVP data.

Before finishing:
- Run the application.
- Run available tests.
- Fix build errors.
- Verify all critical user flows.
- Provide setup instructions.
- Provide required environment variables.
- Provide database migration instructions.
- Provide deployment instructions for Vercel and Supabase.

If some event information is not yet available, use clearly marked placeholders and make the values configurable through the admin dashboard.

Start by inspecting the repository and then proceed with implementation.