import { useEffect, useMemo } from 'react'
import { createClient } from '@supabase/supabase-js'

type AnalyticsTrackerProps = { url: string; anonKey: string }

function getVisitorId() {
  const name = 'kabatek_visitor_id'
  const existing = document.cookie.split('; ').find((part) => part.startsWith(`${name}=`))?.split('=')[1]
  if (existing) return existing
  const value = crypto.randomUUID()
  document.cookie = `${name}=${value}; Max-Age=31536000; Path=/; SameSite=Lax`
  return value
}

export default function AnalyticsTracker({ url, anonKey }: AnalyticsTrackerProps) {
  const client = useMemo(() => url && anonKey ? createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  }) : null, [url, anonKey])

  useEffect(() => {
    if (!client) return
    void client.from('site_analytics_events').insert({
      path: window.location.pathname.slice(0, 500),
      referrer: document.referrer || null,
      visitor_id: getVisitorId(),
      user_agent: navigator.userAgent.slice(0, 500),
    })
  }, [client])

  return null
}
