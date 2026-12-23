import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, Calendar, MessageSquareLock, Award, GraduationCap, Briefcase, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { PageHeader, StatusBadge, LoadingSkeleton, ErrorState, FormField } from '../../components/ui/primitives';

export function RecruiterApplicantPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [noteBody, setNoteBody] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [ivForm, setIvForm] = useState({
    interviewRoundId: 1,
    interviewModeId: 1,
    scheduledAt: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16),
    sourceTimezone: 'Asia/Kolkata',
    durationMinutes: 45,
    meetingLinkOrLoc: '',
    instructions: '',
  });
  const [fbForm, setFbForm] = useState<Record<string, { rating: number; recommendationId: number; strengths: string; concerns: string }>>({});

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['recruiter-app-detail', id],
    queryFn: () => apiRequest<{ data: any }>(`/recruiter/applications/${id}`),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['recruiter-app-detail', id] });

  const addNote = useMutation({
    mutationFn: () => apiRequest(`/recruiter/applications/${id}/notes`, { method: 'POST', body: JSON.stringify({ noteBody }) }),
    onSuccess: () => { setNoteBody(''); invalidate(); setMsg('Internal note saved.'); },
  });

  const scheduleIv = useMutation({
    mutationFn: () =>
      apiRequest('/recruiter/interviews', {
        method: 'POST',
        body: JSON.stringify({ ...ivForm, jobApplicationId: Number(id), scheduledAt: new Date(ivForm.scheduledAt).toISOString() }),
      }),
    onSuccess: () => { invalidate(); setMsg('Interview scheduled and candidate notified.'); },
  });

  const updateIvStatus = useMutation({
    mutationFn: ({ interviewId, statusId }: { interviewId: string; statusId: number }) =>
      apiRequest(`/recruiter/interviews/${interviewId}`, { method: 'PATCH', body: JSON.stringify({ interviewStatusId: statusId }) }),
    onSuccess: () => { invalidate(); setMsg('Interview updated.'); },
  });

  const submitFb = useMutation({
    mutationFn: (ivId: string) => {
      const f = fbForm[ivId] || { rating: 4, recommendationId: 2, strengths: '', concerns: '' };
      return apiRequest(`/recruiter/interviews/${ivId}/feedback`, { method: 'POST', body: JSON.stringify(f) });
    },
    onSuccess: () => { invalidate(); setMsg('Confidential feedback recorded.'); },
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  const d = data!.data;

  return (
    <div className="space-y-6">
      <Link to="/recruiter/pipeline" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#667085] hover:text-[#315C75]">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Applications
      </Link>

      <PageHeader
        title={d.candidate?.full_name || 'Applicant Profile'}
        description={`${d.application.job_title} · ${d.application.org_name}`}
        actions={
          d.resume?.version_id ? (
            <a href={`/api/v1/resumes/${d.resume.version_id}/download`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#315C75] text-white text-xs font-medium hover:bg-[#274B60]">
              <Download className="w-3.5 h-3.5" /> Download Resume (v{d.resume.version_number})
            </a>
          ) : undefined
        }
      />

      {msg && (
        <div className="flex items-center gap-2 px-4 py-2 rounded-md bg-[#23845B]/10 text-[#23845B] text-xs font-medium">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Structured Candidate Profile */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-2">
            <h2 className="text-sm font-semibold text-[#20252D]">Summary</h2>
            <p className="text-xs font-medium text-[#315C75]">{d.candidate?.headline || '—'}</p>
            <p className="text-xs text-[#667085] leading-relaxed">{d.candidate?.professional_summary || 'No summary provided.'}</p>
            {d.application.cover_letter && (
              <div className="pt-3 border-t border-[#E5E7EB]">
                <div className="text-xs font-semibold text-[#20252D] mb-1">Cover Letter</div>
                <p className="text-xs text-[#667085] whitespace-pre-line">{d.application.cover_letter}</p>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#20252D] flex items-center gap-1.5"><Award className="w-4 h-4 text-[#315C75]" /> Skills</h2>
            <div className="flex flex-wrap gap-2">
              {d.skills.length === 0 ? <span className="text-xs text-[#667085]">No skills listed.</span> : d.skills.map((s: any, i: number) => (
                <span key={i} className="px-2.5 py-1 rounded-full bg-[#315C75]/10 text-[#315C75] text-xs font-medium">{s.skill_name} {s.proficiency_name ? `· ${s.proficiency_name}` : ''}</span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-2">
              <h2 className="text-sm font-semibold text-[#20252D] flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-[#315C75]" /> Experience</h2>
              {d.experience.length === 0 ? <p className="text-xs text-[#667085]">None listed.</p> : d.experience.map((e: any, i: number) => (
                <div key={i} className="border-b border-[#E5E7EB] pb-2 last:border-0 text-xs">
                  <div className="font-semibold text-[#20252D]">{e.job_title}</div>
                  <div className="text-[#667085]">{e.employer_name}</div>
                </div>
              ))}
            </div>
            <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-2">
              <h2 className="text-sm font-semibold text-[#20252D] flex items-center gap-1.5"><GraduationCap className="w-4 h-4 text-[#315C75]" /> Education</h2>
              {d.education.length === 0 ? <p className="text-xs text-[#667085]">None listed.</p> : d.education.map((ed: any, i: number) => (
                <div key={i} className="border-b border-[#E5E7EB] pb-2 last:border-0 text-xs">
                  <div className="font-semibold text-[#20252D]">{ed.institution_name}</div>
                  <div className="text-[#667085]">{ed.field_of_study} {ed.grade_value ? `· ${ed.grade_value}` : ''}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Interviews & Confidential Feedback */}
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#20252D] flex items-center gap-1.5"><Calendar className="w-4 h-4 text-[#315C75]" /> Interviews</h2>
            {d.interviews.map((iv: any) => {
              const fb = fbForm[iv.id] || { rating: 4, recommendationId: 2, strengths: '', concerns: '' };
              return (
                <div key={iv.id} className="p-3.5 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#20252D]">{iv.round_name} · {iv.mode_name}</span>
                      <span className="text-[#667085] ml-2">{new Date(iv.scheduled_at).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge variant={iv.status_code === 'COMPLETED' ? 'success' : iv.status_code === 'CANCELLED' ? 'error' : 'info'}>{iv.status_name}</StatusBadge>
                      {iv.status_code === 'SCHEDULED' && (
                        <>
                          <button onClick={() => updateIvStatus.mutate({ interviewId: iv.id, statusId: 2 })} className="text-[#23845B] hover:underline">Complete</button>
                          <button onClick={() => updateIvStatus.mutate({ interviewId: iv.id, statusId: 3 })} className="text-[#C24141] hover:underline">Cancel</button>
                        </>
                      )}
                    </div>
                  </div>
                  {iv.feedback?.length > 0 && (
                    <div className="pt-2 border-t border-[#E5E7EB] text-[11px] text-[#667085]">
                      <span className="font-semibold text-[#20252D]">Confidential Feedback:</span> Rating {iv.feedback[0].rating}/5 · {iv.feedback[0].strengths || '—'}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 items-end">
                    <FormField label="Recommendation" htmlFor={`iv-rec-${iv.id}`}>
                      <select id={`iv-rec-${iv.id}`} value={fb.recommendationId} onChange={(e) => setFbForm({ ...fbForm, [iv.id]: { ...fb, recommendationId: Number(e.target.value) } })} className="w-full px-2 py-1.5 border border-[#E5E7EB] rounded bg-white text-[#20252D]">
                        <option value={1}>Strong Hire</option>
                        <option value={2}>Hire</option>
                        <option value={3}>No Hire</option>
                      </select>
                    </FormField>
                    <FormField label="Strengths (Confidential)" htmlFor={`iv-str-${iv.id}`}>
                      <input id={`iv-str-${iv.id}`} value={fb.strengths} onChange={(e) => setFbForm({ ...fbForm, [iv.id]: { ...fb, strengths: e.target.value } })} placeholder="Key strengths observed..." className="w-full px-2 py-1.5 border border-[#E5E7EB] rounded bg-white text-[#20252D]" />
                    </FormField>
                    <button onClick={() => submitFb.mutate(iv.id)} className="px-2 py-1.5 rounded bg-[#527F83] text-white font-medium h-[30px]">Save Feedback</button>
                  </div>
                </div>
              );
            })}

            <div className="pt-3 border-t border-[#E5E7EB] space-y-3 text-xs">
              <div className="font-semibold text-[#20252D]">Schedule New Interview</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField label="Interview Round" htmlFor="iv-round">
                  <select id="iv-round" value={ivForm.interviewRoundId} onChange={(e) => setIvForm({ ...ivForm, interviewRoundId: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white text-[#20252D]">
                    <option value={1}>Screening</option><option value={2}>Technical</option><option value={3}>Managerial</option><option value={4}>HR</option>
                  </select>
                </FormField>
                <FormField label="Mode" htmlFor="iv-mode">
                  <select id="iv-mode" value={ivForm.interviewModeId} onChange={(e) => setIvForm({ ...ivForm, interviewModeId: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white text-[#20252D]">
                    <option value={1}>Video</option><option value={2}>In Person</option><option value={3}>Phone</option>
                  </select>
                </FormField>
                <FormField label="Date & Time" htmlFor="iv-date" required>
                  <input id="iv-date" type="datetime-local" value={ivForm.scheduledAt} onChange={(e) => setIvForm({ ...ivForm, scheduledAt: e.target.value })} className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white text-[#20252D]" />
                </FormField>
              </div>
              <FormField label="Meeting Link or Location" htmlFor="iv-loc" hint="Video call URL for online interviews, or office address for in-person.">
                <input id="iv-loc" value={ivForm.meetingLinkOrLoc} onChange={(e) => setIvForm({ ...ivForm, meetingLinkOrLoc: e.target.value })} placeholder="e.g., https://meet.google.com/abc-defg-hij" className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white text-[#20252D]" />
              </FormField>
              <FormField label="Candidate Instructions" htmlFor="iv-inst" hint="Optional prep tips or documents to bring.">
                <input id="iv-inst" value={ivForm.instructions} onChange={(e) => setIvForm({ ...ivForm, instructions: e.target.value })} placeholder="e.g., Please join 5 minutes early with photo ID" className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded bg-white text-[#20252D]" />
              </FormField>
              <div className="flex flex-wrap items-center gap-3">
                <button onClick={() => scheduleIv.mutate()} disabled={!ivForm.scheduledAt || scheduleIv.isPending} className="px-4 py-2 rounded-md bg-[#315C75] text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed">
                  {scheduleIv.isPending ? 'Scheduling...' : 'Schedule & Notify Candidate'}
                </button>
                {!ivForm.scheduledAt && <span className="text-[11px] text-[#B7791F]">Select a date and time to schedule.</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Internal Confidential Notes + Timeline */}
        <div className="space-y-4">
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#20252D] flex items-center gap-1.5">
              <MessageSquareLock className="w-4 h-4 text-[#B7791F]" /> Internal Notes (Confidential)
            </h2>
            <p className="text-[11px] text-[#667085]">Never exposed to candidates.</p>
            <FormField label="Private Evaluation Note" htmlFor="internal-note-body">
              <textarea id="internal-note-body" value={noteBody} onChange={(e) => setNoteBody(e.target.value)} rows={2} placeholder="Add private evaluation note..." className="w-full px-2.5 py-1.5 border border-[#E5E7EB] rounded text-xs text-[#20252D]" />
            </FormField>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => addNote.mutate()} disabled={noteBody.trim().length < 2} className="px-3 py-1.5 rounded bg-[#315C75] text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed">Add Note</button>
              {noteBody.trim().length < 2 && <span className="text-[11px] text-[#667085]">Enter at least 2 characters to save a note.</span>}
            </div>
            <div className="space-y-2 pt-2 border-t border-[#E5E7EB]">
              {d.internalNotes.map((n: any) => (
                <div key={n.id} className="text-xs bg-[#F7F8FA] p-2.5 rounded border border-[#E5E7EB]">
                  <p className="text-[#20252D]">{n.note_body}</p>
                  <div className="text-[10px] text-[#98A2B3] mt-1">{n.author_name || 'Recruiter'} · {new Date(n.created_at).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#20252D]">Status Timeline</h2>
            <ol className="space-y-2.5 text-xs">
              {d.timeline.map((t: any) => (
                <li key={t.id} className="border-l-2 border-[#315C75] pl-3">
                  <div className="font-semibold text-[#20252D]">{t.status_name}</div>
                  {t.remarks && <div className="text-[#667085]">{t.remarks}</div>}
                  <div className="text-[10px] text-[#98A2B3]">{new Date(t.changed_at).toLocaleString()}</div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
