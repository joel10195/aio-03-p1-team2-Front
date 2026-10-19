const verdicts = { confirmed: '확인됨', not_confirmed: '미확인', uncertain: '판단 어려움' }
const statuses = {
  collecting: '촬영 중',
  waiting: '분석 대기',
  running: '분석 중',
  failed: '분석 실패',
  interrupted: '촬영 중단',
}

export default function AnalysisResults({ questions = [], result, status, compact = false }) {
  if (!result) return <span className="muted">{statuses[status] || '분석 대기'}</span>
  const byId = new Map(result.items.map((item) => [item.question_id, item]))
  return (
    <span className={`analysis-items${compact ? ' compact' : ''}`}>
      {questions.map((q) => {
        const item = byId.get(q.id)
        if (!item) return null
        return (
          <span className="analysis-item" key={q.id}>
            <span className="analysis-item-heading">
              <strong>{q.question}</strong>
              <span className={`analysis-verdict ${item.verdict}`}>{verdicts[item.verdict]}</span>
            </span>
            <span className="analysis-item-summary">{item.summary}</span>
          </span>
        )
      })}
    </span>
  )
}
