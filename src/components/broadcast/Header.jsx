import { useChatStore } from '../../store/useChatStore'
import { MenuIcon } from '../../layout/PortalIcons'

export default function Header() {
  const {
    messageStats, activeDashboardTab, setActiveDashboardTab,
    whatsappConversations, openTemplatesModal, openHistoryModal,
  } = useChatStore()
  const inbox = activeDashboardTab === 'whatsapp'
  const unread = whatsappConversations.reduce((sum, chat) => sum + Number(chat.unread_count || 0), 0)
  const actions = [
    { label: 'Live Inbox', tab: 'whatsapp', run: () => setActiveDashboardTab('whatsapp') },
    { label: 'Broadcast Campaigns', tab: 'broadcast', run: () => setActiveDashboardTab('broadcast') },
    { label: 'Message Templates', run: openTemplatesModal },
    { label: 'Delivery Reports', run: openHistoryModal },
  ]

  return (
    <>
      <aside className="dk-panel wa-hub">
        <h2>WhatsApp Hub</h2>
        <nav aria-label="WhatsApp Hub">
          {actions.map(({ label, tab, run }) => (
            <button key={label} type="button" onClick={run}
              aria-pressed={tab ? activeDashboardTab === tab : undefined}>
              <MenuIcon label={label} />
              {label}
              {tab === 'whatsapp' && unread > 0 && <span className="wa-unread">{unread}</span>}
            </button>
          ))}
        </nav>
        <section>
          <h3>Message activity</h3>
          <dl>
            {['sent', 'delivered', 'read'].map(key => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{messageStats[key]}</dd>
              </div>
            ))}
          </dl>
        </section>
      </aside>
      <header className="dk-panel wa-title">
        <div>
          <h1>WhatsApp Live Chat &amp; Broadcast</h1>
          <p>{inbox ? 'Live Inbox' : 'Broadcast Campaigns'} &bull; Real-time automated store alerts</p>
        </div>
        <div className="dk-switch">
          <button type="button" aria-pressed={!inbox} onClick={actions[1].run}>
            Broadcast<span className="hidden sm:inline"> Campaign</span>
          </button>
          <button type="button" aria-pressed={inbox} onClick={actions[0].run}>
            <span className="hidden sm:inline">WhatsApp </span>Live Chats
          </button>
        </div>
      </header>
    </>
  )
}
