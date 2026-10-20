// [UI-09] 기능·역할: 본인 이름의 변경 여부와 저장된 값으로 되돌리기를 제공합니다. 수행 이유: 같은 값의 재저장을 막고 작성 중인 입력을 명시적으로 복원합니다.
export default function ProfileForm({
  profile,
  name,
  onChange,
  changed,
  canReset,
  onReset,
  busy,
  onSave,
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSave()
      }}
      aria-busy={busy}
    >
      <label>
        이메일
        <input value={profile.email || ''} readOnly />
      </label>
      <label>
        표시 이름
        <input
          required
          maxLength={40}
          value={name}
          disabled={busy}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <div className="actions">
        <button type="button" className="button" disabled={busy || !canReset} onClick={onReset}>
          원래 값으로 되돌리기
        </button>
        <button type="submit" className="primary" disabled={busy || !changed}>
          {busy ? '저장 중…' : '저장'}
        </button>
      </div>
    </form>
  )
}
