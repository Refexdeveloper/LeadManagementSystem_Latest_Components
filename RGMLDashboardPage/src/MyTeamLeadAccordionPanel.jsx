import React, { useRef, useState } from 'react'
import LeadStatusTracker from './LeadStatusTracker.jsx'
import MyTeamFollowUpDetails from './MyTeamFollowUpDetails.jsx'
import { formatReferralLabel, isReferralYes } from './leadWorkflowUi.js'

function isRmcWebsite(value) {
  return String(value || '').trim().toLowerCase() === 'rmc'
}

function AccordionAudioPlayer({ url }) {
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef(null)
  const src = String(url || '').trim()
  if (!src) return <span className="text-sm text-slate-400">No recording</span>

  const togglePlay = async () => {
    const el = audioRef.current
    if (!el) return
    try {
      if (playing) {
        el.pause()
        setPlaying(false)
      } else {
        await el.play()
        setPlaying(true)
      }
    } catch {
      setPlaying(false)
    }
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full max-w-full min-w-0">
      <button
        type="button"
        onClick={togglePlay}
        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 transition-colors w-full sm:w-auto"
      >
        <i className={`text-base ${playing ? 'ri-pause-circle-line' : 'ri-play-circle-line'}`} />
        {playing ? 'Pause' : 'Play'}
      </button>
      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        className="h-10 w-full max-w-full min-w-0"
        controls
      />
    </div>
  )
}

function ReadOnlyField({ label, value, type = 'text', className = '', highlight = false }) {
  const raw = value != null && String(value).trim() !== '' ? String(value).trim() : ''
  const empty = !raw

  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">{label}</p>
      <div
        className={`rounded-lg border px-3 py-2.5 text-sm min-h-[40px] flex ${
          type === 'textarea'
            ? 'items-start min-h-[68px] whitespace-pre-wrap break-words leading-relaxed'
            : 'items-center break-words'
        } ${
          highlight
            ? 'border-blue-100 bg-blue-50/50 text-slate-900'
            : 'border-slate-200/90 bg-slate-50/80 text-slate-900'
        }`}
      >
        {empty ? (
          <span className="text-slate-400">—</span>
        ) : type === 'email' ? (
          <a href={`mailto:${raw}`} className="text-blue-600 hover:underline break-all font-medium">
            {raw}
          </a>
        ) : (
          <span className={highlight ? 'font-semibold' : ''}>{raw}</span>
        )}
      </div>
    </div>
  )
}

function SectionCard({ title, children, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)] overflow-hidden ${className}`}>
      {title ? (
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-white">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        </div>
      ) : null}
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  )
}

/**
 * Lead accordion fields aligned to prod Lead Tracker form:
 * Untitled_Field, Website_and_form, Lead_Source, Products, Email_Id, Phone_Number,
 * Address_1, Your_Message, Bots_Summary, City, State, Is_Referal (+ Refered_by when Yes),
 * Lead_Status, Follow_Up_Details + status tracker.
 */
export default function MyTeamLeadAccordionPanel({ lead, progressData, progressLoading = false }) {
  const followUps = Array.isArray(lead?.followUpDetails) ? lead.followUpDetails : []
  const showReferredBy = isReferralYes(lead?.isReferral)
  const showRecording = !isRmcWebsite(lead?.website)

  return (
    <div className="space-y-4 p-3 sm:p-4">
      <SectionCard>
        <LeadStatusTracker
          lead={lead}
          progressData={progressData}
          progressLoading={progressLoading}
          layout="stepper"
          className="border-0 shadow-none rounded-none mb-5 pb-5 border-b border-slate-100"
        />

        <div className="min-w-0 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <ReadOnlyField label="Name" value={lead?.fullName} highlight />
            <ReadOnlyField label="Website" value={lead?.website} />
            <ReadOnlyField label="Lead Source" value={lead?.leadSource} />
            <ReadOnlyField label="Products" value={lead?.product || lead?.productsList} />
            <ReadOnlyField label="Email" value={lead?.emailId} type="email" />
            <ReadOnlyField label="Phone" value={lead?.phoneNumber} />
            <ReadOnlyField label="City" value={lead?.city} />
            <ReadOnlyField label="State" value={lead?.state} />
            <ReadOnlyField label="Lead Status" value={lead?.leadStatus || lead?.status} highlight />
            <ReadOnlyField label="Is Referral" value={formatReferralLabel(lead?.isReferral)} />
            {showReferredBy ? (
              <ReadOnlyField label="Referred By" value={lead?.referredBy} className="sm:col-span-2 lg:col-span-2" />
            ) : null}
            <ReadOnlyField label="Address" value={lead?.address} type="textarea" className="sm:col-span-2 lg:col-span-3" />
            <ReadOnlyField label="Message" value={lead?.message} type="textarea" className="sm:col-span-2 lg:col-span-3" />
          </div>

          <ReadOnlyField label="Bot Summary" value={lead?.botsSummary} type="textarea" />
          {showRecording ? (
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Recording</p>
              <div className="rounded-lg border border-slate-200/90 bg-slate-50/80 px-3 py-2.5">
                <AccordionAudioPlayer url={lead?.recordingUrl} />
              </div>
            </div>
          ) : null}
        </div>
      </SectionCard>

      <MyTeamFollowUpDetails rows={followUps} layout="auto" />
    </div>
  )
}
