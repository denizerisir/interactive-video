import { useState } from 'react'
import { approveUser, unapproveUser, updateUser, deleteUser } from '../services/database.service.js'

const UserManagementPanel = ({ users, setUsers, loadAllData, handleSeedTestUsers, handleDeleteTestUsers }) => {
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedGroup, setSelectedGroup] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [editingUserId, setEditingUserId] = useState(null)
  const [editFormData, setEditFormData] = useState({})

  const filteredUsers = users.filter(user => {
    const categoryMatch = selectedCategory === 'all' || user.type === selectedCategory
    const groupMatch = selectedGroup === 'all' || user.group === selectedGroup
    const statusMatch = selectedStatus === 'all' || (selectedStatus === 'approved' ? user.isApproved : !user.isApproved)
    return categoryMatch && groupMatch && statusMatch
  })
    .sort((a, b) => {
      if (a.group === 'Admin' && b.group !== 'Admin') return 1
      if (a.group !== 'Admin' && b.group === 'Admin') return -1
      return 0
    })

  const handleToggleApprove = async (userId, isApproved) => {
    if (!window.confirm(isApproved ? 'Onayı kaldırmak istiyor musunuz?' : 'Kullanıcıyı onaylıyor musunuz?')) return

    try {
      if (isApproved) {
        await unapproveUser(userId)
      } else {
        await approveUser(userId)
      }
      await loadAllData()
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Kullanıcıyı silmek istediğinize emin misiniz? Bu işlem geri alınamaz!')) return
    try {
      await deleteUser(userId)
      await loadAllData()
      alert('Kullanıcı silindi')
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }

  const handleSaveUser = async () => {
    if (!editingUserId) return

    try {
      await updateUser(editingUserId, {
        fullName: editFormData.fullName,
        age: parseInt(editFormData.age) || null,
        education: editFormData.education,
        income: editFormData.income,
        type: editFormData.type,
        group: editFormData.group
      })
      setEditingUserId(null)
      await loadAllData()
      alert('Kullanıcı güncellendi')
    } catch (error) {
      alert('Hata: ' + error.message)
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold">Kullanıcıları Yönet</h2>
        {handleSeedTestUsers && (
          <button
            onClick={handleSeedTestUsers}
            className="px-3 py-2 bg-secondary text-white rounded hover:bg-opacity-90 transition flex items-center gap-2 text-sm"
          >
            <span className="material-symbols-rounded text-base">group_add</span>
            Test User Verisi Ekle
            <button
              onClick={() => handleToggleApprove(user.uid, user.isApproved)}
              className={`px-3 py-1 rounded text-xs font-medium ${user.isApproved ? 'bg-outline/40 text-primary' : 'bg-primary/80 text-white'}`}
            >
              {user.isApproved ? 'İptal' : 'Onayla'}
            </button>
            <button
              onClick={() => handleDeleteUser(user.uid)}
              className="px-3 py-1 rounded text-xs font-medium bg-red-600 text-white ml-1"
            >
              Sil
            </button>
          >
            <span className="material-symbols-rounded text-base">delete</span>
            Test User Verilerini Sil
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-end mb-4">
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
                      <button
                        onClick={() => handleDeleteUser(user.uid)}
                        className="px-2 py-1 text-xs rounded bg-red-600 text-white hover:bg-red-700"
                      >
                        Sil
                      </button>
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

export default UserManagementPanel
