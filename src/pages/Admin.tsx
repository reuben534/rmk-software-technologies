import { useEffect, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import type { Project } from '../types'
import { LogIn, LogOut, Plus, Trash2, RefreshCw } from 'lucide-react'

export default function Admin() {
  const [session, setSession] = useState<any>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [projects, setProjects] = useState<Project[]>([])

  useEffect(() => {
    supabase?.auth.getSession().then(({ data }) => setSession(data.session))
    const sub = supabase?.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => sub?.data.subscription.unsubscribe()
  }, [])

  async function load() {
    if (!supabase) return
    const { data, error: loadError } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false })

    if (loadError) {
      setError(loadError.message)
      return
    }

    setProjects(data as Project[])
  }

  useEffect(() => {
    if (session) load()
  }, [session])

  async function login(event: React.FormEvent) {
    event.preventDefault()
    if (!supabase) {
      setError('Add Supabase environment variables first.')
      return
    }

    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
    setError(loginError?.message || '')
  }

  if (!session) {
    return (
      <main className="admin-page">
        <div className="admin-login">
          <div className="service-icon"><LogIn /></div>
          <h1>Admin <em>sign in</em></h1>
          <p>Sign in with an authorized administrator account.</p>
          <form onSubmit={login}>
            <label>Email
              <input type="email" required value={email} onChange={event => setEmail(event.target.value)} />
            </label>
            <label>Password
              <input type="password" required value={password} onChange={event => setPassword(event.target.value)} />
            </label>
            <button className="btn primary full">Sign in</button>
            {error && <p className="form-notice">{error}</p>}
          </form>
          <small>Admin access is controlled by Supabase Auth and the admin_users allow-list.</small>
        </div>
      </main>
    )
  }

  return (
    <main className="admin-page">
      <div className="admin-head">
        <div>
          <span className="eyebrow">PRIVATE WORKSPACE</span>
          <h1>Portfolio <em>dashboard</em></h1>
        </div>
        <button className="btn secondary" onClick={() => supabase?.auth.signOut()}>
          <LogOut /> Sign out
        </button>
      </div>
      <div className="admin-stats">
        <div>
          <small>Portfolio projects</small>
          <strong>{projects.length}</strong>
        </div>
      </div>
      <div className="admin-tabs">
        <button className="active">Projects</button>
        <button onClick={load}><RefreshCw size={15} /> Refresh</button>
      </div>
      {error && <p className="form-notice">{error}</p>}
      <ProjectManager projects={projects} refresh={load} />
    </main>
  )
}

function ProjectManager({ projects, refresh }: { projects: Project[]; refresh: () => void }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Web Application')
  const [tech, setTech] = useState('React, TypeScript, Supabase')
  const [image, setImage] = useState('')
  const [github, setGithub] = useState('')
  const [demo, setDemo] = useState('')
  const [notice, setNotice] = useState('')

  async function add(event: React.FormEvent) {
    event.preventDefault()
    if (!supabase) return

    const { error: insertError } = await supabase.from('projects').insert({
      title,
      description,
      category,
      technologies: tech.split(',').map(item => item.trim()).filter(Boolean),
      image_url: image || null,
      github_url: github || null,
      demo_url: demo || null,
      published: true,
    })

    setNotice(insertError?.message || 'Project added')
    if (!insertError) {
      setTitle('')
      setDescription('')
      refresh()
    }
  }

  async function removeProject(project: Project) {
    if (!confirm(`Delete "${project.title}"?`) || !supabase) return
    const { error: deleteError } = await supabase.from('projects').delete().eq('id', project.id)
    setNotice(deleteError?.message || 'Project deleted')
    if (!deleteError) refresh()
  }

  return (
    <div className="project-admin">
      <form className="contact-form" onSubmit={add}>
        <h2><Plus /> Add project</h2>
        <label>Title
          <input required value={title} onChange={event => setTitle(event.target.value)} />
        </label>
        <label>Description
          <textarea required value={description} onChange={event => setDescription(event.target.value)} />
        </label>
        <label>Category
          <input value={category} onChange={event => setCategory(event.target.value)} />
        </label>
        <label>Technologies (comma separated)
          <input value={tech} onChange={event => setTech(event.target.value)} />
        </label>
        <label>Image URL
          <input value={image} onChange={event => setImage(event.target.value)} />
        </label>
        <label>GitHub URL
          <input value={github} onChange={event => setGithub(event.target.value)} />
        </label>
        <label>Live demo URL
          <input value={demo} onChange={event => setDemo(event.target.value)} />
        </label>
        <button className="btn primary">Add project</button>
        {notice && <p className="form-notice">{notice}</p>}
      </form>
      <div className="admin-list">
        {projects.map(project => (
          <article key={project.id}>
            <div>
              <strong>{project.title}</strong>
              <span>{project.category}</span>
            </div>
            <button
              className="icon-btn danger"
              onClick={() => removeProject(project)}
              aria-label={`Delete ${project.title}`}
            >
              <Trash2 />
            </button>
          </article>
        ))}
      </div>
    </div>
  )
}
