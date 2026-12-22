import React, { useEffect, useMemo, useState } from "react";
import {
  Activity, Bell, BookOpen, CalendarDays, CheckCircle2, ChevronDown,
  ChevronRight, ClipboardCheck, Code2, Folder, GraduationCap, LayoutDashboard,
  LogOut, Menu, Plus, Search, Settings, ShieldCheck, Smartphone, Sparkles,
  Target, Trash2, Users, X, CircleUserRound, LoaderCircle, AlertCircle
} from "lucide-react";
import { supabase, supabaseConfigured } from "./supabase";

const seedProjects = [
  { id: "demo-1", title: "Smart Hospital Website", description: "A hospital management system using HTML, CSS and JavaScript.", status: "In Progress", progress: 60, due_date: "2026-11-02", members: 3 },
  { id: "demo-2", title: "Library Management System", description: "Online library with book tracking and issue/return system.", status: "Not Started", progress: 0, due_date: "2026-11-12", members: 2 },
  { id: "demo-3", title: "Mobile App Prototype", description: "Student task manager app UI design and functionality.", status: "In Progress", progress: 40, due_date: "2026-11-18", members: 4 },
  { id: "demo-4", title: "Group Study Portal", description: "Share notes, resources and discuss with team members.", status: "Not Started", progress: 0, due_date: "2026-11-25", members: 3 }
];
const seedTasks = [
  { id: "task-1", title: "Finish dashboard UI design", completed: true, due_date: "2026-10-12", project_id: "demo-1" },
  { id: "task-2", title: "Prepare project report", completed: false, due_date: "2026-10-14", project_id: "demo-1" },
  { id: "task-3", title: "Review team feedback", completed: false, due_date: "2026-10-15", project_id: "demo-3" }
];

function readLocal(key, fallback) {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function shortDate(date) {
  if (!date) return "No due date";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [loadingAuth, setLoadingAuth] = useState(false);
  const [activePage, setActivePage] = useState("Dashboard");
  const [projects, setProjects] = useState(() => readLocal("ssp_projects", seedProjects));
  const [tasks, setTasks] = useState(() => readLocal("ssp_tasks", seedTasks));
  const [members, setMembers] = useState(() => readLocal("ssp_members", [
    { id: "m1", name: "John Doe", email: "john@example.com", role: "Student" },
    { id: "m2", name: "Ravi Kumar", email: "ravi@example.com", role: "Designer" },
    { id: "m3", name: "Meera Sharma", email: "meera@example.com", role: "Developer" }
  ]));
  const [notifications, setNotifications] = useState(() => readLocal("ssp_notifications", [
    { id: 1, text: "Welcome to your project workspace", time: "Just now", read: false },
    { id: 2, text: "Your project report is coming up", time: "Today", read: false },
    { id: 3, text: "Remember to update task progress", time: "Yesterday", read: true }
  ]));
  const [query, setQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [modal, setModal] = useState(null);
  const [projectForm, setProjectForm] = useState({ title: "", description: "", due_date: "" });
  const [taskForm, setTaskForm] = useState({ title: "", due_date: "", project_id: "" });
  const [memberEmail, setMemberEmail] = useState("");
  const [toast, setToast] = useState("");
  const isAdmin = profile?.role === "admin";

  useEffect(() => {
    writeLocal("ssp_projects", projects);
    writeLocal("ssp_tasks", tasks);
    writeLocal("ssp_members", members);
    writeLocal("ssp_notifications", notifications);
  }, [projects, tasks, members, notifications]);

  useEffect(() => {
    if (!supabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function loadProfileAndData() {
      if (!session?.user) { setProfile(null); return; }
      const user = session.user;
      const fallbackProfile = { id: user.id, name: user.user_metadata?.full_name || user.email?.split("@")[0] || "Student", email: user.email, role: "student" };
      const { data: existing } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (existing) setProfile(existing);
      else {
        const { data: inserted } = await supabase.from("profiles").upsert(fallbackProfile).select().single();
        setProfile(inserted || fallbackProfile);
      }
      const { data: remoteProjects, error: projectError } = await supabase.from("projects").select("*").order("created_at", { ascending: false });
      if (!projectError && remoteProjects) setProjects(remoteProjects);
      const { data: remoteTasks, error: taskError } = await supabase.from("tasks").select("*").order("created_at", { ascending: false });
      if (!taskError && remoteTasks) setTasks(remoteTasks);
      const { data: remoteMembers, error: memberError } = await supabase.from("profiles").select("id, name, email, role");
      if (!memberError && remoteMembers) setMembers(remoteMembers);
    }
    if (supabaseConfigured && session) loadProfileAndData();
  }, [session]);

  const visibleProjects = useMemo(() => projects.filter(p => `${p.title} ${p.description || ""} ${p.status || ""}`.toLowerCase().includes(query.toLowerCase())), [projects, query]);
  const completedTasks = tasks.filter(t => t.completed).length;
  const pendingTasks = tasks.length - completedTasks;
  const unreadCount = notifications.filter(n => !n.read).length;

  function notify(text) {
    setToast(text);
    setNotifications(old => [{ id: Date.now(), text, time: "Just now", read: false }, ...old].slice(0, 10));
    window.setTimeout(() => setToast(""), 3000);
  }

  async function handleAuth(e) {
    e.preventDefault();
    setLoadingAuth(true); setAuthMessage("");
    if (!supabaseConfigured) {
      setAuthMessage("Supabase setup is not complete. Add your URL and key to .env, or use Demo Mode below.");
      setLoadingAuth(false); return;
    }
    try {
      if (authMode === "register") {
        const { error } = await supabase.auth.signUp({ email: authEmail, password: authPassword, options: { data: { full_name: authName } } });
        if (error) throw error;
        setAuthMessage("Registration successful. Check your email if confirmation is enabled, then log in.");
        setAuthMode("login");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (error) throw error;
      }
    } catch (error) { setAuthMessage(error.message || "Could not sign in."); }
    finally { setLoadingAuth(false); }
  }

  function demoLogin(role = "student") {
    setSession({ user: { id: `demo-${role}`, email: role === "admin" ? "admin@demo.local" : "student@demo.local", user_metadata: { full_name: role === "admin" ? "Portal Admin" : "John Doe" } } });
    setProfile({ id: `demo-${role}`, name: role === "admin" ? "Portal Admin" : "John Doe", email: role === "admin" ? "admin@demo.local" : "student@demo.local", role });
    setActivePage("Dashboard");
    notify(`Demo ${role} mode opened`);
  }
  async function logout() {
    if (supabaseConfigured && session && !String(session.user.id).startsWith("demo-")) await supabase.auth.signOut();
    setSession(null); setProfile(null); setActivePage("Dashboard");
  }

  async function saveProject(e) {
    e.preventDefault();
    if (!projectForm.title.trim()) return;
    const item = { title: projectForm.title.trim(), description: projectForm.description.trim(), due_date: projectForm.due_date || null, status: "Not Started", progress: 0, owner_id: profile?.id || null, members: 1 };
    if (supabaseConfigured && session && !String(session.user.id).startsWith("demo-")) {
      const { data, error } = await supabase.from("projects").insert(item).select().single();
      if (error) { notify(`Save failed: ${error.message}`); return; }
      setProjects(old => [data, ...old]);
    } else setProjects(old => [{ ...item, id: `local-${Date.now()}` }, ...old]);
    setProjectForm({ title: "", description: "", due_date: "" }); setModal(null); notify("Project created");
  }

  async function deleteProject(project) {
    if (!window.confirm(`Delete "${project.title}"?`)) return;
    if (supabaseConfigured && session && !String(session.user.id).startsWith("demo-") && !String(project.id).startsWith("local-") && !String(project.id).startsWith("demo-")) {
      const { error } = await supabase.from("projects").delete().eq("id", project.id);
      if (error) { notify(`Delete failed: ${error.message}`); return; }
    }
    setProjects(old => old.filter(p => p.id !== project.id));
    setTasks(old => old.filter(t => t.project_id !== project.id));
    notify("Project deleted");
  }

  async function saveTask(e) {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    const item = { title: taskForm.title.trim(), due_date: taskForm.due_date || null, project_id: taskForm.project_id || null, completed: false, owner_id: profile?.id || null };
    if (supabaseConfigured && session && !String(session.user.id).startsWith("demo-")) {
      const { data, error } = await supabase.from("tasks").insert(item).select().single();
      if (error) { notify(`Save failed: ${error.message}`); return; }
      setTasks(old => [data, ...old]);
    } else setTasks(old => [{ ...item, id: `local-${Date.now()}` }, ...old]);
    setTaskForm({ title: "", due_date: "", project_id: "" }); setModal(null); notify("Task added");
  }

  async function toggleTask(task) {
    const updated = { ...task, completed: !task.completed };
    if (supabaseConfigured && session && !String(session.user.id).startsWith("demo-") && !String(task.id).startsWith("local-") && !String(task.id).startsWith("task-")) {
      const { error } = await supabase.from("tasks").update({ completed: updated.completed }).eq("id", task.id);
      if (error) { notify(`Update failed: ${error.message}`); return; }
    }
    setTasks(old => old.map(t => t.id === task.id ? updated : t));
    notify(updated.completed ? "Task completed!" : "Task reopened");
  }

  async function inviteMember(e) {
    e.preventDefault();
    const email = memberEmail.trim();
    if (!email) return;
    if (members.some(m => m.email?.toLowerCase() === email.toLowerCase())) { notify("This member is already listed"); return; }
    setMembers(old => [...old, { id: `local-${Date.now()}`, name: email.split("@")[0], email, role: "Invited" }]);
    setMemberEmail(""); setModal(null); notify("Member added to local team list");
  }

  if (!session) return <AuthScreen {...{ authMode, setAuthMode, authEmail, setAuthEmail, authPassword, setAuthPassword, authName, setAuthName, authMessage, loadingAuth, handleAuth, demoLogin }} />;

  const nav = [
    { name: "Dashboard", icon: LayoutDashboard }, { name: "My Projects", icon: Folder },
    { name: "Tasks", icon: ClipboardCheck }, { name: "Team", icon: Users },
    { name: "Resources", icon: BookOpen }, ...(isAdmin ? [{ name: "Admin Dashboard", icon: ShieldCheck }] : []),
    { name: "Settings", icon: Settings }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><CalendarDays size={28}/><Settings size={18} className="brand-gear"/></div><div><b>Smart Student</b><span>Project Management Portal</span></div></div>
        <div className="side-nav">{nav.map(item => <button key={item.name} className={`nav-item ${activePage === item.name ? "active" : ""}`} onClick={() => setActivePage(item.name)}><item.icon size={20}/><span>{item.name}</span></button>)}</div>
        <div className="sidebar-bottom"><div className="study-art"><GraduationCap size={44}/><Sparkles size={18}/></div><b>Plan · Build · Succeed</b><p>One step closer to your goals.</p></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setActivePage("Dashboard")}><Menu/></button>
          <div className="search-box"><Search size={19}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search projects, tasks, or members..." /></div>
          <div className="top-actions">
            <div className="relative">
              <button className="icon-button" aria-label="Notifications" onClick={() => {setShowNotifications(!showNotifications);setShowProfileMenu(false)}}><Bell size={20}/>{unreadCount > 0 && <i className="notification-dot">{unreadCount}</i>}</button>
              {showNotifications && <div className="popover notification-pop"><div className="popover-head"><b>Notifications</b><button onClick={() => setNotifications(old => old.map(n => ({...n, read:true})))}>Mark all read</button></div>{notifications.slice(0,5).map(n => <div className={`notification-row ${n.read ? "" : "unread"}`} key={n.id}><span className="mini-dot"/><div><p>{n.text}</p><small>{n.time}</small></div></div>)}</div>}
            </div>
            <div className="relative">
              <button className="user-chip" onClick={() => {setShowProfileMenu(!showProfileMenu);setShowNotifications(false)}}><div className="avatar">{(profile?.name || "J").slice(0,1).toUpperCase()}</div><span><b>{profile?.name || "John Doe"}</b><small>{profile?.role === "admin" ? "Administrator" : "Student"}</small></span><ChevronDown size={16}/></button>
              {showProfileMenu && <div className="popover profile-pop"><p>{profile?.email}</p><button onClick={logout}><LogOut size={16}/> Sign out</button></div>}
            </div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-banner"><div className="welcome-icon"><GraduationCap size={43}/></div><div><h1>Welcome Back, {profile?.name?.split(" ")[0] || "Student"}!</h1><p>Manage your projects, track progress, and achieve your goals.</p></div><div className="welcome-quote">“Small steps<br/>make big progress”<span/></div></section>

          {activePage === "Dashboard" && <>
            <section className="stats-grid">
              <StatCard icon={Folder} label="Total Projects" value={projects.length} note="+ keep building" color="green"/>
              <StatCard icon={ClipboardCheck} label="Completed Tasks" value={completedTasks} note={`${tasks.length} total tasks`} color="blue"/>
              <StatCard icon={Activity} label="Pending Tasks" value={pendingTasks} note="Stay on track" color="orange"/>
              <StatCard icon={Users} label="Team Members" value={members.length} note="Work together" color="purple"/>
            </section>
            <div className="content-grid">
              <div className="primary-column">
                <section className="panel projects-panel"><div className="section-heading"><div><h2>My Projects</h2><p>Your latest workspaces</p></div><button className="text-action" onClick={() => setActivePage("My Projects")}>View All <ChevronRight size={16}/></button></div><ProjectList projects={visibleProjects.slice(0,4)} onDelete={deleteProject}/><button className="add-inline" onClick={() => setModal("project")}><Plus size={17}/> Create a new project</button></section>
                <section className="panel activity-panel"><div className="section-heading"><div><h2>Recent Activity</h2><p>A quick look at your workspace</p></div><Activity size={19} className="muted-icon"/></div>{[
                  {icon: CheckCircle2, color:"green", text: completedTasks ? `You completed ${completedTasks} task${completedTasks === 1 ? "" : "s"}` : "Your next completed task will appear here", time:"Today"},
                  {icon: Folder, color:"blue", text:`You have ${projects.length} project${projects.length === 1 ? "" : "s"} in your workspace`,time:"Today"},
                  {icon: Users, color:"purple", text:`${members.length} team members are listed`,time:"This week"}
                ].map((a,i)=><div className="activity-row" key={i}><span className={`activity-icon ${a.color}`}><a.icon size={15}/></span><span>{a.text}</span><small>{a.time}</small></div>)}</section>
              </div>
              <div className="right-column"><QuickActions onProject={() => setModal("project")} onTask={() => setModal("task")} onMember={() => setModal("member")} onResources={() => setActivePage("Resources")}/><UpcomingTasks tasks={tasks} onToggle={toggleTask}/><div className="encourage-card"><span><Sparkles size={23}/></span><div><b>Great Projects<br/>Build Great Futures!</b><p>Keep going, you're doing amazing!</p></div></div></div>
            </div>
          </>}

          {activePage === "My Projects" && <section className="panel full-panel"><div className="section-heading"><div><h2>My Projects</h2><p>Create and manage your student projects.</p></div><button className="primary-button" onClick={() => setModal("project")}><Plus size={17}/> New Project</button></div><ProjectList projects={visibleProjects} onDelete={deleteProject}/>{visibleProjects.length === 0 && <EmptyState text="No matching projects found."/>}</section>}
          {activePage === "Tasks" && <section className="panel full-panel"><div className="section-heading"><div><h2>Tasks & Progress</h2><p>Tick tasks when you finish them.</p></div><button className="primary-button" onClick={() => setModal("task")}><Plus size={17}/> Add Task</button></div><div className="task-list">{tasks.map(task => <label key={task.id} className={`task-item ${task.completed ? "task-done" : ""}`}><input type="checkbox" checked={!!task.completed} onChange={() => toggleTask(task)}/><span className="task-check"><CheckCircle2 size={17}/></span><span className="task-main"><b>{task.title}</b><small>{shortDate(task.due_date)}{task.project_id ? ` · ${projects.find(p => p.id === task.project_id)?.title || "Project task"}` : ""}</small></span><span className={`status-pill ${task.completed ? "status-done" : "status-pending"}`}>{task.completed ? "Completed" : "Pending"}</span></label>)}{tasks.length === 0 && <EmptyState text="No tasks yet. Add your first task."/>}</div></section>}
          {activePage === "Team" && <section className="panel full-panel"><div className="section-heading"><div><h2>Team Members</h2><p>People working alongside you.</p></div><button className="primary-button" onClick={() => setModal("member")}><Plus size={17}/> Add Member</button></div><div className="member-grid">{members.filter(m => `${m.name} ${m.email}`.toLowerCase().includes(query.toLowerCase())).map((m,i)=><div className="member-card" key={m.id}><div className={`member-avatar avatar-${i%4}`}>{(m.name||m.email||"?").slice(0,1).toUpperCase()}</div><b>{m.name || "Student"}</b><span>{m.email}</span><small>{m.role || "Student"}</small></div>)}</div><p className="helper-note">Demo mode saves team additions in this browser. To invite real accounts, users must register through Supabase Auth.</p></section>}
          {activePage === "Resources" && <section className="panel full-panel"><div className="section-heading"><div><h2>Learning Resources</h2><p>Useful places to plan, learn and build.</p></div></div><div className="resource-grid"><Resource icon={Code2} title="Developer Docs" text="Read the official React documentation." url="https://react.dev/learn"/><Resource icon={Activity} title="Supabase Guides" text="Learn about database, authentication and security." url="https://supabase.com/docs"/><Resource icon={BookOpen} title="GitHub Skills" text="Practice repositories, branches and collaboration." url="https://skills.github.com"/><Resource icon={Target} title="Project Planning" text="Break a big idea into smaller tasks and milestones." url="https://www.atlassian.com/agile/project-management"/></div></section>}
          {activePage === "Admin Dashboard" && isAdmin && <section className="panel full-panel"><div className="section-heading"><div><h2>Admin Dashboard</h2><p>Overview of the demo workspace.</p></div><span className="admin-badge"><ShieldCheck size={16}/> Admin mode</span></div><div className="stats-grid admin-stats"><StatCard icon={Folder} label="All Projects" value={projects.length} color="green"/><StatCard icon={ClipboardCheck} label="All Tasks" value={tasks.length} color="blue"/><StatCard icon={Users} label="Listed Members" value={members.length} color="purple"/><StatCard icon={Bell} label="Notifications" value={notifications.length} color="orange"/></div><h3 className="subheading">Project overview</h3><ProjectList projects={projects} onDelete={deleteProject}/><p className="helper-note">This is a basic student admin view. Set the role securely in Supabase only for trusted administrators; never let users promote themselves.</p></section>}
          {activePage === "Settings" && <section className="panel full-panel"><div className="section-heading"><div><h2>Settings</h2><p>Manage your portal preferences.</p></div></div><div className="settings-row"><div><b>Local browser storage</b><p>Keep demo projects, tasks, members and notifications on this device.</p></div><span className="status-pill status-done">Enabled</span></div><div className="settings-row"><div><b>Data connection</b><p>{supabaseConfigured ? "Supabase environment values are configured." : "Supabase is not configured. Demo mode is available."}</p></div><span className={`status-pill ${supabaseConfigured ? "status-done" : "status-pending"}`}>{supabaseConfigured ? "Connected setup" : "Demo mode"}</span></div><button className="secondary-button" onClick={() => {if(window.confirm("Reset local demo data to the starter examples?")){setProjects(seedProjects);setTasks(seedTasks);setMembers([{id:"m1",name:"John Doe",email:"john@example.com",role:"Student"},{id:"m2",name:"Ravi Kumar",email:"ravi@example.com",role:"Designer"},{id:"m3",name:"Meera Sharma",email:"meera@example.com",role:"Developer"}]);notify("Local demo data reset");}}}>Reset local demo data</button></section>}
        </div>
        <footer className="footer"><span>© 2026 Smart Student Project Management Portal.</span><span>Built with <b>♥</b> for students.</span><span className="footer-links">Learn　·　Create　·　Grow</span></footer>
      </main>

      {modal && <div className="modal-backdrop" onMouseDown={e => {if(e.target === e.currentTarget)setModal(null)}}><div className="modal"><div className="modal-heading"><div><h2>{modal === "project" ? "Create New Project" : modal === "task" ? "Add a Task" : "Add Team Member"}</h2><p>{modal === "project" ? "Give your next idea a home." : modal === "task" ? "Break your work into small steps." : "Add a teammate to your demo list."}</p></div><button className="icon-button" onClick={() => setModal(null)}><X size={19}/></button></div>
        {modal === "project" && <form onSubmit={saveProject} className="form-stack"><label>Project name<input required autoFocus value={projectForm.title} onChange={e=>setProjectForm({...projectForm,title:e.target.value})} placeholder="e.g. Smart Hospital Website"/></label><label>Description<textarea value={projectForm.description} onChange={e=>setProjectForm({...projectForm,description:e.target.value})} placeholder="What will you build?" rows="3"/></label><label>Due date<input type="date" value={projectForm.due_date} onChange={e=>setProjectForm({...projectForm,due_date:e.target.value})}/></label><button className="primary-button full-button" type="submit"><Plus size={17}/> Create Project</button></form>}
        {modal === "task" && <form onSubmit={saveTask} className="form-stack"><label>Task title<input required autoFocus value={taskForm.title} onChange={e=>setTaskForm({...taskForm,title:e.target.value})} placeholder="e.g. Finish project report"/></label><label>Related project<select value={taskForm.project_id} onChange={e=>setTaskForm({...taskForm,project_id:e.target.value})}><option value="">No project selected</option>{projects.map(p=><option value={p.id} key={p.id}>{p.title}</option>)}</select></label><label>Due date<input type="date" value={taskForm.due_date} onChange={e=>setTaskForm({...taskForm,due_date:e.target.value})}/></label><button className="primary-button full-button" type="submit"><Plus size={17}/> Add Task</button></form>}
        {modal === "member" && <form onSubmit={inviteMember} className="form-stack"><label>Team member email<input required type="email" autoFocus value={memberEmail} onChange={e=>setMemberEmail(e.target.value)} placeholder="teammate@example.com"/></label><p className="helper-note">This adds a name to your local team list; it does not send an email invitation.</p><button className="primary-button full-button" type="submit"><Users size={17}/> Add Member</button></form>}
      </div></div>}
      {toast && <div className="toast"><CheckCircle2 size={18}/>{toast}</div>}
    </div>
  );
}

function AuthScreen({authMode,setAuthMode,authEmail,setAuthEmail,authPassword,setAuthPassword,authName,setAuthName,authMessage,loadingAuth,handleAuth,demoLogin}) {
  return <div className="auth-page"><div className="auth-decoration decor-one"/><div className="auth-decoration decor-two"/><div className="auth-card"><div className="auth-brand"><div className="brand-mark"><CalendarDays size={29}/><Settings size={18} className="brand-gear"/></div><div><b>Smart Student</b><span>Project Management Portal</span></div></div><div className="auth-illustration"><div className="auth-illustration-icon"><GraduationCap size={44}/></div><div><span className="eyebrow">YOUR IDEAS, ORGANIZED</span><h1>Plan smarter.<br/>Build something great.</h1><p>One friendly space to manage projects, tasks and your team.</p></div></div><form className="auth-form" onSubmit={handleAuth}><div className="auth-tabs"><button type="button" className={authMode==="login"?"selected":""} onClick={()=>{setAuthMode("login")}}>Sign in</button><button type="button" className={authMode==="register"?"selected":""} onClick={()=>{setAuthMode("register")}}>Create account</button></div><h2>{authMode==="login"?"Welcome back":"Create your account"}</h2><p className="auth-subtitle">{authMode==="login"?"Sign in to continue to your workspace.":"Start organizing your student projects today."}</p>{authMode==="register"&&<label>Full name<input required value={authName} onChange={e=>setAuthName(e.target.value)} placeholder="Your name"/></label>}<label>Email address<input type="email" required value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" minLength="6" required value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="At least 6 characters"/></label>{authMessage&&<div className="auth-message"><AlertCircle size={16}/><span>{authMessage}</span></div>}<button className="primary-button full-button" type="submit" disabled={loadingAuth}>{loadingAuth?<LoaderCircle size={18} className="spin"/>:null}{loadingAuth?"Please wait…":authMode==="login"?"Sign in to Dashboard":"Create account"}<ChevronRight size={17}/></button><div className="demo-divider"><span/>or try a demo<span/></div><div className="demo-buttons"><button type="button" className="secondary-button" onClick={()=>demoLogin("student")}>Student Demo</button><button type="button" className="secondary-button" onClick={()=>demoLogin("admin")}>Admin Demo</button></div><p className="auth-footnote">Demo data stays in this browser. Supabase login requires setup.</p></form></div><div className="auth-copyright">© 2026 Smart Student Portal · Learn · Create · Grow</div></div>;
}

function StatCard({icon:Icon,label,value,note,color}) { return <div className={`stat-card ${color}`}><div className="stat-icon"><Icon size={22}/></div><div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>; }
function ProjectList({projects,onDelete}) {
  const iconFor = (title) => /hospital/i.test(title) ? Code2 : /library/i.test(title) ? BookOpen : /mobile/i.test(title) ? Smartphone : Users;
  return <div className="project-list">{projects.map(project=>{const Icon=iconFor(project.title);const progress=Number(project.progress||0);return <div className="project-row" key={project.id}><div className={`project-icon ${/hospital/i.test(project.title)?"green":/library/i.test(project.title)?"purple":/mobile/i.test(project.title)?"blue":"orange"}`}><Icon size={25}/></div><div className="project-details"><b>{project.title}</b><p>{project.description || "No description added yet."}</p><div className="project-meta"><span><CalendarDays size={13}/>{shortDate(project.due_date)}</span><span><Users size={13}/>{project.members || 1} members</span></div></div><div className="project-progress"><span className={`status-pill ${progress ? "status-progress" : "status-pending"}`}>{project.status || (progress ? "In Progress" : "Not Started")}</span><div className="progress-line"><span style={{width:`${Math.max(0,Math.min(100,progress))}%`}}/></div><small>{progress}%</small></div><button className="delete-project" title="Delete project" onClick={()=>onDelete(project)}><Trash2 size={16}/></button></div>})}</div>;
}
function QuickActions({onProject,onTask,onMember,onResources}) { const actions=[{icon:Plus,text:"Create New Project",fn:onProject},{icon:ClipboardCheck,text:"Add Task",fn:onTask},{icon:Users,text:"Add Team Member",fn:onMember},{icon:BookOpen,text:"View Resources",fn:onResources}];return <section className="panel quick-panel"><h2>Quick Actions</h2>{actions.map(a=><button className="quick-action" key={a.text} onClick={a.fn}><span><a.icon size={17}/></span>{a.text}<ChevronRight size={17} className="quick-arrow"/></button>)}</section>; }
function UpcomingTasks({tasks,onToggle}) { return <section className="panel upcoming-panel"><div className="section-heading"><div><h2>Upcoming Tasks</h2><p>What needs your attention</p></div><CalendarDays size={19} className="muted-icon"/></div><div className="mini-calendar"><div className="calendar-month">Your task list <span>{tasks.filter(t=>!t.completed).length} pending</span></div>{tasks.filter(t=>!t.completed).slice(0,4).map((task,i)=><button className="upcoming-task" key={task.id} onClick={()=>onToggle(task)}><span className={`task-color color-${i%3}`}/><span><b>{task.title}</b><small>{shortDate(task.due_date)}</small></span><ChevronRight size={16}/></button>)}{tasks.every(t=>t.completed)&&<p className="all-done"><CheckCircle2 size={17}/> All tasks completed!</p>}</div></section>; }
function Resource({icon:Icon,title,text,url}) { return <a className="resource-card" href={url} target="_blank" rel="noreferrer"><span><Icon size={23}/></span><b>{title}</b><p>{text}</p><small>Open resource <ChevronRight size={14}/></small></a>; }
function EmptyState({text}) { return <div className="empty-state"><Folder size={27}/><p>{text}</p></div>; }
