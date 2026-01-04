'use client'

import React, { useState, useCallback, useMemo, Suspense } from 'react'
import dynamic from 'next/dynamic'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

// Dynamically import TooltipProvider to avoid context issues during static generation
const TooltipProvider = dynamic(
  () => import('@/components/ui/tooltip').then(mod => ({ default: mod.TooltipProvider })),
  { ssr: false }
)

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Download,
  Copy,
  ChevronDown,
  Loader2,
  DollarSign,
  Zap,
  BarChart3,
  Info,
  CheckCircle,
  AlertCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Types for API responses
interface CostBreakdown {
  agents?: number
  knowledge_bases?: number
  tool_integrations?: number
  total_setup?: number
  per_call_costs?: number
  monthly_usage_costs?: number
  agent_creation?: number
  knowledge_base_setup?: number
  per_query_usage?: number
  storage_compute_included?: string
}

interface ArchitectureDesign {
  architecture_pattern: string
  agent_count: number
  agent_specializations: string[]
  knowledge_bases?: Array<{ quantity: number; type: string }>
  tools_needed?: string[]
  recommended_model?: string
  estimated_tokens_per_request?: number
  reasoning?: string
}

interface RequirementsExtracted {
  core_functionality: string[]
  data_sources: string[]
  user_interactions: string[]
  complexity_level: string
  knowledge_base_needed: string | string[]
  tools_required: string[]
  estimated_sessions_monthly: number
  estimated_queries_per_session: number
}

interface CostEstimate {
  setup_cost: number
  per_call_cost: number
  monthly_cost_estimate: number
  cost_breakdown: CostBreakdown
  cost_per_session: number
  cost_per_query: number
  total_monthly_with_assumptions: number
}

interface CalculatorResponse {
  problem_statement: string
  requirements_extracted: RequirementsExtracted
  architecture_design: ArchitectureDesign
  cost_estimate: CostEstimate
  summary: string
  recommendations: string[]
}

interface APIResponse {
  success: boolean
  response?: CalculatorResponse | { raw_response?: string; error?: string }
  raw_response?: string
  error?: string
}

// Format currency helper
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

// Architecture Pattern Visualizer
function ArchitectureVisualizer({
  pattern,
  agentCount,
}: {
  pattern: string
  agentCount: number
}) {
  const getPattern = () => {
    switch (pattern.toLowerCase()) {
      case 'single agent':
        return (
          <div className="flex items-center justify-center gap-4 py-6">
            <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-semibold">
              Agent
            </div>
          </div>
        )
      case 'multi-agent':
        return (
          <div className="flex items-center justify-center gap-2 py-6 flex-wrap">
            {Array.from({ length: agentCount }).map((_, i) => (
              <div key={i} className="flex items-center">
                <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white text-sm font-semibold text-center">
                  Agent {i + 1}
                </div>
                {i < agentCount - 1 && <div className="w-4 h-px bg-blue-400 mx-2" />}
              </div>
            ))}
          </div>
        )
      case 'manager-subagent':
      default:
        return (
          <div className="flex flex-col items-center justify-center gap-4 py-6">
            <div className="w-28 h-16 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg flex items-center justify-center text-white font-semibold text-center">
              Manager
            </div>
            <div className="w-px h-6 bg-blue-400" />
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {Array.from({ length: Math.min(agentCount - 1, 4) }).map(
                (_, i) => (
                  <div key={i} className="w-20 h-20 bg-blue-500 rounded-lg flex items-center justify-center text-white text-xs font-semibold text-center">
                    SubAgent {i + 1}
                  </div>
                )
              )}
              {agentCount > 5 && (
                <div className="w-20 h-20 bg-blue-500 rounded-lg flex items-center justify-center text-white text-xs font-semibold">
                  +{agentCount - 5} more
                </div>
              )}
            </div>
          </div>
        )
    }
  }

  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg border border-slate-700 overflow-hidden">
      {getPattern()}
    </div>
  )
}

// Loading skeleton
function ResultsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}

// Component breakdown table
function ComponentBreakdownTable({
  architecture,
  costEstimate,
}: {
  architecture: ArchitectureDesign
  costEstimate: CostEstimate
}) {
  const components = useMemo(() => {
    const breakdown: Array<{
      name: string
      quantity: number
      unitCost: number
      totalCost: number
    }> = []

    const costs = costEstimate.cost_breakdown

    // Agents
    if (costs.agent_creation !== undefined) {
      breakdown.push({
        name: 'Agent Setup',
        quantity: architecture.agent_count,
        unitCost: costs.agent_creation / architecture.agent_count,
        totalCost: costs.agent_creation,
      })
    } else if (costs.agents !== undefined) {
      breakdown.push({
        name: 'Agent Setup',
        quantity: architecture.agent_count,
        unitCost: costs.agents / architecture.agent_count,
        totalCost: costs.agents,
      })
    }

    // Knowledge Bases
    if (costs.knowledge_base_setup !== undefined && costs.knowledge_base_setup > 0) {
      const kbCount = architecture.knowledge_bases?.length || 1
      breakdown.push({
        name: 'Knowledge Base Setup',
        quantity: kbCount,
        unitCost: costs.knowledge_base_setup / kbCount,
        totalCost: costs.knowledge_base_setup,
      })
    } else if (costs.knowledge_bases !== undefined && costs.knowledge_bases > 0) {
      const kbCount = architecture.knowledge_bases?.length || 1
      breakdown.push({
        name: 'Knowledge Base Setup',
        quantity: kbCount,
        unitCost: costs.knowledge_bases / kbCount,
        totalCost: costs.knowledge_bases,
      })
    }

    // Tool Integrations
    if (
      costs.tool_integrations !== undefined &&
      costs.tool_integrations > 0
    ) {
      const toolCount = architecture.tools_needed?.length || 1
      breakdown.push({
        name: 'Tool Integrations',
        quantity: toolCount,
        unitCost: costs.tool_integrations / toolCount,
        totalCost: costs.tool_integrations,
      })
    }

    // Monthly usage
    if (costs.per_query_usage !== undefined && costs.per_query_usage > 0) {
      breakdown.push({
        name: 'Monthly Usage (Queries)',
        quantity: 1,
        unitCost: costs.per_query_usage,
        totalCost: costs.per_query_usage,
      })
    } else if (
      costs.monthly_usage_costs !== undefined &&
      costs.monthly_usage_costs > 0
    ) {
      breakdown.push({
        name: 'Monthly Usage',
        quantity: 1,
        unitCost: costs.monthly_usage_costs,
        totalCost: costs.monthly_usage_costs,
      })
    }

    return breakdown
  }, [architecture, costEstimate])

  return (
    <div className="rounded-lg border border-slate-700 overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-800/50 border-slate-700">
            <TableHead className="text-slate-200">Component</TableHead>
            <TableHead className="text-right text-slate-200">
              Quantity
            </TableHead>
            <TableHead className="text-right text-slate-200">
              Unit Cost
            </TableHead>
            <TableHead className="text-right text-slate-200">
              Total Cost
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {components.map((component, idx) => (
            <TableRow
              key={idx}
              className={cn(
                'border-slate-700',
                idx % 2 === 0 ? 'bg-slate-800/30' : 'bg-slate-900/30'
              )}
            >
              <TableCell className="font-medium text-slate-200">
                {component.name}
              </TableCell>
              <TableCell className="text-right text-slate-300">
                {component.quantity}
              </TableCell>
              <TableCell className="text-right text-slate-300">
                {formatCurrency(component.unitCost)}
              </TableCell>
              <TableCell className="text-right font-semibold text-blue-400">
                {formatCurrency(component.totalCost)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

// Cost summary cards
function CostSummaryCards({
  costEstimate,
  requirements,
}: {
  costEstimate: CostEstimate
  requirements: RequirementsExtracted
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="bg-gradient-to-br from-blue-900/20 to-blue-800/10 border-blue-700/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-400">
            One-time Setup
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-400">
            {formatCurrency(costEstimate.setup_cost)}
          </div>
          <p className="text-xs text-slate-500 mt-2">Agents & Infrastructure</p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border-slate-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-400">
            Per Query Cost
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-200">
            {formatCurrency(costEstimate.cost_per_query)}
          </div>
          <p className="text-xs text-slate-500 mt-2">Operational cost</p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border-slate-700">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-400">
            Cost per Session
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-200">
            {formatCurrency(costEstimate.cost_per_session)}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {requirements.estimated_queries_per_session} queries avg
          </p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-blue-900/30 to-blue-800/20 border-blue-700/40">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-300">
            Monthly Estimate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-blue-400">
            {formatCurrency(costEstimate.total_monthly_with_assumptions)}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Based on {requirements.estimated_sessions_monthly.toLocaleString()} sessions
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

// Results panel
function ResultsPanel({
  data,
  onRecalculate,
}: {
  data: CalculatorResponse
  onRecalculate: () => void
}) {
  const [copied, setCopied] = useState(false)

  const handleCopyClick = useCallback(() => {
    const summary = `
Architecture Pattern: ${data.architecture_design.architecture_pattern}
Agents: ${data.architecture_design.agent_count}
Monthly Cost: ${formatCurrency(data.cost_estimate.total_monthly_with_assumptions)}
Setup Cost: ${formatCurrency(data.cost_estimate.setup_cost)}

${data.summary}
    `.trim()

    navigator.clipboard.writeText(summary)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [data])

  const handleExportPDF = useCallback(() => {
    // Create a simple text-based PDF export
    const content = `
LYZR CREDIT COST CALCULATOR REPORT
Generated: ${new Date().toLocaleString()}

PROBLEM STATEMENT
${data.problem_statement}

EXTRACTED REQUIREMENTS
- Complexity Level: ${data.requirements_extracted.complexity_level}
- Monthly Sessions: ${data.requirements_extracted.estimated_sessions_monthly}
- Queries per Session: ${data.requirements_extracted.estimated_queries_per_session}

ARCHITECTURE RECOMMENDATION
Pattern: ${data.architecture_design.architecture_pattern}
Agent Count: ${data.architecture_design.agent_count}
Recommended Model: ${data.architecture_design.recommended_model || 'Standard'}

COST BREAKDOWN
Setup Cost: ${formatCurrency(data.cost_estimate.setup_cost)}
Per Query Cost: ${formatCurrency(data.cost_estimate.cost_per_query)}
Monthly Estimate: ${formatCurrency(data.cost_estimate.total_monthly_with_assumptions)}

SUMMARY
${data.summary}

RECOMMENDATIONS
${data.recommendations.map((rec, idx) => `${idx + 1}. ${rec}`).join('\n')}
    `.trim()

    const blob = new Blob([content], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lyzr-cost-estimate-${new Date().getTime()}.txt`
    document.body.appendChild(a)
    a.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)
  }, [data])

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Architecture Summary */}
      <Card className="bg-slate-800/40 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-400" />
            Recommended Architecture
          </CardTitle>
          <CardDescription>
            {data.architecture_design.architecture_pattern} with{' '}
            {data.architecture_design.agent_count} agent
            {data.architecture_design.agent_count !== 1 ? 's' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ArchitectureVisualizer
            pattern={data.architecture_design.architecture_pattern}
            agentCount={data.architecture_design.agent_count}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-300">
                Specializations
              </h4>
              <div className="flex flex-wrap gap-2">
                {data.architecture_design.agent_specializations.map(
                  (spec, idx) => (
                    <Badge
                      key={idx}
                      variant="outline"
                      className="bg-slate-700/50 border-slate-600 text-slate-200"
                    >
                      {spec}
                    </Badge>
                  )
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-300">
                Recommended Model
              </h4>
              <Badge className="bg-blue-900/40 border-blue-700/50 text-blue-200 border">
                {data.architecture_design.recommended_model || 'Mid-tier LLM'}
              </Badge>
            </div>
          </div>

          {data.architecture_design.reasoning && (
            <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
              <p className="text-sm text-slate-300">
                {data.architecture_design.reasoning}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Component Breakdown */}
      <Card className="bg-slate-800/40 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-400" />
            Component Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ComponentBreakdownTable
            architecture={data.architecture_design}
            costEstimate={data.cost_estimate}
          />
        </CardContent>
      </Card>

      {/* Cost Summary */}
      <Card className="bg-slate-800/40 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-blue-400" />
            Cost Estimate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CostSummaryCards
            costEstimate={data.cost_estimate}
            requirements={data.requirements_extracted}
          />
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card className="bg-slate-800/40 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-400" />
            Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {data.recommendations.map((rec, idx) => (
              <li key={idx} className="flex gap-3 text-sm text-slate-300">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-900/30 border border-blue-700/50 flex items-center justify-center text-blue-400 text-xs font-semibold">
                  {idx + 1}
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Action Bar */}
      <div className="flex flex-wrap gap-3 pt-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={onRecalculate}
              className="border-slate-600 hover:bg-slate-800"
            >
              Recalculate
            </Button>
          </TooltipTrigger>
          <TooltipContent>Modify assumptions and recalculate</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportPDF}
              className="border-slate-600 hover:bg-slate-800"
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </TooltipTrigger>
          <TooltipContent>Download estimate as text file</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCopyClick}
              className="text-slate-400 hover:text-slate-200"
            >
              {copied ? (
                  <CheckCircle className="h-4 w-4 text-green-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {copied ? 'Copied to clipboard!' : 'Copy summary'}
            </TooltipContent>
          </Tooltip>
      </div>
    </div>
  )
}

// Label component
function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <label className={cn('text-sm font-medium text-slate-200', className)}>{children}</label>
}

// Main page component without TooltipProvider wrapper
function PageContent() {
  const [problemStatement, setProblemStatement] = useState('')
  const [sessionsPerMonth, setSessionsPerMonth] = useState([1000])
  const [queriesPerSession, setQueriesPerSession] = useState([5])
  const [kbSize, setKbSize] = useState([100])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<CalculatorResponse | null>(null)
  const [showResults, setShowResults] = useState(false)

  const charCount = problemStatement.length
  const maxChars = 2000

  const handleCalculate = useCallback(async () => {
    if (!problemStatement.trim()) {
      setError('Please describe what you want to build')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Problem Statement: ${problemStatement}

Monthly Sessions: ${sessionsPerMonth[0]}
Queries per Session: ${queriesPerSession[0]}
Knowledge Base Size: ${kbSize[0]} documents

Please analyze this problem and provide a complete cost estimate with architecture recommendation.`,
          agent_id: '695a4a4d6363be71980ed4cd',
        }),
      })

      const data: APIResponse = await response.json()

      if (data.success && data.response) {
        // Handle both structured response and raw text response
        let calculatorResponse: CalculatorResponse | null = null

        if (
          typeof data.response === 'object' &&
          !('error' in data.response) &&
          'architecture_design' in data.response
        ) {
          calculatorResponse = data.response as CalculatorResponse
        } else if (data.raw_response) {
          // Try to parse raw response as JSON
          try {
            calculatorResponse = JSON.parse(data.raw_response) as CalculatorResponse
          } catch {
            setError('Unable to parse response from the calculator agent')
            return
          }
        }

        if (calculatorResponse) {
          setResult(calculatorResponse)
          setShowResults(true)
        } else {
          setError('Invalid response structure from calculator')
        }
      } else {
        setError(
          data.error ||
            'Failed to calculate estimate. Please try again.'
        )
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [problemStatement, sessionsPerMonth, queriesPerSession, kbSize])

  const handleRecalculate = useCallback(() => {
    setShowResults(false)
    setResult(null)
    // Focus back to input
    setTimeout(() => {
      const textarea = document.querySelector('textarea')
      textarea?.focus()
    }, 100)
  }, [])

  const applyPreset = useCallback(
    (
      sessions: number,
      queries: number,
    ) => {
      setSessionsPerMonth([sessions])
      setQueriesPerSession([queries])
    },
    []
  )

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        {/* Header */}
        <div className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">
                  Lyzr Credit Cost Calculator
                </h1>
                <p className="text-xs sm:text-sm text-slate-400">
                  Estimate your AI agent infrastructure costs
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="space-y-6">
            {/* Problem Input Card */}
            <Card className="bg-slate-800/40 border-slate-700">
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Problem Statement</CardTitle>
                <CardDescription>
                  Describe what you want to build. The AI will analyze your requirements
                  and provide a cost estimate.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative">
                  <Textarea
                    placeholder="Describe what you want to build..."
                    value={problemStatement}
                    onChange={(e) => {
                      const text = e.target.value
                      if (text.length <= maxChars) {
                        setProblemStatement(text)
                        setError(null)
                      }
                    }}
                    className="min-h-32 bg-slate-900/50 border-slate-600 text-slate-100 placeholder:text-slate-500 resize-none focus:border-blue-500 focus:ring-blue-500/20"
                  />
                  <div className="absolute bottom-3 right-3 text-xs text-slate-500">
                    {charCount} / {maxChars}
                  </div>
                </div>
                {charCount === maxChars && (
                  <p className="text-xs text-yellow-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Maximum character limit reached
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Usage Assumptions */}
            <Card className="bg-slate-800/40 border-slate-700">
              <Collapsible defaultOpen={false}>
                <CollapsibleTrigger asChild>
                  <button className="w-full">
                    <CardHeader className="hover:bg-slate-800/20 transition-colors">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg sm:text-xl">
                          Usage Assumptions
                        </CardTitle>
                        <ChevronDown className="h-5 w-5 text-slate-400" />
                      </div>
                      <CardDescription>
                        Customize usage patterns to refine your cost estimate
                      </CardDescription>
                    </CardHeader>
                  </button>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <CardContent className="space-y-6 pt-6">
                    {/* Sessions Slider */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-slate-200">
                          Monthly Sessions
                        </Label>
                        <span className="text-lg font-semibold text-blue-400">
                          {sessionsPerMonth[0].toLocaleString()}
                        </span>
                      </div>
                      <Slider
                        value={sessionsPerMonth}
                        onValueChange={setSessionsPerMonth}
                        min={100}
                        max={10000}
                        step={100}
                        className="w-full"
                      />
                      <p className="text-xs text-slate-500">
                        Range: 100 - 10,000 sessions
                      </p>
                    </div>

                    {/* Queries Slider */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-slate-200">
                          Queries per Session
                        </Label>
                        <span className="text-lg font-semibold text-blue-400">
                          {queriesPerSession[0]}
                        </span>
                      </div>
                      <Slider
                        value={queriesPerSession}
                        onValueChange={setQueriesPerSession}
                        min={1}
                        max={20}
                        step={1}
                        className="w-full"
                      />
                      <p className="text-xs text-slate-500">
                        Range: 1 - 20 queries per session
                      </p>
                    </div>

                    {/* KB Size Slider */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-slate-200">
                          Knowledge Base Size
                        </Label>
                        <span className="text-lg font-semibold text-blue-400">
                          {kbSize[0]} documents
                        </span>
                      </div>
                      <Slider
                        value={kbSize}
                        onValueChange={setKbSize}
                        min={0}
                        max={1000}
                        step={10}
                        className="w-full"
                      />
                      <p className="text-xs text-slate-500">
                        Range: 0 - 1,000 documents
                      </p>
                    </div>

                    <Separator className="bg-slate-700" />

                    {/* Presets */}
                    <div className="space-y-3">
                      <Label className="text-slate-200 text-sm font-medium">
                        Quick Presets
                      </Label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            applyPreset(100, 3)
                          }
                          className="text-xs border-slate-600 hover:bg-slate-800 text-slate-300"
                        >
                          Small
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            applyPreset(1000, 5)
                          }
                          className="text-xs border-slate-600 hover:bg-slate-800 text-slate-300"
                        >
                          Medium
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            applyPreset(5000, 10)
                          }
                          className="text-xs border-slate-600 hover:bg-slate-800 text-slate-300"
                        >
                          Large
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            applyPreset(10000, 15)
                          }
                          className="text-xs border-slate-600 hover:bg-slate-800 text-slate-300"
                        >
                          Enterprise
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>

            {/* Error Message */}
            {error && (
              <div className="rounded-lg bg-red-950/30 border border-red-800/50 p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-200">{error}</p>
                  <p className="text-xs text-red-300/70 mt-1">
                    Please check your input and try again.
                  </p>
                </div>
              </div>
            )}

            {/* Calculate Button */}
            <Button
              onClick={handleCalculate}
              disabled={loading || !problemStatement.trim()}
              size="lg"
              className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing architecture...
                </>
              ) : (
                'Calculate Estimate'
              )}
            </Button>

            {/* Loading State */}
            {loading && <ResultsSkeleton />}

            {/* Results Panel */}
            {showResults && result && !loading && (
              <ResultsPanel
                data={result}
                onRecalculate={handleRecalculate}
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 bg-slate-900/40 mt-12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <p className="text-center text-xs sm:text-sm text-slate-400">
              Powered by Lyzr AI Architecture Analyzer
            </p>
          </div>
        </div>
      </main>
  )
}

// Client component with TooltipProvider wrapper
function HomePage() {
  return (
    <TooltipProvider>
      <PageContent />
    </TooltipProvider>
  )
}

// Server component export that wraps the client component
export default HomePage
