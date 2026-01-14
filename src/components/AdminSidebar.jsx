import React from 'react';

const AdminSidebar = ({ activeMenu, setActiveMenu, navigate }) => {
  return (
    <aside className="w-60 bg-surface-container border-r border-outline overflow-y-auto">
      <div className="p-4 space-y-2">
        <button
          onClick={() => setActiveMenu('survey')}
          className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-2 ${activeMenu === 'survey'
            ? 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
            : 'hover:bg-surface-container-high'
            }`}
        >
          <span className="material-symbols-rounded">description</span>
          <span className="font-medium">Anket Hazırla</span>
        </button>

        <button
          onClick={() => setActiveMenu('responses')}
          className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-2 ${activeMenu === 'responses'
            ? 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
            : 'hover:bg-surface-container-high'
            }`}
        >
          <span className="material-symbols-rounded">poll</span>
          <span className="font-medium">Anket Yanıtları</span>
        </button>

        <button
          onClick={() => setActiveMenu('users')}
          className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-2 ${activeMenu === 'users'
            ? 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
            : 'hover:bg-surface-container-high'
            }`}
        >
          <span className="material-symbols-rounded">people</span>
          <span className="font-medium">Kullanıcıları Yönet</span>
        </button>

        <button
          onClick={() => setActiveMenu('welcome')}
          className={`w-full text-left px-4 py-3 rounded-lg transition flex items-center gap-2 ${activeMenu === 'welcome'
            ? 'bg-primary text-white dark:bg-primary-light dark:text-primary-dark'
            : 'hover:bg-surface-container-high'
            }`}
        >
          <span className="material-symbols-rounded">waving_hand</span>
          <span className="font-medium">Hoş Geldiniz</span>
        </button>

        <div className="border-t border-outline my-4 pt-4">
          <button
            onClick={() => navigate('/')}
            className="w-full text-left px-4 py-3 rounded-lg hover:bg-surface-container-high transition flex items-center gap-2"
          >
            <span className="material-symbols-rounded">arrow_back</span>
            <span className="font-medium text-sm">Videoya Dön</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
