import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, Sun, Moon } from 'lucide-react'
import Logo from './Logo'
export function Layout({children}:{children:React.ReactNode}){
 const [open,setOpen]=useState(false),[light,setLight]=useState(()=>{const saved=localStorage.getItem('rmk-theme');return saved?saved==='light':window.matchMedia('(prefers-color-scheme: light)').matches})
 function toggleTheme(){const next=!light;setLight(next);localStorage.setItem('rmk-theme',next?'light':'dark')}
 const links=[['Home','/'],['About','/#about'],['Services','/#services'],['Projects','/#projects'],['Contact','/#contact']]
 return <div className={light?'site light':'site'}><header className="nav"><Logo/><nav className={open?'navlinks open':'navlinks'}>{links.map(([label,to])=><a key={label} href={to} onClick={()=>setOpen(false)}>{label}</a>)}<Link className="nav-cta" to="/admin">Admin</Link></nav><div className="nav-actions"><button className="icon-btn" onClick={toggleTheme} aria-label={`Switch to ${light?'dark':'light'} mode`} title={`Switch to ${light?'dark':'light'} mode`}>{light?<Moon size={18}/>:<Sun size={18}/>}</button><button className="icon-btn mobile-toggle" onClick={()=>setOpen(!open)} aria-label="Toggle menu">{open?<X/>:<Menu/>}</button></div></header>{children}<footer className="footer"><Logo/><p>Turning Ideas Into Powerful Digital Solutions.</p><span>© {new Date().getFullYear()} Reuben Mokonyane Kgobe · Moloto near Kwa-Mhlanga, Mpumalanga, South Africa</span></footer></div>
}