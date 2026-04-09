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
import { Textarea } from '@/components/ui/textarea'
import type { Investment } from '@/types'

const schema = z.object({
  name: z.string().min(1),
  ticker: z.string().optional(),
  type: z.enum(['crypto', 'stock', 'real_estate', 'savings', 'other']),
  quantity: z.number().positive(),
  purchase_price: z.number().positive(),
  current_price: z.number().positive(),
  purchase_date: z.string(),
  notes: z.string().optional(),
})
type FormData = z.infer<typeof schema>

interface InvestmentModalProps {
  open: boolean
  onClose: () => void
  onSaved: (inv: Investment) => void
  userId: string
  currency: string
}

export function InvestmentModal({ open, onClose, onSaved, userId, currency }: InvestmentModalProps) {
  const t = useTranslations('investments')
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'stock', purchase_date: new Date().toISOString().slice(0, 10) },
  })

  async function onSubmit(data: FormData) {
    try {
      const res = await fetch('/api/investments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, user_id: userId, currency }),
      })
      if (!res.ok) throw new Error()
      const inv = await res.json()
      toast.success('Investment added')
      onSaved({
        ...inv,
        current_value: inv.quantity * inv.current_price,
        gain_loss: (inv.current_price - inv.purchase_price) * inv.quantity,
        gain_loss_percent: ((inv.current_price - inv.purchase_price) / inv.purchase_price) * 100,
      })
      reset()
    } catch {
      toast.error('Failed to add investment')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-surface border-border/60 sm:max-w-[480px] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle>{t('add')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 pb-6 pt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t('form.name')}</Label>
              <Input placeholder="Bitcoin" {...register('name')} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('form.ticker')}</Label>
              <Input placeholder="BTC" className="uppercase" {...register('ticker')} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t('form.type')}</Label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(['crypto', 'stock', 'real_estate', 'savings', 'other'] as const).map((type) => (
                      <SelectItem key={type} value={type}>
                        {t(`types.${type}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>{t('form.quantity')}</Label>
              <Input type="number" step="any" placeholder="1" {...register('quantity', { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('form.purchasePrice')}</Label>
              <Input type="number" step="0.01" placeholder="0.00" {...register('purchase_price', { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('form.currentPrice')}</Label>
              <Input type="number" step="0.01" placeholder="0.00" {...register('current_price', { valueAsNumber: true })} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t('form.purchaseDate')}</Label>
            <Input type="date" {...register('purchase_date')} />
          </div>

          <div className="space-y-1.5">
            <Label>{t('form.notes')}</Label>
            <Textarea rows={2} placeholder="Optional..." {...register('notes')} />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="flex-1 gradient-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : t('form.save')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
