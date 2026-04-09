'use client'

import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Budget, Category } from '@/types'

const PRESET_COLORS = [
  '#7C3AED', '#10B981', '#F43F5E', '#F59E0B',
  '#3B82F6', '#EC4899', '#06B6D4', '#8B5CF6',
]

const schema = z.object({
  name: z.string().min(1),
  amount: z.number().positive(),
  category_id: z.string().optional(),
  period: z.enum(['weekly', 'monthly', 'yearly']),
  alert_threshold: z.number().min(50).max(100),
  color: z.string(),
})
type FormData = z.infer<typeof schema>

interface BudgetModalProps {
  open: boolean
  onClose: () => void
  onSaved: (budget: Budget) => void
  categories: Category[]
  userId: string
  currency: string
}

export function BudgetModal({ open, onClose, onSaved, categories, userId, currency }: BudgetModalProps) {
  const t = useTranslations('budgets')

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      period: 'monthly',
      alert_threshold: 80,
      color: '#7C3AED',
    },
  })

  const selectedColor = watch('color')

  async function onSubmit(data: FormData) {
    try {
      const res = await fetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, user_id: userId, currency }),
      })
      if (!res.ok) throw new Error()
      const budget = await res.json()
      toast.success('Budget created')
      onSaved(budget)
      reset()
    } catch {
      toast.error('Failed to create budget')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-surface border-border/60 sm:max-w-[440px] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle>{t('add')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 pb-6 pt-4 space-y-4">
          <div className="space-y-1.5">
            <Label>{t('form.name')}</Label>
            <Input placeholder="e.g. Groceries" {...register('name')} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t('form.amount')}</Label>
              <Input type="number" step="1" placeholder="500" {...register('amount', { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('form.period')}</Label>
              <Controller
                name="period"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">{t('period.weekly')}</SelectItem>
                      <SelectItem value="monthly">{t('period.monthly')}</SelectItem>
                      <SelectItem value="yearly">{t('period.yearly')}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t('form.category')} (optional)</Label>
            <Controller
              name="category_id"
              control={control}
              render={({ field }) => (
                <Select value={field.value ?? ''} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue placeholder="All expenses" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t('form.alertThreshold')}</Label>
            <Input type="number" min={50} max={100} {...register('alert_threshold', { valueAsNumber: true })} />
          </div>

          {/* Color picker */}
          <div className="space-y-2">
            <Label>{t('form.color')}</Label>
            <div className="flex gap-2 flex-wrap">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="h-7 w-7 rounded-full border-2 transition-all"
                  style={{
                    background: c,
                    borderColor: selectedColor === c ? 'white' : 'transparent',
                    transform: selectedColor === c ? 'scale(1.15)' : 'scale(1)',
                  }}
                  onClick={() => setValue('color', c)}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              {t('form.cancel')}
            </Button>
            <Button type="submit" className="flex-1 gradient-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : t('form.save')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
