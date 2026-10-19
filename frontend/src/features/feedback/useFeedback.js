import { useLocalStorage } from '../../shared/hooks/useLocalStorage'
import { initialFeedback } from '../../shared/data/previewData'

export function useFeedback() {
  const [items, setItems] = useLocalStorage('notecam:feedback:v1', initialFeedback)

  function save(draft) {
    if (draft.id) {
      setItems(previous => previous.map(item => item.id === draft.id ? { ...item, ...draft, status: '처리 대기' } : item))
    } else {
      setItems(previous => [{ ...draft, id: crypto.randomUUID(), user: 'user01', date: new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' }).format(new Date()), status: '처리 대기' }, ...previous])
    }
  }
  function remove(id) { setItems(previous => previous.filter(item => item.id !== id)) }
  function updateStatus(id, status) { setItems(previous => previous.map(item => item.id === id ? { ...item, status } : item)) }
  return { items, save, remove, updateStatus }
}
