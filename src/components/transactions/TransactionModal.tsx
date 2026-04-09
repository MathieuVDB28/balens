'use client'

import { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import type { Category } from '@/types'

const schema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.number().positive(),
  description: z.string().min(1),
  category_id: z.string().uuid(),
  date: z.date(),
  notes: z.string().optional(),
  is_recurring: z.boolean().optional(),
  frequency: z.enum(['daily', 'weekly', 'biweekly', 'monthly', 'yearly']).optional(),
})
type FormData = z.infer<typeof schema>

interface TransactionModalProps {
  open: boolean
  onClose: () => void
  onSaved: () => void
  categories: Category[]
  userId: string
  editTx?: FormData & { id: string }
}

export function TransactionModal({
  open,
  onClose,
  onSaved,
  categories,
  userId,
  editTx,
}: TransactionModalProps) {
  const t = useTranslations('transactions')
  const [txType, setTxType] = useState<'income' | 'expense'>('expense')

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'expense',
      date: new Date(),
      is_recurring: false,
    },
  })

  const isRecurring = watch('is_recurring')

  useEffect(() => {
    if (editTx) {
      reset({ ...editTx })
      setTxType(editTx.type)
    } else {
      reset({ type: txType, date: new Date(), is_recurring: false })
    }
  }, [editTx, open, reset, txType])

  const filteredCategories = categories.filter((c) => c.type === txType)

  async function onSubmit(data: FormData) {
    try {
      const url = editTx ? `/api/transactions/${editTx.id}` : '/api/transactions'
      const method = editTx ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          user_id: userId,
          date: format(data.date, 'yyyy-MM-dd'),
        }),
      })
      if (!res.ok) throw new Error()
      toast.success(editTx ? 'Transaction updated' : 'Transaction added')
      onSaved()
      onClose()
    } catch {
      toast.error('Failed to save transaction')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-surface border-border/60 sm:max-w-[480px] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle>{editTx ? t('edit') : t('add')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="px-6 pb-6 pt-4 space-y-4">
          {/* Type toggle */}
          <Tabs
            value={txType}
            onValueChange={(v) => {
              setTxType(v as 'income' | 'expense')
              setValue('type', v as 'income' | 'expense')
              setValue('category_id', '')
            }}
          >
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="expense">{t('expense')}</TabsTrigger>
              <TabsTrigger value="income">{t('income')}</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Amount + Description */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t('amount')}</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className={cn(errors.amount && 'border-destructive')}
                {...register('amount', { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t('date')}</Label>
              <Controller
                name="date"
                control={control}
                render={({ field }) => (
                  <Popover>
                    <PopoverTrigger
                      className="flex h-9 w-full items-center justify-start gap-2 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs hover:bg-accent"
                    >
                      <CalendarIcon size={14} />
                      {field.value ? format(field.value, 'dd MMM') : 'Pick date'}
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t('description')}</Label>
            <Input
              placeholder="e.g. Spotify Premium"
              className={cn(errors.description && 'border-destructive')}
              {...register('description')}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t('category')}</Label>
            <Controller
              name="category_id"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className={cn(errors.category_id && 'border-destructive')}>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.icon} {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t('notes')}</Label>
            <Textarea
              rows={2}
              placeholder="Optional notes..."
              {...register('notes')}
            />
          </div>

          {/* Recurring toggle */}
          <div className="flex items-center justify-between">
            <div>
              <Label>{t('recurring')}</Label>
              <p className="text-xs text-muted-foreground">Repeat automatically</p>
            </div>
            <Controller
              name="is_recurring"
              control={control}
              render={({ field }) => (
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          {isRecurring && (
            <div className="space-y-1.5">
              <Label>Frequency</Label>
              <Controller
                name="frequency"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      {(['daily', 'weekly', 'biweekly', 'monthly', 'yearly'] as const).map((f) => (
                        <SelectItem key={f} value={f}>
                          {t(`frequency.${f}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onClose}
            >
              {t('form.cancel')}
            </Button>
            <Button
              type="submit"
              className="flex-1 gradient-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? t('form.saving') : t('form.save')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
