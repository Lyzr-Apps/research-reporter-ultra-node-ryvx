'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { HiSignal } from 'react-icons/hi2'
import Sidebar from './sections/Sidebar'
import ResearchDashboard from './sections/ResearchDashboard'
import type { ResearchProject } from './sections/ResearchDashboard'
import ReportBuilder from './sections/ReportBuilder'
import type { SavedReport } from './sections/ReportBuilder'
import SavedReports from './sections/SavedReports'

const AGENTS = [
  { id: '69a4b24cf82dad1b23441666', name: 'Research Coordinator', purpose: 'Coordinates academic + web research, aggregates findings' },
  { id: '69a4b24d2d3c68d5452d5b26', name: 'Report Generator', purpose: 'Synthesizes research into investor-ready reports with PDF export' },
]

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function Page() {
  const [activeSection, setActiveSection] = useState('research')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [projects, setProjects] = useState<ResearchProject[]>([])
  const [activeProject, setActiveProject] = useState<ResearchProject | null>(null)
  const [savedReports, setSavedReports] = useState<SavedReport[]>([])

  useEffect(() => {
    try {
      const savedProjects = localStorage.getItem('research_projects')
      if (savedProjects) {
        const parsed = JSON.parse(savedProjects)
        if (Array.isArray(parsed)) setProjects(parsed)
      }
    } catch {}
    try {
      const savedReps = localStorage.getItem('saved_reports')
      if (savedReps) {
        const parsed = JSON.parse(savedReps)
        if (Array.isArray(parsed)) setSavedReports(parsed)
      }
    } catch {}
  }, [])

  useEffect(() => {
    try { localStorage.setItem('research_projects', JSON.stringify(projects)) } catch {}
  }, [projects])

  useEffect(() => {
    try { localStorage.setItem('saved_reports', JSON.stringify(savedReports)) } catch {}
  }, [savedReports])

  const handleAddProject = useCallback((project: ResearchProject) => {
    setProjects((prev) => [project, ...prev])
  }, [])

  const handleDeleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id))
    setActiveProject((prev) => (prev?.id === id ? null : prev))
  }, [])

  const handleSaveReport = useCallback((report: SavedReport) => {
    setSavedReports((prev) => [report, ...prev])
  }, [])

  const handleDeleteReport = useCallback((id: string) => {
    setSavedReports((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const handleViewReport = useCallback((report: SavedReport) => {
    setActiveSection('reports')
  }, [])

  return (
    <ErrorBoundary>
      <div className="flex h-screen overflow-hidden" style={{ background: 'linear-gradient(135deg, hsl(160 40% 94%) 0%, hsl(180 35% 93%) 30%, hsl(160 35% 95%) 60%, hsl(140 40% 94%) 100%)' }}>
        <Sidebar
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        />

        <div className="flex-1 flex flex-col overflow-hidden">
          <header className="flex items-center justify-between px-6 py-3 border-b border-border/40 backdrop-blur-[16px] bg-white/50">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold text-foreground">
                {activeSection === 'research' && 'Research Dashboard'}
                {activeSection === 'reports' && 'Report Builder'}
                {activeSection === 'saved' && 'Saved Reports'}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Sample Data</span>
                <Switch checked={showSample} onCheckedChange={setShowSample} />
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-auto p-6">
            {activeSection === 'research' && (
              <ResearchDashboard
                projects={projects}
                activeProject={activeProject}
                onSetActiveProject={setActiveProject}
                onAddProject={handleAddProject}
                onDeleteProject={handleDeleteProject}
                activeAgentId={activeAgentId}
                onSetActiveAgentId={setActiveAgentId}
                showSample={showSample}
              />
            )}
            {activeSection === 'reports' && (
              <ReportBuilder
                projects={projects}
                onSaveReport={handleSaveReport}
                activeAgentId={activeAgentId}
                onSetActiveAgentId={setActiveAgentId}
                showSample={showSample}
              />
            )}
            {activeSection === 'saved' && (
              <SavedReports
                savedReports={savedReports}
                onDeleteReport={handleDeleteReport}
                onViewReport={handleViewReport}
                showSample={showSample}
              />
            )}
          </main>

          <footer className="px-6 py-3 border-t border-border/40 backdrop-blur-[16px] bg-white/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {AGENTS.map((agent) => (
                  <div key={agent.id} className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full transition-colors ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                    <span className="text-[11px] text-muted-foreground">{agent.name}</span>
                    {activeAgentId === agent.id && (
                      <Badge variant="outline" className="text-[9px] h-4 px-1 bg-green-50 border-green-200 text-green-700">Active</Badge>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <HiSignal className="w-3 h-3" />
                <span>2 AI agents connected</span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </ErrorBoundary>
  )
}
