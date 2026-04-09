'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowRight, Users, User, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BalensLogo } from '@/components/brand/BalensLogo'
import { CURRENCIES } from '@/types'
import { cn } from '@/lib/utils'

const step1Schema = z.object({ name: z.string().min(2) })
const step2Schema = z.object({
  currency: z.string(),
  monthlyIncome: z.number().min(0),
})
const step3Schema = z.object({
  householdType: z.enum(['solo', 'create', 'join']),
  householdName: z.string().optional(),
  inviteCode: z.string().optional(),
})

type Step1 = z.infer<typeof step1Schema>
type Step2 = z.infer<typeof step2Schema>
type Step3 = z.infer<typeof step3Schema>

const TOTAL_STEPS = 3

interface OnboardingFlowProps {
  locale: string
  userId: string
}

export function OnboardingFlow({ locale, userId }: OnboardingFlowProps) {
  const t = useTranslations('onboarding')
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [householdType, setHouseholdType] = useState<'solo' | 'create' | 'join'>('solo')
  const [formData, setFormData] = useState<{
    name: string
    currency: string
    monthlyIncome: number
    householdType: 'solo' | 'create' | 'join'
    householdName: string
    inviteCode: string
  }>({
    name: '',
    currency: 'EUR',
    monthlyIncome: 0,
    householdType: 'solo',
    householdName: '',
    inviteCode: '',
  })

  async function handleFinish() {
    try {
      await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, userId }),
      })
      router.push(`/${locale}/dashboard`)
    } catch {
      toast.error('Failed to complete setup')
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      {/* Background blobs */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 30% 40%, oklch(0.56 0.24 290 / 0.08) 0%, transparent 60%), radial-gradient(ellipse at 70% 60%, oklch(0.70 0.17 162 / 0.06) 0%, transparent 50%)',
        }}
      />

      <div className="relative w-full max-w-lg">
        {/* Logo */}
        <div className="flex justify-center mb-10">
          <BalensLogo size="lg" />
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'h-1 flex-1 rounded-full transition-all duration-500',
                i < step ? 'gradient-primary' : 'bg-border'
              )}
            />
          ))}
        </div>

        {/* Steps */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="glass-card rounded-3xl p-8 space-y-6"
          >
            {step === 1 && (
              <Step1Content
                t={t}
                defaultName={formData.name}
                onNext={(data: Step1) => {
                  setFormData((f) => ({ ...f, name: data.name }))
                  setStep(2)
                }}
              />
            )}
            {step === 2 && (
              <Step2Content
                t={t}
                defaults={{ currency: formData.currency, monthlyIncome: formData.monthlyIncome }}
                onNext={(data: Step2) => {
                  setFormData((f) => ({ ...f, ...data }))
                  setStep(3)
                }}
              />
            )}
            {step === 3 && (
              <Step3Content
                t={t}
                householdType={householdType}
                setHouseholdType={setHouseholdType}
                defaults={{ householdName: formData.householdName, inviteCode: formData.inviteCode }}
                onFinish={(data: Step3) => {
                  setFormData((f) => ({ ...f, ...data, householdType: data.householdType }))
                  handleFinish()
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

function Step1Content({
  t,
  defaultName,
  onNext,
}: {
  t: ReturnType<typeof useTranslations<'onboarding'>>
  defaultName: string
  onNext: (data: Step1) => void
}) {
  const { register, handleSubmit } = useForm<Step1>({
    resolver: zodResolver(step1Schema),
    defaultValues: { name: defaultName },
  })
  return (
    <form onSubmit={handleSubmit(onNext)} className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t('step1.title')}</h2>
        <p className="text-muted-foreground mt-1">{t('step1.subtitle')}</p>
      </div>
      <div className="space-y-1.5">
        <Label>Name</Label>
        <Input placeholder="Alex Martin" className="h-12" {...register('name')} />
      </div>
      <Button type="submit" className="w-full h-12 gradient-primary gap-2">
        {t('next')} <ArrowRight size={16} />
      </Button>
    </form>
  )
}

function Step2Content({
  t,
  defaults,
  onNext,
}: {
  t: ReturnType<typeof useTranslations<'onboarding'>>
  defaults: { currency: string; monthlyIncome: number }
  onNext: (data: Step2) => void
}) {
  const { register, handleSubmit, setValue, watch } = useForm<Step2>({
    resolver: zodResolver(step2Schema),
    defaultValues: defaults,
  })
  const currency = watch('currency') ?? 'EUR'
  return (
    <form onSubmit={handleSubmit(onNext)} className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{t('step2.title')}</h2>
        <p className="text-muted-foreground mt-1">{t('step2.subtitle')}</p>
      </div>
      <div className="space-y-1.5">
        <Label>{t('currency')}</Label>
        <Select value={currency} onValueChange={(v) => setValue('currency', v ?? 'EUR')}>
          <SelectTrigger className="h-12">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CURRENCIES.map((c) => (
              <SelectItem key={c.code} value={c.code}>
                {c.symbol} {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>{t('monthlyIncome')}</Label>
        <Input
          type="number"
          min={0}
          className="h-12"
          placeholder="3000"
          {...register('monthlyIncome', { valueAsNumber: true })}
        />
      </div>
      <Button type="submit" className="w-full h-12 gradient-primary gap-2">
        {t('next')} <ArrowRight size={16} />
      </Button>
    </form>
  )
}

function Step3Content({
  t,
  householdType,
  setHouseholdType,
  defaults,
  onFinish,
}: {
  t: ReturnType<typeof useTranslations<'onboarding'>>
  householdType: 'solo' | 'create' | 'join'
  setHouseholdType: (v: 'solo' | 'create' | 'join') => void
  defaults: { householdName?: string; inviteCode?: string }
  onFinish: (data: Step3) => void
}) {
  const { register, handleSubmit } = useForm<Step3>({
    defaultValues: { householdType, ...defaults },
  })
  const options = [
    { value: 'solo', icon: User, label: t('solo') },
    { value: 'create', icon: UserPlus, label: t('createHousehold') },
    { value: 'join', icon: Users, label: t('joinHousehold') },
  ] as const
  return (
    <form
      onSubmit={handleSubmit((data) => onFinish({ ...data, householdType }))}
      className="space-y-6"
    >
      <div>
        <h2 className="text-2xl font-bold">{t('step3.title')}</h2>
        <p className="text-muted-foreground mt-1">{t('step3.subtitle')}</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {options.map(({ value, icon: Icon, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => setHouseholdType(value)}
            className={cn(
              'flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all text-sm font-medium',
              householdType === value
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border text-muted-foreground hover:border-border/80'
            )}
          >
            <Icon size={22} />
            {label}
          </button>
        ))}
      </div>
      {householdType === 'create' && (
        <div className="space-y-1.5">
          <Label>{t('householdName')}</Label>
          <Input className="h-12" placeholder="Family Martinez" {...register('householdName')} />
        </div>
      )}
      {householdType === 'join' && (
        <div className="space-y-1.5">
          <Label>{t('inviteCode')}</Label>
          <Input className="h-12 uppercase tracking-widest" placeholder="ABC123" {...register('inviteCode')} />
        </div>
      )}
      <Button type="submit" className="w-full h-12 gradient-primary gap-2">
        {t('finish')} <ArrowRight size={16} />
      </Button>
    </form>
  )
}
