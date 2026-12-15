'use client'

import { useState } from 'react'

import { Loader2, Send } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type QuoteResult = {
  environment: string
  products?: { name: string; totalPrice: number; currency: string; deliveryDate?: string }[]
  message?: string
}

export function LogisticsForm({ environment }: { environment: string }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<QuoteResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setResult(null)

    const form = new FormData(event.currentTarget)
    const payload = Object.fromEntries(form.entries())

    try {
      const res = await fetch('/api/logistics/dhl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const body = await res.json()

      if (!res.ok) throw new Error(body.error ?? 'DHL request failed')

      setResult(body)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'DHL request failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className='flex items-center gap-2'>
          <CardTitle>DHL rate quote</CardTitle>
          <Badge variant={environment === 'live' ? 'default' : 'secondary'}>
            {environment === 'live' ? 'DHL LIVE' : 'DHL TEST ENVIRONMENT'}
          </Badge>
        </div>
        <CardDescription>
          Origin factory to the Suffolk hub (IP14 5AT) or straight to an Amazon UK fulfilment centre. Quotes in the
          test environment are not billable.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className='grid gap-3 sm:grid-cols-2'>
          <div className='grid gap-2'>
            <Label htmlFor='originCountry'>Origin country code</Label>
            <Input id='originCountry' name='originCountry' defaultValue='ZA' maxLength={2} required />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='weightKg'>Weight (kg)</Label>
            <Input id='weightKg' name='weightKg' type='number' min='1' step='0.1' defaultValue='250' required />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='destination'>Destination</Label>
            <Input id='destination' name='destination' defaultValue='IP14 5AT' required />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='dimensions'>Dimensions (cm, L×W×H)</Label>
            <Input id='dimensions' name='dimensions' placeholder='120x100x110' defaultValue='120x100x110' required />
          </div>
          <div className='sm:col-span-2'>
            <Button type='submit' disabled={busy} data-testid='dhl-quote-submit'>
              {busy ? <Loader2 className='size-4 animate-spin' /> : <Send className='size-4' />}
              Get quote
            </Button>
          </div>
        </form>

        {error && (
          <p className='text-destructive mt-4 text-sm' role='alert' data-testid='dhl-error'>
            {error}
          </p>
        )}

        {result && (
          <div className='mt-4 grid gap-2' data-testid='dhl-result'>
            {result.message && <p className='text-sm'>{result.message}</p>}
            {result.products?.map(product => (
              <div key={product.name} className='rounded-md border p-3 text-sm'>
                <p className='font-medium'>{product.name}</p>
                <p className='text-muted-foreground'>
                  {product.currency} {product.totalPrice.toFixed(2)}
                  {product.deliveryDate ? ` · delivery ${product.deliveryDate}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}