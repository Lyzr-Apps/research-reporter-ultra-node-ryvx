'use client'

import { HiMagnifyingGlass, HiDocumentText, HiFolder, HiChevronLeft, HiChevronRight } from 'react-icons/hi2'
import { BiAnalyse } from 'react-icons/bi'
import { Button } from '@/components/ui/button'

interface SidebarProps {
  activeSection: string
  onSectionChange: (section: string) => void
  collapsed: boolean
  onToggleCollapse: () => void
}

const NAV_ITEMS = [
  { id: 'research', label: 'Research Dashboard', icon: HiMagnifyingGlass },
  { id: 'reports', label: 'Report Builder', icon: HiDocumentText },
  { id: 'saved', label: 'Saved Reports', icon: HiFolder },
]

export default function Sidebar({ activeSection, onSectionChange, collapsed, onToggleCollapse }: SidebarProps) {
  return (
    <div className={`flex flex-col h-full border-r border-border/50 backdrop-blur-[16px] bg-white/75 transition-all duration-300 ${collapsed ? 'w-[68px]' : 'w-[240px]'}`}>
      <div className="flex items-center gap-3 px-4 py-5 border-b border-border/50">
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary text-primary-foreground shrink-0">
          <BiAnalyse className="w-5 h-5" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-sm font-semibold text-foreground leading-tight truncate">Market Research</h1>
            <p className="text-[11px] text-muted-foreground leading-tight">Student Entrepreneurs</p>
          </div>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id
          const Icon = item.icon
          return (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          )
        })}
      </nav>

      <div className="px-3 py-3 border-t border-border/50">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className="w-full flex items-center justify-center gap-2 text-muted-foreground hover:text-foreground"
        >
          {collapsed ? <HiChevronRight className="w-4 h-4" /> : <HiChevronLeft className="w-4 h-4" />}
          {!collapsed && <span className="text-xs">Collapse</span>}
        </Button>
      </div>

      <div className="px-3 pb-4">
        <div className={`rounded-xl bg-secondary/60 p-3 ${collapsed ? 'hidden' : ''}`}>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Powered by AI agents for comprehensive market research and report generation.
          </p>
        </div>
      </div>
    </div>
  )
}
