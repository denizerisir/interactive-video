const AdminSidebar = ({ activeMenu, setActiveMenu, navigate }) => {
  const menuItems = [
    { id: 'survey', label: 'Anket Hazırla', icon: 'edit_document' },
    { id: 'responses', label: 'Anket Yanıtları', icon: 'query_stats' },
    { id: 'users', label: 'Kullanıcıları Yönet', icon: 'group' },
    { id: 'welcome', label: 'Karşılama Metni', icon: 'front_hand' },
  ]

  return (
    <aside className="w-64 bg-surface-subtle border-r border-surface-border overflow-y-auto flex flex-col justify-between p-4">
      <div className="space-y-1.5">
        <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-on-surface-variant font-semibold">
          Yönetim Modülleri
        </div>

        {menuItems.map(item => {
          const isActive = activeMenu === item.id
          return (
            <button
              key={item.id}
              onClick={() => setActiveMenu(item.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium transition flex items-center gap-3 ${
                isActive
                  ? 'bg-surface text-on-surface shadow-subtle border border-surface-border font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface/60'
              }`}
            >
              <span className={`material-symbols-rounded text-lg ${isActive ? 'text-brand' : 'text-on-surface-variant'}`}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>

      <div className="pt-4 border-t border-surface-border">
        <button
          onClick={() => navigate('/')}
          className="w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface/60 transition flex items-center gap-2.5"
        >
          <span className="material-symbols-rounded text-lg">arrow_back</span>
          <span>Deney Alanına Dön</span>
        </button>
      </div>
    </aside>
  )
}

export default AdminSidebar
