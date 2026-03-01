'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { HiPlus, HiAcademicCap, HiGlobeAlt, HiChartBar, HiLightBulb, HiSparkles, HiTrash, HiArrowPath, HiMagnifyingGlass } from 'react-icons/hi2'
import { FiTrendingUp, FiUsers, FiBookOpen, FiTarget } from 'react-icons/fi'
import { BiAnalyse } from 'react-icons/bi'

const RESEARCH_COORDINATOR_ID = '69a4b24cf82dad1b23441666'

const FOCUS_OPTIONS = ['Competitor Analysis', 'Market Size & Growth', 'Technology Trends', 'Academic Research']

export interface ResearchProject {
  id: string
  topic: string
  created_at: string
  focus_areas: string[]
  competitors: Array<{ name: string; description: string; strengths: string[]; weaknesses: string[]; market_position: string; source: string }>
  market_size: { current_value: string; projected_value: string; growth_rate: string; key_stats: string[]; sources: string[] }
  trends: Array<{ trend_name: string; description: string; impact: string; source: string }>
  academic_sources: Array<{ title: string; authors: string; year: string; key_findings: string[]; relevance: string }>
  opportunities: string[]
  summary: string
}

interface ResearchDashboardProps {
  projects: ResearchProject[]
  activeProject: ResearchProject | null
  onSetActiveProject: (project: ResearchProject | null) => void
  onAddProject: (project: ResearchProject) => void
  onDeleteProject: (id: string) => void
  activeAgentId: string | null
  onSetActiveAgentId: (id: string | null) => void
  showSample: boolean
}

const SAMPLE_PROJECT: ResearchProject = {
  id: 'sample-1',
  topic: 'AI-Powered Study Tools for College Students',
  created_at: '2024-12-20',
  focus_areas: ['Competitor Analysis', 'Market Size & Growth', 'Technology Trends'],
  competitors: [
    { name: 'Quizlet', description: 'Leading digital flashcard platform with AI features', strengths: ['Large user base', 'Brand recognition', 'Freemium model'], weaknesses: ['Limited AI depth', 'Generic content'], market_position: 'Market Leader', source: 'Web Research' },
    { name: 'Notion AI', description: 'Workspace tool with AI writing and organization', strengths: ['Flexible workspace', 'Strong AI integration'], weaknesses: ['Steep learning curve', 'Not education-focused'], market_position: 'Adjacent Competitor', source: 'Web Research' },
    { name: 'Grammarly', description: 'AI writing assistant popular with students', strengths: ['Accurate AI', 'Browser integration'], weaknesses: ['Writing-only focus', 'Premium pricing'], market_position: 'Niche Leader', source: 'Web Research' },
  ],
  market_size: { current_value: '$12.6B', projected_value: '$28.4B', growth_rate: '16.3% CAGR', key_stats: ['74% of students use digital study tools', 'AI education market growing 45% YoY', 'Average student spends $120/yr on EdTech'], sources: ['Grand View Research 2024', 'HolonIQ EdTech Report'] },
  trends: [
    { trend_name: 'Personalized Learning Paths', description: 'AI adapts content to individual learning styles and pace', impact: 'High', source: 'Industry Analysis' },
    { trend_name: 'Generative AI Tutoring', description: 'LLM-powered tutors providing real-time help', impact: 'Very High', source: 'Academic Research' },
    { trend_name: 'Micro-Credentialing', description: 'Bite-sized certifications gaining employer recognition', impact: 'Medium', source: 'Market Report' },
  ],
  academic_sources: [
    { title: 'Impact of AI on Student Learning Outcomes', authors: 'Chen et al.', year: '2024', key_findings: ['23% improvement in retention', 'Students preferred AI tutoring for practice'], relevance: 'Directly supports product thesis' },
    { title: 'Adaptive Learning Systems: A Meta-Analysis', authors: 'Kumar & Patel', year: '2023', key_findings: ['Adaptive systems outperform static content by 31%', 'Cost reduction of 40% vs traditional tutoring'], relevance: 'Strong evidence for AI-driven approach' },
  ],
  opportunities: ['Niche focus on STEM subjects', 'Campus ambassador program for growth', 'Integration with university LMS systems', 'Freemium with AI premium tier'],
  summary: 'The AI-powered study tools market presents a compelling opportunity for student entrepreneurs. With a TAM of $28.4B by 2027 and proven efficacy of AI tutoring, there is significant room for a focused STEM study tool that leverages generative AI for personalized learning experiences.',
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

export default function ResearchDashboard({
  projects, activeProject, onSetActiveProject, onAddProject, onDeleteProject,
  activeAgentId, onSetActiveAgentId, showSample,
}: ResearchDashboardProps) {
  const [topic, setTopic] = useState('')
  const [focusAreas, setFocusAreas] = useState<string[]>(['Competitor Analysis', 'Market Size & Growth'])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)

  const displayProject = showSample ? SAMPLE_PROJECT : activeProject
  const displayProjects = showSample ? [SAMPLE_PROJECT] : projects

  const toggleFocus = (f: string) => {
    setFocusAreas((prev) => prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f])
  }

  const handleResearch = async () => {
    if (!topic.trim()) return
    setLoading(true)
    setError(null)
    onSetActiveAgentId(RESEARCH_COORDINATOR_ID)
    try {
      const message = `Research the following market topic: ${topic}. Focus areas: ${focusAreas.join(', ')}. Provide comprehensive analysis including competitor landscape, market sizing data, technology trends, and relevant academic papers.`
      const result = await callAIAgent(message, RESEARCH_COORDINATOR_ID)
      if (result.success) {
        let data = result?.response?.result
        if (typeof data === 'string') { data = parseLLMJson(data) }
        const project: ResearchProject = {
          id: Date.now().toString(),
          topic: data?.topic || topic,
          created_at: new Date().toISOString().split('T')[0],
          focus_areas: focusAreas,
          competitors: Array.isArray(data?.competitors) ? data.competitors : [],
          market_size: data?.market_size || { current_value: '', projected_value: '', growth_rate: '', key_stats: [], sources: [] },
          trends: Array.isArray(data?.trends) ? data.trends : [],
          academic_sources: Array.isArray(data?.academic_sources) ? data.academic_sources : [],
          opportunities: Array.isArray(data?.opportunities) ? data.opportunities : [],
          summary: data?.summary || '',
        }
        onAddProject(project)
        onSetActiveProject(project)
        setTopic('')
        setShowForm(false)
      } else {
        setError(result?.error || 'Research failed. Please try again.')
      }
    } catch (err) {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      onSetActiveAgentId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Research Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-1">Explore markets, analyze competitors, and discover opportunities</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20">
          <HiPlus className="w-4 h-4 mr-1.5" /> New Research
        </Button>
      </div>

      {error && (
        <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">{error}</div>
      )}

      {showForm && (
        <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18] shadow-lg">
          <CardContent className="pt-5 space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Research Topic</label>
              <Input placeholder="e.g., AI-powered study tools for college students" value={topic} onChange={(e) => setTopic(e.target.value)} className="bg-white/60 border-border/60" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Focus Areas</label>
              <div className="flex flex-wrap gap-2">
                {FOCUS_OPTIONS.map((f) => (
                  <button key={f} onClick={() => toggleFocus(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${focusAreas.includes(f) ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}>{f}</button>
                ))}
              </div>
            </div>
            <Button onClick={handleResearch} disabled={loading || !topic.trim()} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
              {loading ? (<><HiArrowPath className="w-4 h-4 mr-2 animate-spin" /> Researching...</>) : (<><HiSparkles className="w-4 h-4 mr-2" /> Research Topic</>)}
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Past Research</h3>
          <ScrollArea className="h-[calc(100vh-300px)]">
            <div className="space-y-2 pr-2">
              {displayProjects.length === 0 && (
                <div className="text-center py-8">
                  <BiAnalyse className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">No research yet. Start a new project above.</p>
                </div>
              )}
              {displayProjects.map((p) => (
                <button key={p.id} onClick={() => onSetActiveProject(p)} className={`w-full text-left p-3 rounded-xl border transition-all duration-200 ${displayProject?.id === p.id ? 'bg-primary/10 border-primary/30 shadow-sm' : 'bg-white/50 border-border/40 hover:bg-white/70'}`}>
                  <p className="text-sm font-medium text-foreground line-clamp-2">{p.topic}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[11px] text-muted-foreground">{p.created_at}</span>
                    <Badge variant="secondary" className="text-[10px] h-4 px-1.5">{Array.isArray(p?.competitors) ? p.competitors.length : 0} competitors</Badge>
                  </div>
                  {!showSample && (
                    <button onClick={(e) => { e.stopPropagation(); onDeleteProject(p.id) }} className="mt-1 text-[11px] text-muted-foreground hover:text-destructive transition-colors">
                      <HiTrash className="w-3 h-3 inline mr-0.5" /> Remove
                    </button>
                  )}
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>

        <div className="lg:col-span-3">
          {loading ? (
            <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
              <CardContent className="py-10 space-y-4">
                <div className="flex items-center gap-3 mb-6">
                  <HiArrowPath className="w-5 h-5 text-primary animate-spin" />
                  <span className="text-sm font-medium text-foreground">Researching topic... This may take a moment.</span>
                </div>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <div className="grid grid-cols-2 gap-4 mt-6">
                  <Skeleton className="h-32 rounded-xl" />
                  <Skeleton className="h-32 rounded-xl" />
                  <Skeleton className="h-32 rounded-xl" />
                  <Skeleton className="h-32 rounded-xl" />
                </div>
              </CardContent>
            </Card>
          ) : !displayProject ? (
            <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
              <CardContent className="flex flex-col items-center justify-center py-20">
                <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
                  <HiMagnifyingGlass className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">Start Your Research</h3>
                <p className="text-sm text-muted-foreground text-center max-w-sm">Click "New Research" to investigate a market opportunity. Our AI agents will analyze competitors, market size, trends, and academic sources.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18] shadow-md">
                <CardContent className="pt-5">
                  <h3 className="text-lg font-semibold text-foreground mb-2">{displayProject.topic}</h3>
                  {displayProject.summary && <div className="text-sm text-muted-foreground leading-relaxed">{renderMarkdown(displayProject.summary)}</div>}
                  {Array.isArray(displayProject.opportunities) && displayProject.opportunities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {displayProject.opportunities.map((o, i) => (
                        <Badge key={i} variant="outline" className="text-[11px] bg-primary/5 border-primary/20 text-primary">
                          <HiLightBulb className="w-3 h-3 mr-1" />{o}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Tabs defaultValue="competitors" className="w-full">
                <TabsList className="bg-white/60 backdrop-blur-sm border border-border/40 w-full justify-start">
                  <TabsTrigger value="competitors" className="text-xs"><FiUsers className="w-3.5 h-3.5 mr-1" />Competitors</TabsTrigger>
                  <TabsTrigger value="market" className="text-xs"><HiChartBar className="w-3.5 h-3.5 mr-1" />Market Size</TabsTrigger>
                  <TabsTrigger value="trends" className="text-xs"><FiTrendingUp className="w-3.5 h-3.5 mr-1" />Trends</TabsTrigger>
                  <TabsTrigger value="academic" className="text-xs"><FiBookOpen className="w-3.5 h-3.5 mr-1" />Academic</TabsTrigger>
                </TabsList>

                <TabsContent value="competitors">
                  <ScrollArea className="h-[calc(100vh-520px)]">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(Array.isArray(displayProject?.competitors) ? displayProject.competitors : []).map((c, i) => (
                        <Card key={i} className="backdrop-blur-[16px] bg-white/75 border-white/[0.18] shadow-sm">
                          <CardContent className="pt-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-semibold">{c?.name ?? 'Unknown'}</h4>
                              <Badge variant="secondary" className="text-[10px]">{c?.market_position ?? ''}</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">{c?.description ?? ''}</p>
                            {Array.isArray(c?.strengths) && c.strengths.length > 0 && (
                              <div><span className="text-[11px] font-medium text-green-700">Strengths:</span><div className="flex flex-wrap gap-1 mt-0.5">{c.strengths.map((s, j) => <Badge key={j} variant="outline" className="text-[10px] bg-green-50 border-green-200 text-green-700">{s}</Badge>)}</div></div>
                            )}
                            {Array.isArray(c?.weaknesses) && c.weaknesses.length > 0 && (
                              <div><span className="text-[11px] font-medium text-red-600">Weaknesses:</span><div className="flex flex-wrap gap-1 mt-0.5">{c.weaknesses.map((w, j) => <Badge key={j} variant="outline" className="text-[10px] bg-red-50 border-red-200 text-red-600">{w}</Badge>)}</div></div>
                            )}
                            {c?.source && <span className="text-[10px] text-muted-foreground"><HiGlobeAlt className="w-3 h-3 inline mr-0.5" />{c.source}</span>}
                          </CardContent>
                        </Card>
                      ))}
                      {(!Array.isArray(displayProject?.competitors) || displayProject.competitors.length === 0) && (
                        <p className="text-sm text-muted-foreground col-span-2 text-center py-8">No competitor data available.</p>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="market">
                  <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18] shadow-sm">
                    <CardContent className="pt-5 space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center p-4 rounded-xl bg-primary/5 border border-primary/10">
                          <p className="text-[11px] text-muted-foreground mb-1">Current Value</p>
                          <p className="text-lg font-bold text-primary">{displayProject?.market_size?.current_value || 'N/A'}</p>
                        </div>
                        <div className="text-center p-4 rounded-xl bg-primary/5 border border-primary/10">
                          <p className="text-[11px] text-muted-foreground mb-1">Projected Value</p>
                          <p className="text-lg font-bold text-primary">{displayProject?.market_size?.projected_value || 'N/A'}</p>
                        </div>
                        <div className="text-center p-4 rounded-xl bg-primary/5 border border-primary/10">
                          <p className="text-[11px] text-muted-foreground mb-1">Growth Rate</p>
                          <p className="text-lg font-bold text-primary">{displayProject?.market_size?.growth_rate || 'N/A'}</p>
                        </div>
                      </div>
                      {Array.isArray(displayProject?.market_size?.key_stats) && displayProject.market_size.key_stats.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">Key Statistics</h4>
                          <ul className="space-y-1.5">{displayProject.market_size.key_stats.map((s, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground"><FiTarget className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />{s}</li>
                          ))}</ul>
                        </div>
                      )}
                      {Array.isArray(displayProject?.market_size?.sources) && displayProject.market_size.sources.length > 0 && (
                        <div className="pt-2 border-t border-border/40">
                          <p className="text-[11px] text-muted-foreground">Sources: {displayProject.market_size.sources.join(', ')}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="trends">
                  <ScrollArea className="h-[calc(100vh-520px)]">
                    <div className="space-y-3">
                      {(Array.isArray(displayProject?.trends) ? displayProject.trends : []).map((t, i) => (
                        <Card key={i} className="backdrop-blur-[16px] bg-white/75 border-white/[0.18] shadow-sm">
                          <CardContent className="pt-4 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-semibold flex items-center gap-1.5"><FiTrendingUp className="w-3.5 h-3.5 text-primary" />{t?.trend_name ?? ''}</h4>
                              <Badge variant={t?.impact === 'Very High' || t?.impact === 'High' ? 'default' : 'secondary'} className="text-[10px]">{t?.impact ?? ''} Impact</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">{t?.description ?? ''}</p>
                            {t?.source && <span className="text-[10px] text-muted-foreground"><HiGlobeAlt className="w-3 h-3 inline mr-0.5" />{t.source}</span>}
                          </CardContent>
                        </Card>
                      ))}
                      {(!Array.isArray(displayProject?.trends) || displayProject.trends.length === 0) && (
                        <p className="text-sm text-muted-foreground text-center py-8">No trend data available.</p>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="academic">
                  <ScrollArea className="h-[calc(100vh-520px)]">
                    <div className="space-y-3">
                      {(Array.isArray(displayProject?.academic_sources) ? displayProject.academic_sources : []).map((a, i) => (
                        <Card key={i} className="backdrop-blur-[16px] bg-white/75 border-white/[0.18] shadow-sm">
                          <CardContent className="pt-4 space-y-2">
                            <div className="flex items-start gap-2">
                              <HiAcademicCap className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                              <div>
                                <h4 className="text-sm font-semibold">{a?.title ?? 'Untitled'}</h4>
                                <p className="text-[11px] text-muted-foreground">{a?.authors ?? ''}{a?.year ? ` (${a.year})` : ''}</p>
                              </div>
                            </div>
                            {Array.isArray(a?.key_findings) && a.key_findings.length > 0 && (
                              <ul className="space-y-1 ml-6">{a.key_findings.map((f, j) => (
                                <li key={j} className="text-xs text-muted-foreground list-disc">{f}</li>
                              ))}</ul>
                            )}
                            {a?.relevance && <p className="text-[11px] text-primary font-medium ml-6">{a.relevance}</p>}
                          </CardContent>
                        </Card>
                      ))}
                      {(!Array.isArray(displayProject?.academic_sources) || displayProject.academic_sources.length === 0) && (
                        <p className="text-sm text-muted-foreground text-center py-8">No academic sources available.</p>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
