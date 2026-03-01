'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { HiDocumentText, HiArrowDownTray, HiSparkles, HiArrowPath, HiChartBar, HiLightBulb } from 'react-icons/hi2'
import { FiUsers, FiTrendingUp, FiBookOpen, FiTarget, FiCheckCircle, FiAlertCircle } from 'react-icons/fi'
import type { ResearchProject } from './ResearchDashboard'

const REPORT_GENERATOR_ID = '69a4b24d2d3c68d5452d5b26'

const REPORT_SECTIONS = [
  { id: 'executive_summary', label: 'Executive Summary', icon: HiDocumentText },
  { id: 'competitor_landscape', label: 'Competitor Landscape', icon: FiUsers },
  { id: 'market_sizing', label: 'Market Sizing', icon: HiChartBar },
  { id: 'trend_analysis', label: 'Trend Analysis', icon: FiTrendingUp },
  { id: 'recommendations', label: 'Recommendations', icon: HiLightBulb },
]

const TONE_OPTIONS = ['Professional', 'Academic', 'Investor-Focused', 'Casual']

export interface SavedReport {
  id: string
  report_title: string
  topic: string
  created_at: string
  executive_summary: string
  pdf_url?: string
  report_data: Record<string, any>
}

interface ReportBuilderProps {
  projects: ResearchProject[]
  onSaveReport: (report: SavedReport) => void
  activeAgentId: string | null
  onSetActiveAgentId: (id: string | null) => void
  showSample: boolean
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

export default function ReportBuilder({ projects, onSaveReport, activeAgentId, onSetActiveAgentId, showSample }: ReportBuilderProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('')
  const [selectedSections, setSelectedSections] = useState<string[]>(REPORT_SECTIONS.map((s) => s.id))
  const [tone, setTone] = useState('Investor-Focused')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reportData, setReportData] = useState<Record<string, any> | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null

  const toggleSection = (id: string) => {
    setSelectedSections((prev) => prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id])
  }

  const handleGenerate = async () => {
    if (!selectedProject) return
    setLoading(true)
    setError(null)
    setReportData(null)
    setPdfUrl(null)
    onSetActiveAgentId(REPORT_GENERATOR_ID)

    try {
      const message = `Generate an investor-ready executive summary report based on the following research data:

Topic: ${selectedProject.topic}

Competitors: ${JSON.stringify(Array.isArray(selectedProject?.competitors) ? selectedProject.competitors : [])}
Market Size Data: ${JSON.stringify(selectedProject?.market_size || {})}
Trends: ${JSON.stringify(Array.isArray(selectedProject?.trends) ? selectedProject.trends : [])}
Academic Sources: ${JSON.stringify(Array.isArray(selectedProject?.academic_sources) ? selectedProject.academic_sources : [])}
Opportunities: ${JSON.stringify(Array.isArray(selectedProject?.opportunities) ? selectedProject.opportunities : [])}

Report sections to include: ${selectedSections.join(', ')}
Tone: ${tone}`

      const result = await callAIAgent(message, REPORT_GENERATOR_ID)
      if (result.success) {
        let data = result?.response?.result
        if (typeof data === 'string') { data = parseLLMJson(data) }
        setReportData(data)

        const artifactFiles = result?.module_outputs?.artifact_files
        if (Array.isArray(artifactFiles) && artifactFiles.length > 0) {
          setPdfUrl(artifactFiles[0]?.file_url || null)
        }

        const saved: SavedReport = {
          id: Date.now().toString(),
          report_title: data?.report_title || `Report: ${selectedProject.topic}`,
          topic: selectedProject.topic,
          created_at: new Date().toISOString().split('T')[0],
          executive_summary: data?.executive_summary || '',
          pdf_url: (Array.isArray(artifactFiles) && artifactFiles.length > 0) ? (artifactFiles[0]?.file_url || '') : '',
          report_data: data || {},
        }
        onSaveReport(saved)
      } else {
        setError(result?.error || 'Report generation failed.')
      }
    } catch (err) {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      onSetActiveAgentId(null)
    }
  }

  const SAMPLE_REPORT = {
    report_title: 'AI-Powered Study Tools: Market Opportunity Analysis',
    executive_summary: 'The AI-powered study tools market represents a $28.4B opportunity by 2027, growing at 16.3% CAGR. Strong product-market fit exists for STEM-focused AI tutoring platforms targeting college students, with competitive gaps in personalized adaptive learning.',
    competitor_landscape: { overview: 'The competitive landscape is fragmented with no dominant AI-native study platform.', competitors: [{ name: 'Quizlet', market_position: 'Market Leader', key_strength: 'Large user base (60M+)', key_weakness: 'Limited AI depth' }, { name: 'Notion AI', market_position: 'Adjacent', key_strength: 'Flexible workspace', key_weakness: 'Not education-focused' }], competitive_gaps: ['No AI-native STEM tutor', 'Lack of LMS integration', 'No adaptive learning paths'] },
    market_sizing: { tam: '$28.4B', sam: '$4.2B', som: '$210M', growth_rate: '16.3% CAGR', key_drivers: ['AI adoption in education', 'Rising tuition driving self-study', 'Gen Z digital-first preference'] },
    trend_analysis: [{ trend: 'Generative AI Tutoring', description: 'LLMs enabling personalized explanations', business_impact: 'Core product differentiator' }, { trend: 'Micro-credentials', description: 'Stackable certifications gaining value', business_impact: 'Revenue diversification opportunity' }],
    recommendations: [{ recommendation: 'Launch STEM-focused MVP', rationale: 'Largest unmet need with clear differentiation', priority: 'High' }, { recommendation: 'Build campus ambassador program', rationale: 'Low-cost acquisition with high virality', priority: 'High' }, { recommendation: 'Integrate with top 5 LMS platforms', rationale: 'Institutional distribution channel', priority: 'Medium' }],
    sources: ['Grand View Research 2024', 'HolonIQ EdTech Report', 'Chen et al. 2024', 'Kumar & Patel 2023'],
  }

  const displayReport = showSample ? SAMPLE_REPORT : reportData

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Report Builder</h2>
          <p className="text-sm text-muted-foreground mt-1">Generate investor-ready reports from your research</p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive flex items-center gap-2">
          <FiAlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18] shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Research Source</label>
                <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                  <SelectTrigger className="bg-white/60 border-border/60 text-sm">
                    <SelectValue placeholder="Select a research project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.topic}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator className="bg-border/40" />

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-2 block">Report Sections</label>
                <div className="space-y-2">
                  {REPORT_SECTIONS.map((s) => {
                    const Icon = s.icon
                    return (
                      <label key={s.id} className="flex items-center gap-2.5 cursor-pointer group">
                        <Checkbox checked={selectedSections.includes(s.id)} onCheckedChange={() => toggleSection(s.id)} />
                        <Icon className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                        <span className="text-sm text-foreground">{s.label}</span>
                      </label>
                    )
                  })}
                </div>
              </div>

              <Separator className="bg-border/40" />

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Tone</label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger className="bg-white/60 border-border/60 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TONE_OPTIONS.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={handleGenerate} disabled={loading || !selectedProjectId} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20">
                {loading ? (<><HiArrowPath className="w-4 h-4 mr-2 animate-spin" /> Generating...</>) : (<><HiSparkles className="w-4 h-4 mr-2" /> Generate Report</>)}
              </Button>
            </CardContent>
          </Card>

          {selectedProject && (
            <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
              <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Source Data Summary</CardTitle></CardHeader>
              <CardContent className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Competitors</span>
                  <Badge variant="secondary" className="text-[10px]">{Array.isArray(selectedProject?.competitors) ? selectedProject.competitors.length : 0}</Badge>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Trends</span>
                  <Badge variant="secondary" className="text-[10px]">{Array.isArray(selectedProject?.trends) ? selectedProject.trends.length : 0}</Badge>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Academic Sources</span>
                  <Badge variant="secondary" className="text-[10px]">{Array.isArray(selectedProject?.academic_sources) ? selectedProject.academic_sources.length : 0}</Badge>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Opportunities</span>
                  <Badge variant="secondary" className="text-[10px]">{Array.isArray(selectedProject?.opportunities) ? selectedProject.opportunities.length : 0}</Badge>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2">
          {loading ? (
            <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
              <CardContent className="py-10 space-y-4">
                <div className="flex items-center gap-3 mb-4">
                  <HiArrowPath className="w-5 h-5 text-primary animate-spin" />
                  <span className="text-sm font-medium">Generating report... This may take a minute.</span>
                </div>
                <Skeleton className="h-8 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-32 w-full rounded-xl mt-4" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </CardContent>
            </Card>
          ) : !displayReport ? (
            <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
              <CardContent className="flex flex-col items-center justify-center py-20">
                <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
                  <HiDocumentText className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">Build Your Report</h3>
                <p className="text-sm text-muted-foreground text-center max-w-sm">
                  {projects.length === 0
                    ? 'Complete some research first, then come back to generate reports.'
                    : 'Select a research project, configure sections, and click Generate Report.'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <ScrollArea className="h-[calc(100vh-220px)]">
              <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18] shadow-md">
                <CardContent className="pt-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-foreground">{displayReport?.report_title ?? 'Report'}</h3>
                    {pdfUrl && (
                      <Button size="sm" variant="outline" asChild>
                        <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                          <HiArrowDownTray className="w-4 h-4 mr-1.5" /> Download PDF
                        </a>
                      </Button>
                    )}
                  </div>

                  {displayReport?.executive_summary && (
                    <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
                      <h4 className="text-sm font-semibold text-primary mb-2 flex items-center gap-1.5"><HiDocumentText className="w-4 h-4" /> Executive Summary</h4>
                      <div className="text-sm text-foreground/80 leading-relaxed">{renderMarkdown(displayReport.executive_summary)}</div>
                    </div>
                  )}

                  {displayReport?.competitor_landscape && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold flex items-center gap-1.5"><FiUsers className="w-4 h-4 text-primary" /> Competitor Landscape</h4>
                      {displayReport.competitor_landscape?.overview && <p className="text-sm text-muted-foreground">{displayReport.competitor_landscape.overview}</p>}
                      {Array.isArray(displayReport.competitor_landscape?.competitors) && displayReport.competitor_landscape.competitors.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {displayReport.competitor_landscape.competitors.map((c: any, i: number) => (
                            <div key={i} className="p-3 rounded-xl bg-white/50 border border-border/40">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-semibold">{c?.name ?? ''}</span>
                                <Badge variant="outline" className="text-[10px]">{c?.market_position ?? ''}</Badge>
                              </div>
                              <p className="text-[11px] text-green-700">+ {c?.key_strength ?? ''}</p>
                              <p className="text-[11px] text-red-600">- {c?.key_weakness ?? ''}</p>
                            </div>
                          ))}
                        </div>
                      )}
                      {Array.isArray(displayReport.competitor_landscape?.competitive_gaps) && displayReport.competitor_landscape.competitive_gaps.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1.5">Competitive Gaps</p>
                          <div className="flex flex-wrap gap-1.5">
                            {displayReport.competitor_landscape.competitive_gaps.map((g: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-[10px] bg-amber-50 border-amber-200 text-amber-700">{g}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {displayReport?.market_sizing && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold flex items-center gap-1.5"><HiChartBar className="w-4 h-4 text-primary" /> Market Sizing</h4>
                      <div className="grid grid-cols-4 gap-3">
                        {[{ label: 'TAM', value: displayReport.market_sizing?.tam }, { label: 'SAM', value: displayReport.market_sizing?.sam }, { label: 'SOM', value: displayReport.market_sizing?.som }, { label: 'Growth', value: displayReport.market_sizing?.growth_rate }].map((m, i) => (
                          <div key={i} className="text-center p-3 rounded-xl bg-primary/5 border border-primary/10">
                            <p className="text-[10px] text-muted-foreground">{m.label}</p>
                            <p className="text-sm font-bold text-primary">{m.value || 'N/A'}</p>
                          </div>
                        ))}
                      </div>
                      {Array.isArray(displayReport.market_sizing?.key_drivers) && displayReport.market_sizing.key_drivers.length > 0 && (
                        <ul className="space-y-1">{displayReport.market_sizing.key_drivers.map((d: string, i: number) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground"><FiTarget className="w-3 h-3 mt-0.5 text-primary shrink-0" />{d}</li>
                        ))}</ul>
                      )}
                    </div>
                  )}

                  {Array.isArray(displayReport?.trend_analysis) && displayReport.trend_analysis.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold flex items-center gap-1.5"><FiTrendingUp className="w-4 h-4 text-primary" /> Trend Analysis</h4>
                      {displayReport.trend_analysis.map((t: any, i: number) => (
                        <div key={i} className="p-3 rounded-xl bg-white/50 border border-border/40">
                          <h5 className="text-sm font-medium">{t?.trend ?? ''}</h5>
                          <p className="text-xs text-muted-foreground mt-0.5">{t?.description ?? ''}</p>
                          <p className="text-[11px] text-primary font-medium mt-1">{t?.business_impact ?? ''}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {Array.isArray(displayReport?.recommendations) && displayReport.recommendations.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold flex items-center gap-1.5"><HiLightBulb className="w-4 h-4 text-primary" /> Recommendations</h4>
                      {displayReport.recommendations.map((r: any, i: number) => (
                        <div key={i} className="p-3 rounded-xl bg-white/50 border border-border/40">
                          <div className="flex items-center justify-between mb-1">
                            <h5 className="text-sm font-medium flex items-center gap-1.5"><FiCheckCircle className="w-3.5 h-3.5 text-primary" />{r?.recommendation ?? ''}</h5>
                            <Badge variant={r?.priority === 'High' ? 'default' : 'secondary'} className="text-[10px]">{r?.priority ?? ''}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground ml-5">{r?.rationale ?? ''}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {Array.isArray(displayReport?.sources) && displayReport.sources.length > 0 && (
                    <div className="pt-4 border-t border-border/40">
                      <h4 className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1"><FiBookOpen className="w-3 h-3" /> Sources</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {displayReport.sources.map((s: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-[10px]">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </ScrollArea>
          )}
        </div>
      </div>
    </div>
  )
}
