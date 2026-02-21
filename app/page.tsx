'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Label } from '@/components/ui/label'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import {
  FiLayout,
  FiBriefcase,
  FiImage,
  FiShoppingCart,
  FiEdit3,
  FiBox,
  FiMonitor,
  FiTablet,
  FiSmartphone,
  FiDownload,
  FiCode,
  FiRefreshCw,
  FiChevronDown,
  FiChevronUp,
  FiCheck,
  FiAlertCircle,
  FiGlobe,
  FiZap,
  FiSettings,
  FiLoader,
  FiEye,
  FiTerminal,
  FiCopy,
  FiCheckCircle,
  FiActivity,
} from 'react-icons/fi'

// ---------- TYPES ----------

interface AgentResponseData {
  final_html_code?: string
  improved_html_code?: string
  html_code?: string
  quality_score?: number
  site_title?: string
  website_type?: string
  sections_generated?: string[]
  improvements_made?: string[]
  design_feedback?: string
  accessibility_status?: string
}

interface WebsiteTypeOption {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

// ---------- CONSTANTS ----------

const AGENT_ID = '6999ee9cfb33449221e80719'

const THEME_VARS: React.CSSProperties = {
  '--background': '0 0% 100%',
  '--foreground': '0 0% 0%',
  '--card': '0 0% 100%',
  '--card-foreground': '0 0% 0%',
  '--primary': '0 100% 50%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '220 100% 50%',
  '--secondary-foreground': '0 0% 100%',
  '--accent': '50 100% 50%',
  '--accent-foreground': '0 0% 0%',
  '--muted': '0 0% 95%',
  '--muted-foreground': '0 0% 40%',
  '--border': '0 0% 0%',
  '--ring': '0 100% 50%',
} as React.CSSProperties

const websiteTypes: WebsiteTypeOption[] = [
  { id: 'landing-page', label: 'Landing Page', icon: FiLayout },
  { id: 'business-site', label: 'Business', icon: FiBriefcase },
  { id: 'portfolio', label: 'Portfolio', icon: FiImage },
  { id: 'e-commerce', label: 'E-commerce', icon: FiShoppingCart },
  { id: 'blog', label: 'Blog', icon: FiEdit3 },
  { id: 'saas', label: 'SaaS', icon: FiBox },
]

const placeholders: Record<string, string> = {
  'landing-page': 'Describe your landing page -- include hero section, features, CTA, testimonials, and any specific style preferences...',
  'business-site': 'Describe your business website -- include company info, services, about page, contact details, and branding preferences...',
  'portfolio': 'Describe your portfolio -- include project types, about section, skills, contact info, and design style...',
  'e-commerce': 'Describe your e-commerce store -- include product types, categories, brand style, and any specific sections...',
  'blog': 'Describe your blog -- include topics, layout preference, sidebar content, and visual style...',
  'saas': 'Describe your SaaS product page -- include features, pricing tiers, testimonials, and design direction...',
}

const viewportWidths: Record<string, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
}

const SAMPLE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Velocity - Launch Faster</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:system-ui,-apple-system,sans-serif;color:#111;background:#fff}
.hero{min-height:80vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:2rem;background:linear-gradient(135deg,#000 0%,#1a1a2e 100%);color:#fff}
.hero h1{font-size:3.5rem;font-weight:800;letter-spacing:-0.02em;margin-bottom:1rem;line-height:1.1}
.hero p{font-size:1.25rem;max-width:600px;opacity:0.85;margin-bottom:2rem;line-height:1.6}
.btn{display:inline-block;padding:1rem 2.5rem;background:#e50000;color:#fff;text-decoration:none;font-weight:700;font-size:1rem;border:none;cursor:pointer;transition:transform 0.2s}
.btn:hover{transform:translateY(-2px)}
.features{display:grid;grid-template-columns:repeat(3,1fr);gap:2rem;padding:5rem 3rem;max-width:1200px;margin:0 auto}
.feature{border:2px solid #000;padding:2rem}
.feature h3{font-size:1.25rem;font-weight:700;margin-bottom:0.75rem}
.feature p{font-size:0.95rem;opacity:0.7;line-height:1.5}
footer{text-align:center;padding:2rem;border-top:2px solid #000;font-size:0.875rem;opacity:0.6}
</style>
</head>
<body>
<section class="hero">
<h1>Build Websites<br>at Velocity</h1>
<p>The AI-powered platform that transforms your ideas into production-ready websites in seconds. No coding required.</p>
<a href="#" class="btn">Get Started Free</a>
</section>
<section class="features">
<div class="feature">
<h3>AI Generation</h3>
<p>Describe your vision in plain language and watch it come to life with intelligent code generation.</p>
</div>
<div class="feature">
<h3>Instant Preview</h3>
<p>See your website render in real-time as the AI builds each section to your specifications.</p>
</div>
<div class="feature">
<h3>Export Ready</h3>
<p>Download production-quality HTML that works everywhere. No dependencies, no lock-in.</p>
</div>
</section>
<footer>&copy; 2024 Velocity. Built with precision.</footer>
</body>
</html>`

const SAMPLE_SECTIONS = ['Hero Section', 'Features Grid', 'Footer']
const SAMPLE_IMPROVEMENTS = ['Added semantic HTML5 elements', 'Improved color contrast ratio', 'Optimized responsive breakpoints']

// ---------- ERROR BOUNDARY ----------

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
              className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium border-2 border-foreground"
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

// ---------- MARKDOWN RENDERER ----------

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ---------- INLINE COMPONENTS ----------

function WebsiteTypeButton({
  type,
  isSelected,
  onClick,
}: {
  type: WebsiteTypeOption
  isSelected: boolean
  onClick: () => void
}) {
  const IconComp = type.icon
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex flex-col items-center justify-center gap-1.5 p-3 border-2 border-foreground transition-colors font-sans text-xs font-medium',
        isSelected
          ? 'bg-foreground text-background'
          : 'bg-background text-foreground hover:bg-muted'
      )}
    >
      <IconComp className="w-5 h-5" />
      <span>{type.label}</span>
    </button>
  )
}

function ViewportButton({
  mode,
  currentMode,
  icon: Icon,
  label,
  onClick,
}: {
  mode: string
  currentMode: string
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={cn(
        'p-2 border-2 border-foreground transition-colors',
        mode === currentMode
          ? 'bg-foreground text-background'
          : 'bg-background text-foreground hover:bg-muted'
      )}
    >
      <Icon className="w-4 h-4" />
    </button>
  )
}

function QualityScoreDisplay({ score }: { score: number }) {
  const normalizedScore = Math.min(Math.max(score, 0), 10)
  const percentage = normalizedScore * 10
  const getScoreColor = () => {
    if (normalizedScore >= 8) return 'text-green-700'
    if (normalizedScore >= 6) return 'text-yellow-700'
    return 'text-red-700'
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Quality Score</span>
        <span className={cn('text-lg font-bold font-mono', getScoreColor())}>
          {normalizedScore}/10
        </span>
      </div>
      <div className="w-full h-2 bg-muted border border-foreground">
        <div
          className="h-full bg-foreground transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

function EmptyPreview() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      <div className="border-2 border-dashed border-muted-foreground/30 p-12 w-full max-w-md">
        <FiGlobe className="w-16 h-16 mx-auto mb-6 text-muted-foreground/40" />
        <h3 className="text-lg font-bold mb-2 text-foreground">Your website preview will appear here</h3>
        <p className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed">
          Select a website type, describe what you want, and click Generate to see it come to life.
        </p>
      </div>
    </div>
  )
}

function LoadingPreview({ status }: { status: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      <div className="space-y-8 w-full max-w-sm">
        <FiLoader className="w-12 h-12 mx-auto animate-spin text-foreground" />
        <div className="space-y-2">
          <p className="text-sm font-bold uppercase tracking-widest text-foreground">{status || 'Generating...'}</p>
          <div className="flex justify-center gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 bg-foreground animate-pulse"
                style={{ animationDelay: `${i * 200}ms` }}
              />
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-32 w-full" />
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        </div>
      </div>
    </div>
  )
}

function AgentStatusPanel({ isActive }: { isActive: boolean }) {
  return (
    <div className="border-2 border-foreground p-3">
      <div className="flex items-center gap-2 mb-2">
        <FiActivity className="w-3.5 h-3.5" />
        <span className="text-xs font-bold uppercase tracking-widest">Agent Status</span>
      </div>
      <div className="flex items-center gap-2">
        <div className={cn('w-2 h-2', isActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40')} />
        <span className="text-xs font-medium">Website Builder Coordinator</span>
        <span className="text-xs text-muted-foreground ml-auto">
          {isActive ? 'Processing' : 'Ready'}
        </span>
      </div>
    </div>
  )
}

// ---------- MAIN PAGE ----------

export default function Page() {
  // --- State ---
  const [websiteType, setWebsiteType] = useState<string>('landing-page')
  const [prompt, setPrompt] = useState('')
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [mobileFirst, setMobileFirst] = useState(false)
  const [minimalAnimations, setMinimalAnimations] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationStatus, setGenerationStatus] = useState('')
  const [generatedHtml, setGeneratedHtml] = useState('')
  const [qualityScore, setQualityScore] = useState(0)
  const [siteTitle, setSiteTitle] = useState('')
  const [websiteTypeResult, setWebsiteTypeResult] = useState('')
  const [sectionsGenerated, setSectionsGenerated] = useState<string[]>([])
  const [improvementsMade, setImprovementsMade] = useState<string[]>([])
  const [designFeedback, setDesignFeedback] = useState('')
  const [accessibilityStatus, setAccessibilityStatus] = useState('')
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [showSource, setShowSource] = useState(false)
  const [refinementPrompt, setRefinementPrompt] = useState('')
  const [promptHistory, setPromptHistory] = useState<string[]>([])
  const [hasGenerated, setHasGenerated] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [activeTab, setActiveTab] = useState<'build' | 'preview'>('build')
  const [sampleDataOn, setSampleDataOn] = useState(false)
  const [codeCopied, setCodeCopied] = useState(false)

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const statusIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // --- Sample Data Effect ---
  useEffect(() => {
    if (sampleDataOn) {
      setGeneratedHtml(SAMPLE_HTML)
      setQualityScore(8.5)
      setSiteTitle('Velocity - Launch Faster')
      setWebsiteTypeResult('landing-page')
      setSectionsGenerated(SAMPLE_SECTIONS)
      setImprovementsMade(SAMPLE_IMPROVEMENTS)
      setDesignFeedback('Clean and modern layout with strong visual hierarchy. The hero section effectively communicates the value proposition. Feature cards use consistent spacing.')
      setAccessibilityStatus('WCAG 2.1 AA Compliant - All contrast ratios pass, semantic HTML used throughout, keyboard navigable.')
      setHasGenerated(true)
      setPrompt('A modern SaaS landing page for an AI website builder called Velocity. Include a bold hero section with a dark background, three feature cards, and a minimal footer.')
      setPromptHistory([
        'A modern SaaS landing page for an AI website builder called Velocity.',
      ])
    } else {
      if (!isGenerating) {
        setGeneratedHtml('')
        setQualityScore(0)
        setSiteTitle('')
        setWebsiteTypeResult('')
        setSectionsGenerated([])
        setImprovementsMade([])
        setDesignFeedback('')
        setAccessibilityStatus('')
        setHasGenerated(false)
        setPrompt('')
        setPromptHistory([])
        setRefinementPrompt('')
        setShowSource(false)
        setErrorMessage('')
      }
    }
  }, [sampleDataOn])

  // --- Textarea auto-resize ---
  const handleTextareaChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = e.target.scrollHeight + 'px'
  }, [])

  // --- Generate ---
  const handleGenerate = useCallback(async () => {
    if (!prompt.trim() || isGenerating) return
    setIsGenerating(true)
    setErrorMessage('')
    setShowSource(false)

    const statuses = ['Analyzing requirements...', 'Generating code...', 'Polishing design...', 'Almost there...']
    let statusIndex = 0
    setGenerationStatus(statuses[0])
    statusIntervalRef.current = setInterval(() => {
      statusIndex = (statusIndex + 1) % statuses.length
      setGenerationStatus(statuses[statusIndex])
    }, 3000)

    const preferences: string[] = []
    if (darkMode) preferences.push('dark mode')
    if (mobileFirst) preferences.push('mobile-first design')
    if (minimalAnimations) preferences.push('minimal animations')

    const message = `Website Type: ${websiteType}\n\nDescription: ${prompt}${preferences.length > 0 ? `\n\nPreferences: ${preferences.join(', ')}` : ''}`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (statusIntervalRef.current) clearInterval(statusIntervalRef.current)

      if (result.success) {
        const data: AgentResponseData = result?.response?.result || {}

        const htmlCode =
          data?.final_html_code ||
          data?.improved_html_code ||
          data?.html_code ||
          (typeof data === 'string' ? (data as string) : '') ||
          result?.response?.message ||
          ''

        setGeneratedHtml(htmlCode)
        setQualityScore(data?.quality_score || 0)
        setSiteTitle(data?.site_title || '')
        setWebsiteTypeResult(data?.website_type || websiteType)
        setSectionsGenerated(Array.isArray(data?.sections_generated) ? data.sections_generated : [])
        setImprovementsMade(Array.isArray(data?.improvements_made) ? data.improvements_made : [])
        setDesignFeedback(data?.design_feedback || '')
        setAccessibilityStatus(data?.accessibility_status || '')
        setHasGenerated(true)
        setPromptHistory((prev) => [...prev, prompt])
        setActiveTab('preview')
      } else {
        setErrorMessage(result?.error || 'Generation failed. Please try again.')
      }
    } catch {
      if (statusIntervalRef.current) clearInterval(statusIntervalRef.current)
      setErrorMessage('An unexpected error occurred. Please try again.')
    } finally {
      setIsGenerating(false)
      setGenerationStatus('')
    }
  }, [prompt, isGenerating, websiteType, darkMode, mobileFirst, minimalAnimations])

  // --- Refine ---
  const handleRefine = useCallback(async () => {
    if (!refinementPrompt.trim() || isGenerating) return
    setIsGenerating(true)
    setErrorMessage('')

    const statuses = ['Processing refinement...', 'Updating design...', 'Polishing...']
    let statusIndex = 0
    setGenerationStatus(statuses[0])
    statusIntervalRef.current = setInterval(() => {
      statusIndex = (statusIndex + 1) % statuses.length
      setGenerationStatus(statuses[statusIndex])
    }, 3000)

    const message = `Website Type: ${websiteType}\n\nOriginal Description: ${prompt}\n\nRefinement Request: ${refinementPrompt}\n\nPrevious HTML code to refine:\n${generatedHtml.substring(0, 2000)}...`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (statusIntervalRef.current) clearInterval(statusIntervalRef.current)

      if (result.success) {
        const data: AgentResponseData = result?.response?.result || {}
        const htmlCode =
          data?.final_html_code ||
          data?.improved_html_code ||
          data?.html_code ||
          (typeof data === 'string' ? (data as string) : '') ||
          result?.response?.message ||
          ''

        if (htmlCode) setGeneratedHtml(htmlCode)
        if (data?.quality_score) setQualityScore(data.quality_score)
        if (data?.site_title) setSiteTitle(data.site_title)
        if (data?.website_type) setWebsiteTypeResult(data.website_type)
        if (Array.isArray(data?.sections_generated)) setSectionsGenerated(data.sections_generated)
        if (Array.isArray(data?.improvements_made)) setImprovementsMade(data.improvements_made)
        if (data?.design_feedback) setDesignFeedback(data.design_feedback)
        if (data?.accessibility_status) setAccessibilityStatus(data.accessibility_status)

        setPromptHistory((prev) => [...prev, refinementPrompt])
        setRefinementPrompt('')
        setActiveTab('preview')
      } else {
        setErrorMessage(result?.error || 'Refinement failed. Please try again.')
      }
    } catch {
      if (statusIntervalRef.current) clearInterval(statusIntervalRef.current)
      setErrorMessage('An unexpected error occurred. Please try again.')
    } finally {
      setIsGenerating(false)
      setGenerationStatus('')
    }
  }, [refinementPrompt, isGenerating, websiteType, prompt, generatedHtml])

  // --- Download ---
  const handleDownload = useCallback(() => {
    if (!generatedHtml) return
    const blob = new Blob([generatedHtml], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${siteTitle || 'website'}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [generatedHtml, siteTitle])

  // --- Copy Code ---
  const handleCopyCode = useCallback(() => {
    if (!generatedHtml) return
    navigator.clipboard.writeText(generatedHtml).then(() => {
      setCodeCopied(true)
      setTimeout(() => setCodeCopied(false), 2000)
    })
  }, [generatedHtml])

  // --- Start Over ---
  const handleStartOver = useCallback(() => {
    setPrompt('')
    setGeneratedHtml('')
    setQualityScore(0)
    setSiteTitle('')
    setWebsiteTypeResult('')
    setSectionsGenerated([])
    setImprovementsMade([])
    setDesignFeedback('')
    setAccessibilityStatus('')
    setHasGenerated(false)
    setPromptHistory([])
    setRefinementPrompt('')
    setShowSource(false)
    setErrorMessage('')
    setSampleDataOn(false)
    setActiveTab('build')
  }, [])

  // --- Render ---
  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans flex flex-col">
        {/* ===== HEADER ===== */}
        <header className="border-b-2 border-foreground bg-background">
          <div className="flex items-center justify-between px-4 lg:px-6 h-14">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary flex items-center justify-center">
                <FiZap className="w-4 h-4 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight leading-none">Website Builder</h1>
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-medium">Prompt to Production</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs font-medium text-muted-foreground cursor-pointer">
                  Sample Data
                </Label>
                <Switch
                  id="sample-toggle"
                  checked={sampleDataOn}
                  onCheckedChange={setSampleDataOn}
                />
              </div>
              <Separator orientation="vertical" className="h-6 bg-foreground" />
              <Button
                variant="outline"
                size="sm"
                onClick={handleStartOver}
                className="text-xs font-bold uppercase tracking-wider border-2 border-foreground h-8"
              >
                <FiRefreshCw className="w-3 h-3 mr-1.5" />
                Start Over
              </Button>
            </div>
          </div>
        </header>

        {/* ===== MOBILE TAB TOGGLE ===== */}
        <div className="lg:hidden border-b-2 border-foreground flex">
          <button
            onClick={() => setActiveTab('build')}
            className={cn(
              'flex-1 py-2.5 text-xs font-bold uppercase tracking-widest text-center border-r border-foreground transition-colors',
              activeTab === 'build' ? 'bg-foreground text-background' : 'bg-background text-foreground'
            )}
          >
            <FiSettings className="w-3.5 h-3.5 inline mr-1.5" />
            Build
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={cn(
              'flex-1 py-2.5 text-xs font-bold uppercase tracking-widest text-center transition-colors',
              activeTab === 'preview' ? 'bg-foreground text-background' : 'bg-background text-foreground'
            )}
          >
            <FiEye className="w-3.5 h-3.5 inline mr-1.5" />
            Preview
          </button>
        </div>

        {/* ===== MAIN CONTENT ===== */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* ----- LEFT PANEL: BUILD CONTROLS ----- */}
          <div
            className={cn(
              'lg:w-[40%] lg:min-w-[380px] lg:max-w-[520px] border-r-0 lg:border-r-2 border-foreground flex flex-col overflow-hidden',
              activeTab === 'build' ? 'flex' : 'hidden lg:flex'
            )}
          >
            <ScrollArea className="flex-1">
              <div className="p-4 lg:p-6 space-y-6">
                {/* Website Type Selector */}
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground flex items-center gap-2">
                    <FiLayout className="w-3.5 h-3.5" />
                    Website Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {websiteTypes.map((type) => (
                      <WebsiteTypeButton
                        key={type.id}
                        type={type}
                        isSelected={websiteType === type.id}
                        onClick={() => setWebsiteType(type.id)}
                      />
                    ))}
                  </div>
                </div>

                {/* Prompt Input */}
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground flex items-center gap-2">
                    <FiEdit3 className="w-3.5 h-3.5" />
                    Describe Your Website
                  </label>
                  <div className="relative">
                    <textarea
                      ref={textareaRef}
                      value={prompt}
                      onChange={handleTextareaChange}
                      placeholder={placeholders[websiteType] || placeholders['landing-page']}
                      rows={4}
                      className="w-full bg-background text-foreground border-2 border-foreground p-3 text-sm font-sans resize-none focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-muted-foreground/60 min-h-[120px]"
                    />
                    <span className="absolute bottom-2 right-2 text-[10px] text-muted-foreground font-mono">
                      {prompt.length}
                    </span>
                  </div>
                </div>

                {/* Advanced Preferences */}
                <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
                  <CollapsibleTrigger className="flex items-center justify-between w-full py-2 text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors">
                    <span className="flex items-center gap-2">
                      <FiSettings className="w-3.5 h-3.5" />
                      Advanced Preferences
                    </span>
                    {advancedOpen ? (
                      <FiChevronUp className="w-4 h-4" />
                    ) : (
                      <FiChevronDown className="w-4 h-4" />
                    )}
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="space-y-3 pt-3 pb-1">
                      <div className="flex items-center justify-between p-3 border-2 border-foreground">
                        <Label htmlFor="dark-mode" className="text-sm font-medium cursor-pointer">Dark Mode</Label>
                        <Switch id="dark-mode" checked={darkMode} onCheckedChange={setDarkMode} />
                      </div>
                      <div className="flex items-center justify-between p-3 border-2 border-foreground">
                        <Label htmlFor="mobile-first" className="text-sm font-medium cursor-pointer">Mobile-First</Label>
                        <Switch id="mobile-first" checked={mobileFirst} onCheckedChange={setMobileFirst} />
                      </div>
                      <div className="flex items-center justify-between p-3 border-2 border-foreground">
                        <Label htmlFor="min-anim" className="text-sm font-medium cursor-pointer">Minimal Animations</Label>
                        <Switch id="min-anim" checked={minimalAnimations} onCheckedChange={setMinimalAnimations} />
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* Generate Button */}
                <Button
                  onClick={handleGenerate}
                  disabled={!prompt.trim() || isGenerating}
                  className="w-full h-12 text-sm font-bold uppercase tracking-widest border-2 border-foreground bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
                >
                  {isGenerating ? (
                    <span className="flex items-center gap-2">
                      <FiLoader className="w-4 h-4 animate-spin" />
                      {generationStatus}
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <FiZap className="w-4 h-4" />
                      Generate Website
                    </span>
                  )}
                </Button>

                {/* Error Message */}
                {errorMessage && (
                  <div className="border-2 border-primary bg-primary/5 p-3 flex items-start gap-2">
                    <FiAlertCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-foreground">{errorMessage}</p>
                  </div>
                )}

                {/* Refinement Section */}
                {hasGenerated && !isGenerating && (
                  <div className="space-y-3 pt-2">
                    <Separator className="bg-foreground" />
                    <label className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground flex items-center gap-2">
                      <FiRefreshCw className="w-3.5 h-3.5" />
                      Refine Your Website
                    </label>

                    {/* Prompt History */}
                    {promptHistory.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">History</span>
                        <div className="space-y-1">
                          {promptHistory.map((ph, i) => (
                            <div
                              key={i}
                              className="text-xs bg-muted p-2 border border-foreground/20 truncate"
                              title={ph}
                            >
                              <span className="text-muted-foreground font-mono mr-1.5">{i + 1}.</span>
                              {ph}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <textarea
                      value={refinementPrompt}
                      onChange={(e) => setRefinementPrompt(e.target.value)}
                      placeholder="Describe changes: adjust colors, add sections, change layout..."
                      rows={3}
                      className="w-full bg-background text-foreground border-2 border-foreground p-3 text-sm font-sans resize-none focus:outline-none focus:ring-2 focus:ring-primary placeholder:text-muted-foreground/60"
                    />
                    <Button
                      onClick={handleRefine}
                      disabled={!refinementPrompt.trim() || isGenerating}
                      className="w-full h-10 text-xs font-bold uppercase tracking-widest border-2 border-foreground bg-foreground text-background hover:bg-foreground/90 disabled:opacity-40"
                    >
                      {isGenerating ? (
                        <span className="flex items-center gap-2">
                          <FiLoader className="w-3.5 h-3.5 animate-spin" />
                          {generationStatus}
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <FiRefreshCw className="w-3.5 h-3.5" />
                          Refine Website
                        </span>
                      )}
                    </Button>
                  </div>
                )}

                {/* Results Info Panel */}
                {hasGenerated && !isGenerating && (
                  <div className="space-y-4 pt-2">
                    <Separator className="bg-foreground" />

                    {/* Site Title */}
                    {siteTitle && (
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Site Title</span>
                        <p className="text-sm font-bold">{siteTitle}</p>
                      </div>
                    )}

                    {/* Website Type Result */}
                    {websiteTypeResult && (
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Type</span>
                        <Badge variant="outline" className="text-xs font-mono border-foreground">
                          {websiteTypeResult}
                        </Badge>
                      </div>
                    )}

                    {/* Quality Score */}
                    {qualityScore > 0 && <QualityScoreDisplay score={qualityScore} />}

                    {/* Sections Generated */}
                    {sectionsGenerated.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Sections</span>
                        <div className="flex flex-wrap gap-1.5">
                          {sectionsGenerated.map((section, i) => (
                            <Badge key={i} variant="secondary" className="text-[11px] font-medium border border-foreground/20">
                              {section}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Improvements Made */}
                    {improvementsMade.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Improvements</span>
                        <ul className="space-y-1">
                          {improvementsMade.map((imp, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs">
                              <FiCheck className="w-3 h-3 mt-0.5 text-green-600 flex-shrink-0" />
                              <span>{imp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Design Feedback */}
                    {designFeedback && (
                      <div className="space-y-2">
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Design Feedback</span>
                        <div className="text-xs leading-relaxed bg-muted p-3 border border-foreground/20">
                          {renderMarkdown(designFeedback)}
                        </div>
                      </div>
                    )}

                    {/* Accessibility Status */}
                    {accessibilityStatus && (
                      <div className="space-y-2">
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Accessibility</span>
                        <div className="flex items-start gap-2 text-xs bg-muted p-3 border border-foreground/20">
                          <FiCheckCircle className="w-3.5 h-3.5 mt-0.5 text-green-600 flex-shrink-0" />
                          <span className="leading-relaxed">{accessibilityStatus}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Agent Status */}
                <div className="pt-2">
                  <AgentStatusPanel isActive={isGenerating} />
                </div>
              </div>
            </ScrollArea>
          </div>

          {/* ----- RIGHT PANEL: PREVIEW ----- */}
          <div
            className={cn(
              'flex-1 flex flex-col overflow-hidden bg-muted',
              activeTab === 'preview' ? 'flex' : 'hidden lg:flex'
            )}
          >
            {/* Viewport Controls + Action Bar */}
            <div className="bg-background border-b-2 border-foreground px-4 py-2 flex items-center justify-between gap-2 flex-shrink-0">
              <div className="flex items-center gap-1">
                <ViewportButton
                  mode="desktop"
                  currentMode={viewport}
                  icon={FiMonitor}
                  label="Desktop"
                  onClick={() => setViewport('desktop')}
                />
                <ViewportButton
                  mode="tablet"
                  currentMode={viewport}
                  icon={FiTablet}
                  label="Tablet"
                  onClick={() => setViewport('tablet')}
                />
                <ViewportButton
                  mode="mobile"
                  currentMode={viewport}
                  icon={FiSmartphone}
                  label="Mobile"
                  onClick={() => setViewport('mobile')}
                />
              </div>

              <div className="flex items-center gap-1.5">
                {generatedHtml && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSource(!showSource)}
                      className={cn(
                        'text-xs font-bold uppercase tracking-wider border-2 border-foreground h-8',
                        showSource ? 'bg-foreground text-background' : ''
                      )}
                    >
                      <FiCode className="w-3 h-3 mr-1.5" />
                      {showSource ? 'Preview' : 'Source'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopyCode}
                      className="text-xs font-bold uppercase tracking-wider border-2 border-foreground h-8"
                    >
                      {codeCopied ? (
                        <FiCheck className="w-3 h-3 mr-1.5" />
                      ) : (
                        <FiCopy className="w-3 h-3 mr-1.5" />
                      )}
                      {codeCopied ? 'Copied' : 'Copy'}
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleDownload}
                      className="text-xs font-bold uppercase tracking-wider border-2 border-foreground h-8 bg-primary text-primary-foreground"
                    >
                      <FiDownload className="w-3 h-3 mr-1.5" />
                      Download
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Preview Content */}
            <div className="flex-1 overflow-hidden flex items-start justify-center p-4">
              {isGenerating ? (
                <div className="w-full h-full bg-background border-2 border-foreground">
                  <LoadingPreview status={generationStatus} />
                </div>
              ) : !generatedHtml ? (
                <div className="w-full h-full bg-background border-2 border-foreground">
                  <EmptyPreview />
                </div>
              ) : showSource ? (
                <div
                  className="bg-background border-2 border-foreground h-full overflow-hidden flex flex-col"
                  style={{
                    width: viewportWidths[viewport],
                    maxWidth: '100%',
                  }}
                >
                  <div className="flex items-center justify-between px-3 py-2 bg-foreground text-background border-b-2 border-foreground flex-shrink-0">
                    <span className="text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                      <FiTerminal className="w-3.5 h-3.5" />
                      HTML Source
                    </span>
                    <span className="text-[10px] font-mono opacity-60">
                      {generatedHtml.length.toLocaleString()} chars
                    </span>
                  </div>
                  <ScrollArea className="flex-1">
                    <pre className="p-4 text-xs font-mono leading-relaxed whitespace-pre-wrap break-all">
                      <code>{generatedHtml}</code>
                    </pre>
                  </ScrollArea>
                </div>
              ) : (
                <div
                  className="bg-white border-2 border-foreground h-full overflow-hidden"
                  style={{
                    width: viewportWidths[viewport],
                    maxWidth: '100%',
                    transition: 'width 0.3s ease',
                  }}
                >
                  <iframe
                    srcDoc={generatedHtml}
                    className="w-full h-full border-0"
                    sandbox="allow-scripts allow-same-origin"
                    title="Website Preview"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
