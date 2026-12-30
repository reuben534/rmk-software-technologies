import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Check, LogIn, LogOut, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import { supabase } from '../integrations/supabase/client'
import type { Project, Service } from '../types'

type Tab = 'projects' | 'services'
type Authorization = 'checking' | 'allowed' | 'denied' | 'error'

const emptyProject = {
  title: '',
  description: '',
  category: 'Web Application',
  technologies: 'React, TypeScript, Supabase',
  image_url: '',
  github_url: '',
  demo_url: '',
  published: true,
}

const emptyService = {
  title: '',
  description: '',
  icon: '',
  active: true,
}

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [authorization, setAuthorization] = useState<Authorization>('checking')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState<Tab>('projects')
  const [projects, setProjects] = useState<Project[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [editingService, setEditingService] = useState<Service | null>(null)
  const [projectForm, setProjectForm] = useState(emptyProject)
  const [serviceForm, setServiceForm] = useState(emptyService)

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true)
      return
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthReady(true)
      setAuthorization('checking')
      setProjects([])
      setServices([])
    })

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message)
      setSession(data.session)
      setAuthReady(true)
    }).catch(sessionError => {
      setError(messageFrom(sessionError))
      setAuthReady(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  const load = useCallback(async () => {
    if (!supabase || !session) return
    setLoading(true)
    setAuthorization('checking')
    setError('')
    setNotice('')
    let accessVerified = false

    try {
      const { data: admin, error: adminError } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle()

      if (adminError) throw adminError
      if (!admin) {
        setAuthorization('denied')
        setProjects([])
        setServices([])
        return
      }

      accessVerified = true
      setAuthorization('allowed')
      const [projectResult, serviceResult] = await Promise.all([
        supabase.from('projects').select('*').order('created_at', { ascending: false }),
        supabase.from('services').select('*').order('created_at', { ascending: true }),
      ])

      if (projectResult.error) throw projectResult.error
      if (serviceResult.error) throw serviceResult.error
      setProjects(projectResult.data as Project[])
      setServices(serviceResult.data as Service[])
    } catch (loadError) {
      if (!accessVerified) setAuthorization('error')
      setError(messageFrom(loadError))
    } finally {
      setLoading(false)
    }
  }, [session])

  useEffect(() => {
    if (session) void load()
  }, [session, load])

  function startProjectEdit(project: Project) {
    setEditingProject(project)
    setProjectForm({
      title: project.title,
      description: project.description,
      category: project.category,
      technologies: project.technologies.join(', '),
      image_url: project.image_url || '',
      github_url: project.github_url || '',
      demo_url: project.demo_url || '',
      published: project.published ?? true,
    })
    setNotice('')
    setError('')
  }

  function resetProjectForm() {
    setEditingProject(null)
    setProjectForm(emptyProject)
  }

  function startServiceEdit(service: Service) {
    setEditingService(service)
    setServiceForm({
      title: service.title,
      description: service.description,
      icon: service.icon || '',
      active: service.active ?? true,
    })
    setNotice('')
    setError('')
  }

  function resetServiceForm() {
    setEditingService(null)
    setServiceForm(emptyService)
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setSaving(true)
    setError('')
    setNotice('')

    const values = {
      title: projectForm.title.trim(),
      description: projectForm.description.trim(),
      category: projectForm.category.trim() || 'Web Application',
      technologies: projectForm.technologies.split(',').map(item => item.trim()).filter(Boolean),
      image_url: projectForm.image_url.trim() || null,
      github_url: projectForm.github_url.trim() || null,
      demo_url: projectForm.demo_url.trim() || null,
      published: projectForm.published,
    }

    try {
      const result = editingProject
        ? await supabase.from('projects').update(values).eq('id', editingProject.id)
        : await supabase.from('projects').insert(values)
      if (result.error) throw result.error
      resetProjectForm()
      await load()
      setNotice(editingProject ? 'Project updated.' : 'Project added.')
    } catch (saveError) {
      setError(messageFrom(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function saveService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setSaving(true)
    setError('')
    setNotice('')

    const values = {
      title: serviceForm.title.trim(),
      description: serviceForm.description.trim(),
      icon: serviceForm.icon.trim() || null,
      active: serviceForm.active,
    }

    try {
      const result = editingService
        ? await supabase.from('services').update(values).eq('id', editingService.id)
        : await supabase.from('services').insert(values)
      if (result.error) throw result.error
      resetServiceForm()
      await load()
      setNotice(editingService ? 'Service updated.' : 'Service added.')
    } catch (saveError) {
      setError(messageFrom(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function deleteItem(kind: Tab, id: string, label: string) {
    if (!supabase || !window.confirm(`Delete "${label}"? This cannot be undone.`)) return
    setError('')
    setNotice('')

    try {
      const result = kind === 'projects'
        ? await supabase.from('projects').delete().eq('id', id)
        : await supabase.from('services').delete().eq('id', id)
      if (result.error) throw result.error

      if (kind === 'projects' && editingProject?.id === id) resetProjectForm()
      if (kind === 'services' && editingService?.id === id) resetServiceForm()
      await load()
      setNotice(`${kind === 'projects' ? 'Project' : 'Service'} deleted.`)
    } catch (deleteError) {
      setError(messageFrom(deleteError))
    }
  }

  async function toggleProject(project: Project) {
    if (!supabase) return
    try {
      const { error: updateError } = await supabase
        .from('projects')
        .update({ published: !project.published })
        .eq('id', project.id)
      if (updateError) throw updateError
      await load()
    } catch (updateError) {
      setError(messageFrom(updateError))
    }
  }

  async function toggleService(service: Service) {
    if (!supabase) return
    try {
      const { error: updateError } = await supabase
        .from('services')
        .update({ active: !service.active })
        .eq('id', service.id)
      if (updateError) throw updateError
      await load()
    } catch (updateError) {
      setError(messageFrom(updateError))
    }
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) {
      setError('Supabase is not configured. Add the project URL and anon key to your local .env file.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
      if (loginError) throw loginError
    } catch (loginError) {
      setError(messageFrom(loginError))
    } finally {
      setSaving(false)
    }
  }

  async function logout() {
    if (!supabase) return
    try {
      const { error: logoutError } = await supabase.auth.signOut()
      if (logoutError) throw logoutError
    } catch (logoutError) {
      setError(messageFrom(logoutError))
    }
  }

  if (!authReady || loading && !session) {
    return <main className="admin-page"><p role="status">Checking admin session...</p></main>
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
              <input type="email" required autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} />
            </label>
            <label>Password
              <input type="password" required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} />
            </label>
            <button className="btn primary full" disabled={saving}>{saving ? 'Signing in...' : 'Sign in'}</button>
            {error && <p className="form-notice" role="alert">{error}</p>}
          </form>
          <small>Only users listed in Supabase's admin_users table can manage portfolio content.</small>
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
          <small>{session.user.email}</small>
        </div>
        <button className="btn secondary" onClick={() => void logout()}>
          <LogOut /> Sign out
        </button>
      </div>

      {authorization === 'checking' || loading && authorization !== 'allowed' ? (
        <p role="status">Verifying administrator access...</p>
      ) : authorization === 'denied' ? (
        <div className="admin-login">
          <h2>Admin access required</h2>
          <p>This signed-in account is not listed in the Supabase <code>admin_users</code> allow-list.</p>
        </div>
      ) : authorization === 'error' ? (
        <div className="admin-login">
          <h2>Could not verify admin access</h2>
          <p>Check that the Supabase schema and RLS policies are installed, then try again.</p>
          {error && <p className="form-notice" role="alert">{error}</p>}
          <button className="btn secondary" onClick={() => void load()}>Try again</button>
        </div>
      ) : (
        <>
          <div className="admin-stats">
            <div><small>Projects</small><strong>{projects.length}</strong></div>
            <div><small>Published</small><strong>{projects.filter(project => project.published).length}</strong></div>
            <div><small>Services</small><strong>{services.length}</strong></div>
            <div><small>Active services</small><strong>{services.filter(service => service.active).length}</strong></div>
          </div>

          <div className="admin-tabs" role="tablist" aria-label="Portfolio content">
            <button role="tab" aria-selected={tab === 'projects'} className={tab === 'projects' ? 'active' : ''} onClick={() => setTab('projects')}>Projects</button>
            <button role="tab" aria-selected={tab === 'services'} className={tab === 'services' ? 'active' : ''} onClick={() => setTab('services')}>Services</button>
            <button onClick={() => void load()} disabled={loading}><RefreshCw size={15} /> {loading ? 'Loading...' : 'Refresh'}</button>
          </div>

          {error && <p className="form-notice" role="alert">{error}</p>}
          {notice && <p className="form-notice" role="status">{notice}</p>}
          {loading && <p role="status">Loading portfolio content...</p>}

          {tab === 'projects' ? (
            <div className="project-admin">
              <form className="contact-form" onSubmit={saveProject}>
                <h2>{editingProject ? <Pencil /> : <Plus />} {editingProject ? 'Edit project' : 'Add project'}</h2>
                <label>Title<input required value={projectForm.title} onChange={event => setProjectForm({ ...projectForm, title: event.target.value })} /></label>
                <label>Description<textarea required value={projectForm.description} onChange={event => setProjectForm({ ...projectForm, description: event.target.value })} /></label>
                <label>Category<input value={projectForm.category} onChange={event => setProjectForm({ ...projectForm, category: event.target.value })} /></label>
                <label>Technologies (comma separated)<input value={projectForm.technologies} onChange={event => setProjectForm({ ...projectForm, technologies: event.target.value })} /></label>
                <label>Image URL<input type="url" value={projectForm.image_url} onChange={event => setProjectForm({ ...projectForm, image_url: event.target.value })} /></label>
                <label>GitHub URL<input type="url" value={projectForm.github_url} onChange={event => setProjectForm({ ...projectForm, github_url: event.target.value })} /></label>
                <label>Live demo URL<input type="url" value={projectForm.demo_url} onChange={event => setProjectForm({ ...projectForm, demo_url: event.target.value })} /></label>
                <label className="admin-checkbox"><input type="checkbox" checked={projectForm.published} onChange={event => setProjectForm({ ...projectForm, published: event.target.checked })} /> Publish project on the website</label>
                <div className="admin-form-actions">
                  <button className="btn primary" disabled={saving}>{saving ? 'Saving...' : editingProject ? 'Save changes' : 'Add project'}</button>
                  {editingProject && <button type="button" className="btn secondary" onClick={resetProjectForm}><X size={16} /> Cancel</button>}
                </div>
              </form>
              <div className="admin-list">
                {projects.length === 0 && !loading && <p>No projects yet. Add one using the form.</p>}
                {projects.map(project => (
                  <article key={project.id}>
                    <div className="admin-item-info">
                      <strong>{project.title}</strong>
                      <span>{project.category} · {project.published ? 'Published' : 'Draft'}</span>
                      <small>{project.description}</small>
                    </div>
                    <div className="admin-item-actions">
                      <button className="icon-btn" onClick={() => void toggleProject(project)} aria-label={`${project.published ? 'Unpublish' : 'Publish'} ${project.title}`}>
                        {project.published ? <X size={17} /> : <Check size={17} />}
                      </button>
                      <button className="icon-btn" onClick={() => startProjectEdit(project)} aria-label={`Edit ${project.title}`}><Pencil size={17} /></button>
                      <button className="icon-btn danger" onClick={() => void deleteItem('projects', project.id, project.title)} aria-label={`Delete ${project.title}`}><Trash2 size={17} /></button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <div className="project-admin">
              <form className="contact-form" onSubmit={saveService}>
                <h2>{editingService ? <Pencil /> : <Plus />} {editingService ? 'Edit service' : 'Add service'}</h2>
                <label>Title<input required value={serviceForm.title} onChange={event => setServiceForm({ ...serviceForm, title: event.target.value })} /></label>
                <label>Description<textarea required value={serviceForm.description} onChange={event => setServiceForm({ ...serviceForm, description: event.target.value })} /></label>
                <label>Icon name (optional)<input value={serviceForm.icon} onChange={event => setServiceForm({ ...serviceForm, icon: event.target.value })} /></label>
                <label className="admin-checkbox"><input type="checkbox" checked={serviceForm.active} onChange={event => setServiceForm({ ...serviceForm, active: event.target.checked })} /> Show service on the website</label>
                <div className="admin-form-actions">
                  <button className="btn primary" disabled={saving}>{saving ? 'Saving...' : editingService ? 'Save changes' : 'Add service'}</button>
                  {editingService && <button type="button" className="btn secondary" onClick={resetServiceForm}><X size={16} /> Cancel</button>}
                </div>
              </form>
              <div className="admin-list">
                {services.length === 0 && !loading && <p>No services yet. Add one using the form.</p>}
                {services.map(service => (
                  <article key={service.id}>
                    <div className="admin-item-info">
                      <strong>{service.title}</strong>
                      <span>{service.active ? 'Active' : 'Hidden'}</span>
                      <small>{service.description}</small>
                    </div>
                    <div className="admin-item-actions">
                      <button className="icon-btn" onClick={() => void toggleService(service)} aria-label={`${service.active ? 'Hide' : 'Activate'} ${service.title}`}>
                        {service.active ? <X size={17} /> : <Check size={17} />}
                      </button>
                      <button className="icon-btn" onClick={() => startServiceEdit(service)} aria-label={`Edit ${service.title}`}><Pencil size={17} /></button>
                      <button className="icon-btn danger" onClick={() => void deleteItem('services', service.id, service.title)} aria-label={`Delete ${service.title}`}><Trash2 size={17} /></button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </main>
  )
}
