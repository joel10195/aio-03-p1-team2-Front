export function Heading({ title, description, children }) {
  return <div className="heading"><div><h1>{title}</h1><p>{description}</p></div>{children}</div>
}

export function Status({ children }) {
  return <span className="status"><i className="dot" aria-hidden="true" />{children}</span>
}

export function Tag({ tone = '', children }) {
  return <span className={`tag ${tone}`}>{children}</span>
}

export function Panel({ title, subtitle, action, children, className = '' }) {
  return <section className={`panel ${className}`}>
    {title && <div className="panel-head"><div><h2>{title}</h2>{subtitle && <span className="muted">{subtitle}</span>}</div>{action}</div>}
    {children}
  </section>
}

export function Metrics({ items, admin = false }) {
  return <div className={`metrics ${admin ? 'admin-metrics' : ''}`}>
    {items.map(([label, value]) => <div className="metric" key={label}><div className="metric-label">{label}</div><div className="metric-value">{value}</div></div>)}
  </div>
}

export function ActivityList({ items }) {
  return <div className="event-list">{items.map(item => <div className="event" key={item.title}>
    <div className="thumb" aria-hidden="true" /><div><div className="event-title">{item.title}</div><div className="event-time">{item.time}</div></div><Tag tone={item.tone}>{item.status}</Tag>
  </div>)}</div>
}

export function DataTable({ columns, children }) {
  return <div className="table-wrap"><table><thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
}
