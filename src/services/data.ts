import { supabase } from '../integrations/supabase/client'
import type { Project, Service } from '../types'

export const fallbackProjects: Project[] = [
 {id:'demo-1',title:'Inventory & Asset Management',description:'A business-focused application concept for tracking issued laptops, accessories, assignments and returns. Replace this demo entry with a real project when ready.',image_url:null,technologies:['React','TypeScript','Supabase'],github_url:null,demo_url:null,category:'Web Application',published:true},
 {id:'demo-2',title:'Business Website Starter',description:'A responsive marketing website concept with clear service pages, lead capture and an accessible mobile-first layout.',image_url:null,technologies:['React','Tailwind CSS','Vite'],github_url:null,demo_url:null,category:'Website',published:true}
]
export const fallbackServices: Service[] = [
 {id:'s1',title:'Website Development',description:'Responsive, polished websites that communicate your brand and help visitors take action.',icon:'Globe'},
 {id:'s2',title:'Web Application Development',description:'Interactive business tools, portals and workflow applications built around your needs.',icon:'PanelsTopLeft'},
 {id:'s3',title:'Custom Software Development',description:'Purpose-built software to streamline processes and solve specific operational problems.',icon:'Code2'},
 {id:'s4',title:'Frontend Development',description:'Modern, accessible interfaces with thoughtful UX and responsive behavior.',icon:'Monitor'},
 {id:'s5',title:'Backend Development',description:'APIs, business logic, authentication and database-backed application services.',icon:'Server'},
 {id:'s6',title:'Website Maintenance',description:'Updates, fixes, improvements, performance checks and ongoing technical support.',icon:'Wrench'}
]
export async function getProjects():Promise<Project[]> {
 if (!supabase) return fallbackProjects
 const {data,error}=await supabase.from('projects').select('*').eq('published',true).order('created_at',{ascending:false})
 if(error) { console.warn(error); return fallbackProjects }
 return data as Project[]
}
export async function getServices():Promise<Service[]> {
 if (!supabase) return fallbackServices
 const {data,error}=await supabase.from('services').select('*').eq('active',true).order('created_at')
 if(error) { console.warn(error); return fallbackServices }
 return data as Service[]
}