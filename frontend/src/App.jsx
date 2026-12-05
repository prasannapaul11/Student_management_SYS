import { useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { Bell, Building2, ChevronLeft, ChevronRight, Download, GraduationCap, LayoutDashboard,
  LogOut, Menu, Pencil, Plus, Search, Settings, Trash2, Upload, Users, X, Eye, EyeOff } from 'lucide-react'
import { BarChart, Bar, CartesianGrid, LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from 'recharts'
import { Toaster, toast } from 'react-hot-toast'
import api from './api'

const statusClass = { Active: 'success', Graduated: 'primary', Inactive: 'neutral', Suspended: 'danger' }

function Login() {
  const navigate = useNavigate()
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ email: 'admin@studentsphere.edu', password: 'Admin@123' })
  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post('/api/auth/login', form)
      localStorage.setItem('studentsphere_token', data.access_token)
      localStorage.setItem('studentsphere_user', JSON.stringify(data.user))
      navigate('/dashboard')
      toast.success('Welcome back')
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Unable to sign in')
    } finally {
      setLoading(false)
    }
  }
  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="brand-mark"><GraduationCap /></div>
        <h1>StudentSphere</h1>
        <p>Smart Student Administration</p>
        <div className="login-illustration">
          <Users />
          <div><strong>24</strong><span>Active records</span></div>
        </div>
      </section>
      <section className="login-form-panel">
        <form className="login-card" onSubmit={submit}>
          <div className="login-heading"><p>Welcome back</p><h2>Sign in to your account</h2></div>
          <label>Email address<input type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></label>
          <label>Password
            <div className="password-input"><input type={show ? 'text' : 'password'} required value={form.password} onChange={e => setForm({...form, password: e.target.value})} /><button type="button" onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</button></div>
          </label>
          <button className="primary login-button" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
          <div className="demo-note">Demo: admin@studentsphere.edu / Admin@123</div>
        </form>
      </section>
    </main>
  )
}

function Layout({ children }) {
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const user = JSON.parse(localStorage.getItem('studentsphere_user') || '{}')
  function logout() { localStorage.clear(); navigate('/login') }
  const links = [
    ['/dashboard', LayoutDashboard, 'Dashboard'], ['/students', Users, 'Students'],
    ['/departments', Building2, 'Departments'], ['/settings', Settings, 'Settings'],
  ]
  return (
    <div className={`app-shell ${collapsed ? 'collapsed' : ''}`}>
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand"><div className="brand-mark small"><GraduationCap /></div>{!collapsed && <b>StudentSphere</b>}</div>
        <nav>{links.map(([to, Icon, label]) => <NavLink key={to} to={to} onClick={() => setMobileOpen(false)}><Icon /><span>{label}</span></NavLink>)}</nav>
        <button className="collapse-button" onClick={() => setCollapsed(!collapsed)}><ChevronLeft /></button>
      </aside>
      {mobileOpen && <button className="mobile-overlay" onClick={() => setMobileOpen(false)} />}
      <section className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)}><Menu /></button>
          <div className="global-search"><Search /><input placeholder="Search students, departments..." /></div>
          <div className="topbar-actions"><button className="icon-button notification"><Bell /><i /></button><button className="profile-button"><div className="avatar">AD</div><div><strong>Administrator</strong><span>{user.email}</span></div></button><button className="icon-button" onClick={logout} title="Logout"><LogOut /></button></div>
        </header>
        <main className="content">{children}</main>
      </section>
    </div>
  )
}

function PageHeader({ title, subtitle, action }) {
  return <div className="page-header"><div><p className="breadcrumb">Administration / {title}</p><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>
}

function Dashboard() {
  const [summary, setSummary] = useState({})
  const [departments, setDepartments] = useState([])
  const [years, setYears] = useState([])
  const [activity, setActivity] = useState([])
  useEffect(() => {
    Promise.all([api.get('/api/dashboard/summary'), api.get('/api/dashboard/department-statistics'),
      api.get('/api/dashboard/year-statistics'), api.get('/api/dashboard/recent-activity')])
      .then(([a,b,c,d]) => { setSummary(a.data); setDepartments(b.data); setYears(c.data); setActivity(d.data) })
      .catch(() => toast.error('Could not load dashboard data'))
  }, [])
  const cards = [
    ['Total Students', summary.total_students, Users, 'blue'],
    ['Active Students', summary.active_students, GraduationCap, 'green'],
    ['Graduated Students', summary.graduated_students, GraduationCap, 'violet'],
    ['Departments', summary.total_departments, Building2, 'orange'],
  ]
  const pieData = [
    { name: 'Active', value: summary.active_students || 0 }, { name: 'Graduated', value: summary.graduated_students || 0 },
    { name: 'Inactive', value: summary.inactive_students || 0 }, { name: 'Suspended', value: summary.suspended_students || 0 },
  ]
  const colors = ['#2f66df','#8b5cf6','#94a3b8','#ef4444']
  return (
    <Layout>
      <PageHeader title="Dashboard" subtitle="Overview of students and academic activity" />
      <div className="metric-grid">{cards.map(([label,value,Icon,color]) => <div className="metric-card" key={label}><div className={`metric-icon ${color}`}><Icon /></div><div><p>{label}</p><strong>{value ?? '—'}</strong></div></div>)}</div>
      <div className="analytics-grid">
        <div className="card chart-card"><div className="card-header"><div><h3>Enrollment by Department</h3><p>Students per department</p></div></div><ResponsiveContainer width="100%" height={250}><BarChart data={departments}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis/><Tooltip/><Bar dataKey="students" fill="#2f66df" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>
        <div className="card chart-card"><div className="card-header"><div><h3>Student Status</h3><p>Current distribution</p></div></div><ResponsiveContainer width="100%" height={250}><PieChart><Pie data={pieData} dataKey="value" innerRadius={58} outerRadius={88} paddingAngle={3}>{pieData.map((_,i)=><Cell key={i} fill={colors[i]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div>
      </div>
      <div className="bottom-grid">
        <div className="card chart-card"><div className="card-header"><div><h3>Year-wise Distribution</h3><p>Students by academic year</p></div></div><ResponsiveContainer width="100%" height={220}><LineChart data={years}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="year" tick={{fontSize:11}}/><YAxis/><Tooltip/><Line type="monotone" dataKey="students" stroke="#2f66df" strokeWidth={3} /></LineChart></ResponsiveContainer></div>
        <div className="card activity-card"><div className="card-header"><div><h3>Recent Activity</h3><p>Latest administrative actions</p></div></div><div className="activity-list">{activity.length ? activity.map(log => <div className="activity-item" key={log.id}><div className="activity-dot"/><div><strong>{log.action}</strong><p>{log.description}</p><span>{new Date(log.timestamp).toLocaleString()}</span></div></div>) : <div className="empty">No recent activity</div>}</div></div>
      </div>
    </Layout>
  )
}

function StudentModal({ student, departments, onClose, onSaved }) {
  const empty = { student_id:'', full_name:'', email:'', phone:'', gender:'Male', date_of_birth:'', department_id:'', course:'', academic_year:'Year 1', semester:1, admission_year:new Date().getFullYear(), address:'', status:'Active' }
  const [form, setForm] = useState(student ? {...student, department_id:student.department_id, date_of_birth:student.date_of_birth||''} : empty)
  async function submit(e) {
    e.preventDefault()
    try {
      if (student) await api.put(`/api/students/${student.student_id}`, form)
      else await api.post('/api/students', form)
      toast.success(student ? 'Student updated' : 'Student created')
      onSaved()
    } catch (error) { toast.error(error.response?.data?.detail || 'Could not save student') }
  }
  const set = (key, value) => setForm({...form,[key]:value})
  return <div className="modal-backdrop"><div className="modal"><div className="modal-header"><div><h2>{student ? 'Edit Student' : 'Add New Student'}</h2><p>Enter the student's personal and academic details</p></div><button className="icon-button" onClick={onClose}><X /></button></div><form onSubmit={submit} className="form-grid">
    <label>Student ID<input required value={form.student_id} onChange={e=>set('student_id',e.target.value)} /></label>
    <label>Full Name<input required value={form.full_name} onChange={e=>set('full_name',e.target.value)} /></label>
    <label>Email<input type="email" required value={form.email} onChange={e=>set('email',e.target.value)} /></label>
    <label>Phone<input required value={form.phone} onChange={e=>set('phone',e.target.value)} /></label>
    <label>Gender<select value={form.gender} onChange={e=>set('gender',e.target.value)}><option>Male</option><option>Female</option><option>Other</option></select></label>
    <label>Date of Birth<input type="date" value={form.date_of_birth} onChange={e=>set('date_of_birth',e.target.value||null)} /></label>
    <label>Department<select required value={form.department_id} onChange={e=>set('department_id',Number(e.target.value))}><option value="">Select department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.department_name}</option>)}</select></label>
    <label>Course/Program<input required value={form.course} onChange={e=>set('course',e.target.value)} /></label>
    <label>Academic Year<select value={form.academic_year} onChange={e=>set('academic_year',e.target.value)}>{['Year 1','Year 2','Year 3','Year 4'].map(y=><option key={y}>{y}</option>)}</select></label>
    <label>Semester<input type="number" min="1" max="12" value={form.semester} onChange={e=>set('semester',Number(e.target.value))}/></label>
    <label>Admission Year<input type="number" required value={form.admission_year} onChange={e=>set('admission_year',Number(e.target.value))}/></label>
    <label>Status<select value={form.status} onChange={e=>set('status',e.target.value)}>{['Active','Graduated','Inactive','Suspended'].map(s=><option key={s}>{s}</option>)}</select></label>
    <label className="full">Address<textarea value={form.address} onChange={e=>set('address',e.target.value)} /></label>
    <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" type="submit">{student?'Save Changes':'Create Student'}</button></div>
  </form></div></div>
}

function Students() {
  const [data,setData]=useState({items:[],total:0,pages:0,page:1,page_size:10})
  const [departments,setDepartments]=useState([])
  const [filters,setFilters]=useState({search:'',department:'',academic_year:'',semester:'',admission_year:'',status:'',gender:''})
  const [page,setPage]=useState(1)
  const [modal,setModal]=useState(null)
  async function load() {
    const params={page,page_size:10,...Object.fromEntries(Object.entries(filters).filter(([,v])=>v))}
    try { const [students,deps]=await Promise.all([api.get('/api/students',{params}),api.get('/api/departments')]); setData(students.data); setDepartments(deps.data) }
    catch { toast.error('Could not load students') }
  }
  useEffect(()=>{load()},[page,filters])
  async function remove(student) {
    if (!window.confirm(`Delete ${student.full_name}? This cannot be undone.`)) return
    try { await api.delete(`/api/students/${student.student_id}`); toast.success('Student deleted'); load() } catch(e) { toast.error(e.response?.data?.detail || 'Delete failed') }
  }
  async function exportCsv() {
    const params=Object.fromEntries(Object.entries(filters).filter(([,v])=>v))
    const res=await api.get('/api/students/export/csv',{params,responseType:'blob'})
    const url=URL.createObjectURL(res.data); const a=document.createElement('a'); a.href=url; a.download='students.csv'; a.click(); URL.revokeObjectURL(url)
  }
  async function importCsv(e) {
    const file=e.target.files[0]; if(!file)return
    const form=new FormData(); form.append('file',file)
    try { const {data}=await api.post('/api/students/import/csv',form); toast.success(`${data.successful} imported, ${data.failed} failed`) ;load() } catch(err){toast.error(err.response?.data?.detail||'Import failed')}
  }
  const setFilter=(key,value)=>{setFilters({...filters,[key]:value});setPage(1)}
  return <Layout><PageHeader title="Students" subtitle="Manage student records and academic information" action={<div className="header-actions"><label className="secondary upload-button"><Upload /> Import<input type="file" accept=".csv" onChange={importCsv}/></label><button className="secondary" onClick={exportCsv}><Download /> Export</button><button className="primary" onClick={()=>setModal({})}><Plus /> Add Student</button></div>}/>
    <div className="card table-card"><div className="filter-bar"><div className="table-search"><Search/><input placeholder="Search name, ID, email or phone..." value={filters.search} onChange={e=>setFilter('search',e.target.value)}/></div><select value={filters.department} onChange={e=>setFilter('department',e.target.value)}><option value="">All departments</option>{departments.map(d=><option key={d.id} value={d.id}>{d.department_name}</option>)}</select><select value={filters.status} onChange={e=>setFilter('status',e.target.value)}><option value="">All statuses</option>{['Active','Graduated','Inactive','Suspended'].map(s=><option key={s}>{s}</option>)}</select><button className="icon-button" title="Clear filters" onClick={()=>setFilters({search:'',department:'',academic_year:'',semester:'',admission_year:'',status:'',gender:''})}><X/></button></div>
    <div className="table-wrap"><table><thead><tr><th>Student</th><th>Student ID</th><th>Department</th><th>Year</th><th>Status</th><th>Actions</th></tr></thead><tbody>{data.items.map(s=><tr key={s.id}><td><div className="student-cell"><div className="avatar">{s.full_name.split(' ').map(n=>n[0]).slice(0,2).join('')}</div><div><strong>{s.full_name}</strong><span>{s.email}</span></div></div></td><td>{s.student_id}</td><td>{s.department?.department_name}</td><td>{s.academic_year}</td><td><span className={`badge ${statusClass[s.status]}`}>{s.status}</span></td><td><div className="row-actions"><button className="icon-button" title="Edit" onClick={()=>setModal(s)}><Pencil/></button><button className="icon-button danger" title="Delete" onClick={()=>remove(s)}><Trash2/></button></div></td></tr>)}</tbody></table>{!data.items.length&&<div className="empty-state"><Users/><h3>No students found</h3><p>Try adjusting the search or filters.</p></div>}</div>
    <div className="pagination"><span>{data.total} records</span><div><button disabled={page<=1} onClick={()=>setPage(page-1)}><ChevronLeft/></button><b>{page} / {data.pages||1}</b><button disabled={page>=data.pages} onClick={()=>setPage(page+1)}><ChevronRight/></button></div></div></div>
    {modal&&<StudentModal student={modal.id?modal:null} departments={departments} onClose={()=>setModal(null)} onSaved={()=>{setModal(null);load()}} />}
  </Layout>
}

function Departments() {
  const [items,setItems]=useState([])
  const [editing,setEditing]=useState(null)
  const [form,setForm]=useState({department_code:'',department_name:'',description:'',department_head:''})
  async function load(){try{setItems((await api.get('/api/departments')).data)}catch{toast.error('Could not load departments')}}
  useEffect(()=>{load()},[])
  function open(item=null){setEditing(item);setForm(item||{department_code:'',department_name:'',description:'',department_head:''})}
  async function submit(e){e.preventDefault();try{editing?await api.put(`/api/departments/${editing.id}`,form):await api.post('/api/departments',form);toast.success(editing?'Department updated':'Department created');setEditing(false);load()}catch(err){toast.error(err.response?.data?.detail||'Could not save department')}}
  async function remove(item){if(!window.confirm(`Delete ${item.department_name}?`))return;try{await api.delete(`/api/departments/${item.id}`);toast.success('Department deleted');load()}catch(err){toast.error(err.response?.data?.detail||'Delete failed')}}
  return <Layout><PageHeader title="Departments" subtitle="Academic departments and student distribution" action={<button className="primary" onClick={()=>open()}><Plus/> Add Department</button>}/>
    <div className="department-grid">{items.map(d=><div className="card department-card" key={d.id}><div className="department-top"><div className="department-icon"><Building2/></div><div className="row-actions"><button className="icon-button" onClick={()=>open(d)}><Pencil/></button><button className="icon-button danger" onClick={()=>remove(d)}><Trash2/></button></div></div><span className="department-code">{d.department_code}</span><h3>{d.department_name}</h3><p>{d.description||'No description provided.'}</p><div className="department-footer"><div><span>Department Head</span><strong>{d.department_head||'Not assigned'}</strong></div><div><span>Students</span><strong>{d.student_count}</strong></div></div></div>)}</div>
    {editing!==null&&<div className="modal-backdrop"><div className="modal small-modal"><div className="modal-header"><h2>{editing?'Edit Department':'Add Department'}</h2><button className="icon-button" onClick={()=>setEditing(null)}><X/></button></div><form onSubmit={submit} className="form-grid"><label>Department Code<input required value={form.department_code} onChange={e=>setForm({...form,department_code:e.target.value})}/></label><label>Department Name<input required value={form.department_name} onChange={e=>setForm({...form,department_name:e.target.value})}/></label><label>Department Head<input value={form.department_head} onChange={e=>setForm({...form,department_head:e.target.value})}/></label><label className="full">Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setEditing(null)}>Cancel</button><button className="primary">Save Department</button></div></form></div></div>}
  </Layout>
}

function SettingsPage(){return <Layout><PageHeader title="Settings" subtitle="Administration preferences"/><div className="card settings-card"><h3>System Configuration</h3><p>Academic year 2026–2027</p><p>Time zone: Asia/Kolkata</p><p>Database: SQLite</p></div></Layout>}

function Protected({ children }) {
  return localStorage.getItem('studentsphere_token') ? children : <Navigate to="/login" replace />
}

export default function App() {
  return <>
    <Toaster position="top-right"/>
    <Routes>
      <Route path="/login" element={<Login/>}/>
      <Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/>
      <Route path="/students" element={<Protected><Students/></Protected>}/>
      <Route path="/departments" element={<Protected><Departments/></Protected>}/>
      <Route path="/settings" element={<Protected><SettingsPage/></Protected>}/>
      <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
    </Routes>
  </>
}
