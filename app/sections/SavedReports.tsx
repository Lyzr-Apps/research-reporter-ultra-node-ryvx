'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { HiDocumentText, HiTrash, HiArrowDownTray, HiMagnifyingGlass, HiEye } from 'react-icons/hi2'
import { FiFileText, FiCalendar } from 'react-icons/fi'
import type { SavedReport } from './ReportBuilder'

interface SavedReportsProps {
  savedReports: SavedReport[]
  onDeleteReport: (id: string) => void
  onViewReport: (report: SavedReport) => void
  showSample: boolean
}

const SAMPLE_REPORTS: SavedReport[] = [
  {
    id: 'sample-1',
    report_title: 'EdTech Market Analysis 2024',
    topic: 'Online Education Platforms',
    created_at: '2024-12-15',
    executive_summary: 'The online education market is projected to reach $350B by 2025, with significant opportunities in AI-powered personalized learning and micro-credentialing.',
    pdf_url: '',
    report_data: {},
  },
  {
    id: 'sample-2',
    report_title: 'Sustainable Fashion Market Entry',
    topic: 'Eco-Friendly Clothing Brands',
    created_at: '2024-12-10',
    executive_summary: 'The sustainable fashion market grows at 9.7% CAGR. Key opportunities exist in direct-to-consumer recycled material clothing for Gen Z consumers.',
    pdf_url: '',
    report_data: {},
  },
  {
    id: 'sample-3',
    report_title: 'Campus Food Delivery Competitive Analysis',
    topic: 'University Food Delivery Services',
    created_at: '2024-12-05',
    executive_summary: 'A focused campus food delivery service can capture 15-20% market share by partnering with local restaurants and offering subscription-based plans for students.',
    pdf_url: '',
    report_data: {},
  },
]

export default function SavedReports({ savedReports, onDeleteReport, onViewReport, showSample }: SavedReportsProps) {
  const [search, setSearch] = useState('')
  const displayReports = showSample ? SAMPLE_REPORTS : savedReports
  const filtered = displayReports.filter(
    (r) =>
      (r.report_title ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (r.topic ?? '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Saved Reports</h2>
          <p className="text-sm text-muted-foreground mt-1">Access and manage your generated reports</p>
        </div>
        <Badge variant="secondary" className="text-xs">{filtered.length} report{filtered.length !== 1 ? 's' : ''}</Badge>
      </div>

      <div className="relative">
        <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search reports by title or topic..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 bg-white/60 backdrop-blur-sm border-border/60"
        />
      </div>

      {filtered.length === 0 ? (
        <Card className="backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center mb-4">
              <FiFileText className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="text-base font-medium text-foreground mb-1">No reports yet</h3>
            <p className="text-sm text-muted-foreground text-center max-w-xs">
              Generate your first report from the Report Builder to see it here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="h-[calc(100vh-260px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((report) => (
              <Card key={report.id} className="backdrop-blur-[16px] bg-white/75 border-white/[0.18] shadow-md hover:shadow-lg transition-all duration-200 group">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <HiDocumentText className="w-4 h-4 text-primary" />
                      </div>
                      <CardTitle className="text-sm font-semibold leading-tight line-clamp-2">{report.report_title || 'Untitled Report'}</CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Badge variant="outline" className="text-xs">{report.topic || 'General'}</Badge>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <FiCalendar className="w-3 h-3" />
                    <span>{report.created_at || 'Unknown date'}</span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                    {report.executive_summary || 'No summary available.'}
                  </p>
                  <div className="flex items-center gap-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1 text-xs h-8" onClick={() => onViewReport(report)}>
                      <HiEye className="w-3.5 h-3.5 mr-1" /> View
                    </Button>
                    {report.pdf_url && (
                      <Button size="sm" variant="outline" className="text-xs h-8" asChild>
                        <a href={report.pdf_url} target="_blank" rel="noopener noreferrer">
                          <HiArrowDownTray className="w-3.5 h-3.5" />
                        </a>
                      </Button>
                    )}
                    {!showSample && (
                      <Button size="sm" variant="ghost" className="text-xs h-8 text-destructive hover:text-destructive" onClick={() => onDeleteReport(report.id)}>
                        <HiTrash className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
