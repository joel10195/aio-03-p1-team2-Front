import AnalysisResults from '../../shared/components/AnalysisResults'
import { useEffect, useState } from 'react'
import { DataTable, Heading, Panel } from '../../shared/components/UI'

export default function EventsPage({ request = null, onSelectEvent }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!request) { setEvents([]); setError(''); return }
    const controller = new AbortController()
    let timer
    async function load() {
      if (!document.hidden) {
        setLoading(true)
        try {
          const data = await request('/api/motion/events?limit=20&finished_only=true', { signal: controller.signal })
          if (!controller.signal.aborted) { setEvents(data); setError('') }
        } catch (cause) { if (!controller.signal.aborted) setError(cause.message) }
        finally { if (!controller.signal.aborted) setLoading(false) }
      }
      if (!controller.signal.aborted) timer = setTimeout(load, 10000)
    }
    void load()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [request])

  return <section aria-busy={loading}>
    <Heading title="이벤트 로그" description="촬영이 끝난 사건의 사진과 AI 분석 기록이에요." />
    {!request && <p className="admin-note">로그인 후 사건 기록을 확인할 수 있습니다.</p>}
    {error && <p className="api-error" role="alert">{error}</p>}
    <Panel className="events-panel"><DataTable columns={['감지 시각', '분석 결과', '']}>
      {events.map(item => {
        const time = new Date(item.detected_at).toLocaleString('ko-KR')
        return <tr key={item.id}>
          <td className="event-date"><time dateTime={item.detected_at}>{time}</time></td>
          <td className="event-summary"><AnalysisResults questions={item.questions} result={item.result} status={item.analysis_status} compact /></td>
          <td className="event-open-cell"><button className="event-open" type="button" onClick={() => onSelectEvent?.(item.id)} aria-label={`${time} 사건 상세 보기`} aria-haspopup="dialog" title="사건 상세 팝업 열기"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button></td>
        </tr>
      })}
      {!events.length && <tr><td colSpan={3} className="empty-state">{loading ? '사건 조회 중…' : '표시할 이벤트가 없어요.'}</td></tr>}
    </DataTable></Panel>
  </section>
}
