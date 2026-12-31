import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { moveAdminToEnd } from '../services/auth.service.js';
import { approveUser, deleteUser, getAllUsers, unapproveUser, updateUser } from '../services/database.service.js';

const UserManagementPanel = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [editingUserId, setEditingUserId] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [notice, setNotice] = useState(null);
  const noticeTimerRef = useRef(null);

  const showNotice = useCallback((type, message) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNotice({ type, message });
    noticeTimerRef.current = setTimeout(() => setNotice(null), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const allUsers = await getAllUsers();
      setUsers(allUsers || []);
    } catch (error) {
      console.error('Failed to load users:', error);
      showNotice('error', 'Kullanıcı verileri yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, [showNotice]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const term = searchQuery.toLowerCase().trim();
    return moveAdminToEnd(
      users
        .filter((user) => {
          const categoryMatch = selectedCategory === 'all' || user.type === selectedCategory;
          const groupMatch = selectedGroup === 'all' || user.group === selectedGroup;
          const statusMatch =
            selectedStatus === 'all' ||
            (selectedStatus === 'approved' ? user.isApproved : !user.isApproved);
          const searchMatch =
            !term ||
            (user.fullName || '').toLowerCase().includes(term) ||
            (user.email || '').toLowerCase().includes(term);
          return categoryMatch && groupMatch && statusMatch && searchMatch;
        })
        .sort((a, b) => {
          if (a.isApproved && !b.isApproved) return -1;
          if (!a.isApproved && b.isApproved) return 1;
          return 0;
        })
    );
  }, [users, selectedCategory, selectedGroup, selectedStatus, searchQuery]);

  const handleToggleApprove = async (userId, isApproved) => {
    try {
      if (isApproved) {
        await unapproveUser(userId);
        showNotice('success', 'Kullanıcı onayı kaldırıldı.');
      } else {
        await approveUser(userId);
        showNotice('success', 'Kullanıcı onaylandı.');
      }
      await loadUsers();
    } catch (error) {
      showNotice('error', `Hata: ${error.message}`);
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      await deleteUser(userId);
      setConfirmDeleteId(null);
      await loadUsers();
      showNotice('success', 'Kullanıcı silindi.');
    } catch (error) {
      showNotice('error', `Hata: ${error.message}`);
    }
  };

  const handleSaveUser = async () => {
    if (!editingUserId) return;

    try {
      await updateUser(editingUserId, {
        fullName: editFormData.fullName,
        age: parseInt(editFormData.age, 10) || null,
        education: editFormData.education,
        income: editFormData.income,
        type: editFormData.type,
        group: editFormData.group,
      });
      setEditingUserId(null);
      await loadUsers();
      showNotice('success', 'Kullanıcı güncellendi.');
    } catch (error) {
      showNotice('error', `Hata: ${error.message}`);
    }
  };

  if (loading) {
    return <div className="p-6 text-center">Kullanıcılar yükleniyor...</div>;
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Kullanıcıları Yönet</h2>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-lg border text-xs font-medium flex items-center justify-between animate-fade-in ${
            notice.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900'
              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
          }`}
        >
          <span>{notice.message}</span>
          <button onClick={() => setNotice(null)} aria-label="Kapat" className="ml-2 opacity-75 hover:opacity-100">
            <span className="material-symbols-rounded text-base">close</span>
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-end mb-4">
        <div className="min-w-[200px]">
          <label className="block text-sm font-medium text-on-surface mb-1">Ara</label>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="İsim veya e-posta..."
            className="w-full px-3 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Kategori</label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface"
          >
            <option value="all">Tümü</option>
            <option value="AB">AB</option>
            <option value="C1">C1</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Grup</label>
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="px-4 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface"
          >
            <option value="all">Tümü</option>
            <option value="Kontrol">Kontrol</option>
            <option value="Deney">Deney</option>
            <option value="Admin">Admin</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Durum</label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-4 py-2 border border-outline rounded-lg focus:ring-2 focus:ring-primary outline-none bg-surface-container text-on-surface"
          >
            <option value="all">Tümü</option>
            <option value="approved">Onaylandı</option>
            <option value="pending">Onay Bekleniliyor</option>
          </select>
        </div>
        <div className="px-4 py-2 bg-primary/10 dark:bg-primary-light/10 rounded-lg">
          <span className="text-sm font-semibold text-primary dark:text-primary-light">
            Toplam: {filteredUsers.length} kullanıcı
          </span>
        </div>
      </div>

      {/* Users Table */}
      <div className="max-h-[600px] overflow-y-auto rounded-lg border border-outline scrollbar-thin scrollbar-thumb-primary/50">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 bg-surface-container z-10">
            <tr>
              <th className="text-left p-2 border-b font-semibold">E-mail</th>
              <th className="text-left p-2 border-b font-semibold">Ad Soyad</th>
              <th className="text-left p-2 border-b font-semibold">Kategori</th>
              <th className="text-left p-2 border-b font-semibold">Grup</th>
              <th className="text-left p-2 border-b font-semibold">Durum</th>
              <th className="text-left p-2 border-b font-semibold">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.uid} className="hover:bg-surface-container border-b border-outline/30">
                <td className="p-2 border-b text-xs">{user.email}</td>
                <td className="p-2 border-b">{user.fullName}</td>
                <td className="p-2 border-b">{user.type || '-'}</td>
                <td className="p-2 border-b">
                  <span className={`text-xs px-2 py-1 rounded ${user.group === 'Kontrol' ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400' :
                    user.group === 'Deney' ? 'bg-green-500/20 text-green-600 dark:text-green-400' :
                      'bg-purple-500/20 text-purple-600 dark:text-purple-400'
                    }`}>
                    {user.group}
                  </span>
                </td>
                <td className="p-2 border-b">
                  <span className={`font-bold ${user.isApproved ? 'text-primary dark:text-primary-light' : 'text-orange-500'}`}>
                    {user.isApproved ? 'Onaylı' : 'Bekliyor'}
                  </span>
                </td>
                <td className="p-2 border-b">
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setEditingUserId(user.uid)
                        setEditFormData({ ...user })
                      }}
                      className="px-2 py-1 text-xs rounded bg-blue-500 text-white hover:bg-blue-600"
                    >
                      Düzenle
                    </button>
                    <button
                      onClick={() => handleToggleApprove(user.uid, user.isApproved)}
                      className={`px-2 py-1 text-xs rounded ${user.isApproved ? 'bg-orange-500 text-white' : 'bg-primary text-white'}`}
                    >
                      {user.isApproved ? 'İptal' : 'Onayla'}
                    </button>
                    {user.group !== 'Admin' && (
                      confirmDeleteId === user.uid ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleDeleteUser(user.uid)}
                            className="px-2 py-1 text-xs rounded bg-red-600 text-white hover:bg-red-700 font-semibold"
                          >
                            Evet
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs rounded border border-outline text-on-surface-variant hover:bg-surface-container"
                          >
                            İptal
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(user.uid)}
                          className="px-2 py-1 text-xs rounded bg-red-600 text-white hover:bg-red-700"
                        >
                          Sil
                        </button>
                      )
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      {editingUserId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-surface rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">Kullanıcı Düzenle</h3>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Ad Soyad</label>
                <input
                  type="text"
                  value={editFormData.fullName || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
                  className="w-full px-3 py-2 border border-outline rounded-lg bg-surface-container"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Yaş</label>
                <input
                  type="number"
                  value={editFormData.age || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, age: e.target.value })}
                  className="w-full px-3 py-2 border border-outline rounded-lg bg-surface-container"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Kategori</label>
                <select
                  value={editFormData.type || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, type: e.target.value })}
                  className="w-full px-3 py-2 border border-outline rounded-lg bg-surface-container"
                >
                  <option value="">Seçiniz</option>
                  <option value="AB">AB</option>
                  <option value="C1">C1</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Grup</label>
                <select
                  value={editFormData.group || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, group: e.target.value })}
                  className="w-full px-3 py-2 border border-outline rounded-lg bg-surface-container"
                >
                  <option value="">Seçiniz</option>
                  <option value="Kontrol">Kontrol</option>
                  <option value="Deney">Deney</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={handleSaveUser}
                className="flex-1 px-4 py-2 bg-primary text-white rounded hover:bg-primary-dark"
              >
                Kaydet
              </button>
              <button
                onClick={() => setEditingUserId(null)}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400"
              >
                İptal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default UserManagementPanel;
