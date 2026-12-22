# Smart Student Project Management Portal

A beginner-friendly student dashboard built with **React + Vite + Supabase**, with a modern green interface inspired by the reference image.

## Features
- Login and registration using Supabase Auth
- Student demo and admin demo modes (no account required to preview the interface)
- Create and delete projects
- Add tasks and mark them completed
- Team list and member search
- Admin overview page in demo mode
- Search projects, task and team member data
- Notification dropdown
- Browser localStorage backup for the demo experience
- Responsive layout for desktop and mobile
- Learning resource links

## 1. Install prerequisites
Install:
- Node.js LTS: https://nodejs.org/
- Visual Studio Code: https://code.visualstudio.com/
- Git: https://git-scm.com/

## 2. Open the project
Extract this ZIP, open the `smart-student-project-portal` folder in VS Code, then open Terminal.

Run:
```bash
npm install
```

## 3. Start the website
```bash
npm run dev
```
Open the local URL printed by Vite (usually `http://localhost:5173`).

You can click **Student Demo** or **Admin Demo** to explore without Supabase.

## 4. Connect Supabase (real login and cloud data)
1. Create a project at https://supabase.com/
2. In Supabase, open **SQL Editor**.
3. Open `supabase/schema.sql` from this project, copy its contents into SQL Editor, and run it.
4. In Supabase Project Settings > API (or Connect), copy your project URL and publishable/anon key.
5. Copy `.env.example` to a new file named `.env` in the project root.
6. Fill in your own values:
```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```
7. Stop and restart Vite after editing `.env`:
```bash
npm run dev
```
8. Register a user on the website, then sign in.

**Never put a Supabase `service_role` secret key in frontend code or commit `.env` to GitHub.** The provided starter SQL uses owner-only access for projects and tasks. The demo team list is a simple local list, not a real invitation system.

## 5. Enable admin access safely
After you register the account that should be the administrator, open Supabase SQL Editor and run this with the email replaced by your own trusted account:
```sql
update public.profiles
set role = 'admin'
where email = 'your-trusted-admin@example.com';
```
Sign out and sign back in. Do not allow normal users to choose their own admin role.

## 6. Save project to GitHub
Create an empty repository on https://github.com/ . In the VS Code terminal, from this project folder run:
```bash
git init
git add .
git commit -m "Create Smart Student Project Management Portal"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```
Replace the GitHub URL with your own repository URL. Do not commit `.env`.

## 7. Create a production build
```bash
npm run build
```
Vite creates the production files in the `dist` folder.

## Important notes
- If Supabase is not configured, demo data is saved in this browser using `localStorage`. It does not sync to other devices.
- If Supabase is configured, registered users can use cloud authentication and owner-scoped projects/tasks.
- The demo admin mode is only for preview. It is not secure administrator authentication.
- This is a student project starter, not a finished multi-tenant collaboration service. For real team sharing, add project membership tables and tighter database policies before deployment.
