'use client'

import { useEffect } from 'react'
import { supabase } from '../lib/supabase'

const visitorCookie = 'kabatek_visitor_id'

function getVisitorId() {
  const existing = document.cookie.split('; ').find((part) => part.startsWith(`${visitorCookie}=`))?.split('=')[1]
  if (existing) return existing
  const value = crypto.randomUUID()
  document.cookie = `${visitorCookie}=${value}; Max-Age=31536000; Path=/; SameSite=Lax`
  return value
}

export function AnalyticsTracker() {
  useEffect(() => {
    if (!supabase) return
    const visitorId = getVisitorId()
    void supabase.from('site_analytics_events').insert({
      path: window.location.pathname,
      referrer: document.referrer || null,
      visitor_id: visitorId,
      user_agent: navigator.userAgent.slice(0, 500),
    })
  }, [])
  return null
}
