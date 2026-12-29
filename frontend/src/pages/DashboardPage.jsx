import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Plus, LogOut, Trash2, FolderKanban, Layers, Pencil, X } from 'lucide-react';

const STATUS_COLUMNS = [
  { key: 'TODO', label: 'To Do', color: '#64748b' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: '#2563eb' },
  { key: 'IN_REVIEW', label: 'In Review', color: '#d97706' },
  { key: 'DONE', label: 'Done', color: '#16a34a' },
];

const PRIORITY_COLORS = {
  LOW: { bg: '#e2e8f0', text: '#334155' },
  MEDIUM: { bg: '#dbeafe', text: '#1d4ed8' },
  HIGH: { bg: '#fef3c7', text: '#b45309' },
  URGENT: { bg: '#fee2e2', text: '#b91c1c' },
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);

  const [tasks, setTasks] = useState([]);

  const [newWsName, setNewWsName] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('MEDIUM');

  const [loading, setLoading] = useState(true);

  // State untuk Drag & Drop
  const [draggedTask, setDraggedTask] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  // State untuk Modal Edit Task
  const [editingTask, setEditingTask] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState('MEDIUM');
  const [editStatus, setEditStatus] = useState('TODO');
  const [savingEdit, setSavingEdit] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Load Workspaces saat pertama kali buka
  const fetchWorkspaces = async () => {
    try {
      const res = await api.get('/workspaces');
      const list = res.data.data.workspaces || [];
      setWorkspaces(list);
      if (list.length > 0 && !selectedWorkspace) {
        setSelectedWorkspace(list[0]);
      }
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  // Load Projects saat Workspace berubah
  useEffect(() => {
    if (!selectedWorkspace) {
      setProjects([]);
      setSelectedProject(null);
      return;
    }
    const fetchProjects = async () => {
      try {
        const res = await api.get(`/projects?workspaceId=${selectedWorkspace.id}`);
        const list = res.data.data.projects || [];
        setProjects(list);
        setSelectedProject(list.length > 0 ? list[0] : null);
      } catch (err) {
        console.error(err);
      }
    };
    fetchProjects();
  }, [selectedWorkspace]);

  // Load Tasks saat Project berubah
  useEffect(() => {
    if (!selectedProject) {
      setTasks([]);
      return;
    }
    const fetchTasks = async () => {
      try {
        const res = await api.get(`/tasks?projectId=${selectedProject.id}`);
        setTasks(res.data.data.tasks || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchTasks();
  }, [selectedProject]);

  // Tambah Workspace
  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    try {
      const res = await api.post('/workspaces', { name: newWsName.trim() });
      const created = res.data.data.workspace;
      setWorkspaces((prev) => [created, ...prev]);
      setSelectedWorkspace(created);
      setNewWsName('');
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal membuat workspace');
    }
  };

  // Tambah Project
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim() || !selectedWorkspace) return;
    try {
      const res = await api.post('/projects', {
        workspaceId: selectedWorkspace.id,
        name: newProjectName.trim(),
      });
      const created = res.data.data.project;
      setProjects((prev) => [created, ...prev]);
      setSelectedProject(created);
      setNewProjectName('');
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal membuat project');
    }
  };

  // Tambah Task
  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !selectedProject) return;
    try {
      const res = await api.post('/tasks', {
        projectId: selectedProject.id,
        title: newTaskTitle.trim(),
        status: 'TODO',
        priority: newTaskPriority,
      });
      setTasks((prev) => [...prev, res.data.data.task]);
      setNewTaskTitle('');
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal membuat task');
    }
  };

  // Ubah Status Task (via Dropdown)
  const handleChangeStatus = async (taskId, newStatus) => {
    try {
      const res = await api.patch(`/tasks/${taskId}`, { status: newStatus });
      const updated = res.data.data.task;
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    } catch (err) {
      alert('Gagal mengubah status task');
    }
  };

  // Buka Modal Edit Task
  const openEditModal = (task) => {
    setEditingTask(task);
    setEditTitle(task.title || '');
    setEditDesc(task.description || '');
    setEditPriority(task.priority || 'MEDIUM');
    setEditStatus(task.status || 'TODO');
  };

  // Tutup Modal Edit Task
  const closeEditModal = () => {
    setEditingTask(null);
    setSavingEdit(false);
  };

  // Simpan Perubahan Edit Task
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingTask || !editTitle.trim()) return;
    setSavingEdit(true);
    try {
      const res = await api.patch(`/tasks/${editingTask.id}`, {
        title: editTitle.trim(),
        description: editDesc.trim(),
        priority: editPriority,
        status: editStatus,
      });
      const updated = res.data.data.task;
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      closeEditModal();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal memperbarui task');
      setSavingEdit(false);
    }
  };

  // Handler Drag & Drop
  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
  };

  const handleDragOver = (e, columnStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnStatus) {
      setDragOverColumn(columnStatus);
    }
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    setDragOverColumn(null);

    if (!draggedTask || draggedTask.status === targetStatus) {
      setDraggedTask(null);
      return;
    }

    // Optimistic UI update: langsung pindahkan di layar
    const previousTasks = [...tasks];
    setTasks((prev) =>
      prev.map((t) =>
        t.id === draggedTask.id ? { ...t, status: targetStatus } : t
      )
    );

    // Simpan perubahan ke backend
    try {
      const res = await api.patch(`/tasks/${draggedTask.id}`, {
        status: targetStatus,
      });
      const updated = res.data.data.task;
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      console.error('Gagal memindahkan task:', err);
      alert('Gagal memindahkan task');
      setTasks(previousTasks);
    } finally {
      setDraggedTask(null);
    }
  };

  const handleDragEnd = () => {
    setDraggedTask(null);
    setDragOverColumn(null);
  };

  // Hapus Task
  const handleDeleteTask = async (taskId) => {
    if (!confirm('Hapus task ini?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      alert('Gagal menghapus task');
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
        Memuat ProjectFlow...
      </div>
    );
  }

  return (
    <div style={styles.app}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.brand}>
          <Layers size={22} color="#60a5fa" />
          <span>ProjectFlow</span>
        </div>

        {/* Workspaces */}
        <div style={styles.section}>
          <p style={styles.sectionLabel}>WORKSPACES</p>
          {workspaces.map((ws) => (
            <button
              key={ws.id}
              onClick={() => setSelectedWorkspace(ws)}
              style={{
                ...styles.navItem,
                background:
                  selectedWorkspace?.id === ws.id ? '#1e293b' : 'transparent',
                color: selectedWorkspace?.id === ws.id ? '#fff' : '#cbd5e1',
              }}
            >
              {ws.name}
            </button>
          ))}
          <form onSubmit={handleCreateWorkspace} style={styles.inlineForm}>
            <input
              type="text"
              placeholder="+ Workspace baru..."
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              style={styles.sidebarInput}
            />
            <button type="submit" style={styles.iconBtn} title="Tambah Workspace">
              <Plus size={14} />
            </button>
          </form>
        </div>

        {/* Projects */}
        {selectedWorkspace && (
          <div style={styles.section}>
            <p style={styles.sectionLabel}>PROJECTS</p>
            {projects.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedProject(p)}
                style={{
                  ...styles.navItem,
                  background:
                    selectedProject?.id === p.id ? '#2563eb' : 'transparent',
                  color: selectedProject?.id === p.id ? '#fff' : '#cbd5e1',
                }}
              >
                <FolderKanban size={15} />
                <span>{p.name}</span>
              </button>
            ))}
            <form onSubmit={handleCreateProject} style={styles.inlineForm}>
              <input
                type="text"
                placeholder="+ Project baru..."
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                style={styles.sidebarInput}
              />
              <button type="submit" style={styles.iconBtn} title="Tambah Project">
                <Plus size={14} />
              </button>
            </form>
          </div>
        )}

        {/* User & Logout */}
        <div style={styles.sidebarFooter}>
          <div style={styles.userInfo}>
            <span style={styles.userName}>{user.name || 'User'}</span>
            <span style={styles.userEmail}>{user.email || ''}</span>
          </div>
          <button onClick={handleLogout} style={styles.logoutBtn} title="Keluar">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main Content (Kanban Board) */}
      <main style={styles.main}>
        {!selectedProject ? (
          <div style={styles.emptyState}>
            <h2>Belum ada project terpilih</h2>
            <p>Buat atau pilih workspace &amp; project di sidebar kiri.</p>
          </div>
        ) : (
          <>
            <header style={styles.header}>
              <div>
                <h1 style={styles.pageTitle}>{selectedProject.name}</h1>
                <p style={styles.pageSub}>
                  {selectedWorkspace?.name} • {tasks.length} task
                </p>
              </div>

              <form onSubmit={handleCreateTask} style={styles.taskForm}>
                <input
                  type="text"
                  placeholder="Tambah task baru..."
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  style={styles.taskInput}
                />
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value)}
                  style={styles.select}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
                <button type="submit" style={styles.addBtn}>
                  <Plus size={16} /> Tambah
                </button>
              </form>
            </header>

            <div style={styles.board}>
              {STATUS_COLUMNS.map((col) => {
                const colTasks = tasks.filter((t) => t.status === col.key);
                const isOver = dragOverColumn === col.key;
                return (
                  <div
                    key={col.key}
                    onDragOver={(e) => handleDragOver(e, col.key)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, col.key)}
                    style={{
                      ...styles.column,
                      border: isOver
                        ? `2px dashed ${col.color}`
                        : '2px solid transparent',
                      background: isOver ? '#dbeafe' : '#e2e8f0',
                      transition: 'background 0.15s ease, border-color 0.15s ease',
                    }}
                  >
                    <div style={styles.colHeader}>
                      <span
                        style={{
                          ...styles.colDot,
                          background: col.color,
                        }}
                      />
                      <span style={styles.colTitle}>{col.label}</span>
                      <span style={styles.colCount}>{colTasks.length}</span>
                    </div>

                    <div style={styles.colBody}>
                      {colTasks.map((task) => {
                        const badge =
                          PRIORITY_COLORS[task.priority] ||
                          PRIORITY_COLORS.MEDIUM;
                        const isDragging = draggedTask?.id === task.id;
                        return (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, task)}
                            onDragEnd={handleDragEnd}
                            style={{
                              ...styles.card,
                              cursor: 'grab',
                              opacity: isDragging ? 0.45 : 1,
                              transform: isDragging ? 'scale(0.98)' : 'none',
                              transition: 'opacity 0.15s ease, transform 0.15s ease',
                            }}
                          >
                            <div style={styles.cardTop}>
                              <span
                                style={{
                                  ...styles.badge,
                                  background: badge.bg,
                                  color: badge.text,
                                }}
                              >
                                {task.priority}
                              </span>
                              <div style={styles.cardActions}>
                                <button
                                  onClick={() => openEditModal(task)}
                                  style={styles.actionBtn}
                                  title="Edit task"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  onClick={() => handleDeleteTask(task.id)}
                                  style={styles.delBtn}
                                  title="Hapus task"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                            <p style={styles.cardTitle}>{task.title}</p>
                            {task.description && (
                              <p style={styles.cardDesc}>{task.description}</p>
                            )}
                            <select
                              value={task.status}
                              onChange={(e) =>
                                handleChangeStatus(task.id, e.target.value)
                              }
                              style={styles.statusSelect}
                            >
                              {STATUS_COLUMNS.map((s) => (
                                <option key={s.key} value={s.key}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>

      {/* Modal Edit Task */}
      {editingTask && (
        <div style={styles.modalOverlay} onClick={closeEditModal}>
          <div style={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Edit Task</h3>
              <button onClick={closeEditModal} style={styles.closeBtn}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} style={styles.modalForm}>
              <label style={styles.label}>Judul Task</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
                style={styles.modalInput}
              />

              <label style={styles.label}>Deskripsi</label>
              <textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Tambahkan detail task..."
                rows={3}
                style={styles.modalTextarea}
              />

              <div style={styles.modalRow}>
                <div style={styles.modalCol}>
                  <label style={styles.label}>Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    style={styles.modalSelect}
                  >
                    {STATUS_COLUMNS.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={styles.modalCol}>
                  <label style={styles.label}>Prioritas</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                    style={styles.modalSelect}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button
                  type="button"
                  onClick={closeEditModal}
                  style={styles.cancelBtn}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  style={styles.saveBtn}
                >
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  app: {
    display: 'flex',
    minHeight: '100vh',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    background: '#f1f5f9',
  },
  sidebar: {
    width: '260px',
    background: '#0f172a',
    color: '#fff',
    display: 'flex',
    flexDirection: 'column',
    padding: '1.25rem',
    boxSizing: 'border-box',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '1.2rem',
    fontWeight: '700',
    marginBottom: '1.5rem',
  },
  section: { marginBottom: '1.5rem' },
  sectionLabel: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: '0.08em',
    margin: '0 0 0.5rem',
  },
  navItem: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    border: 'none',
    padding: '0.55rem 0.7rem',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    textAlign: 'left',
    marginBottom: '0.25rem',
  },
  inlineForm: { display: 'flex', gap: '0.35rem', marginTop: '0.5rem' },
  sidebarInput: {
    flex: 1,
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '6px',
    color: '#fff',
    padding: '0.4rem 0.55rem',
    fontSize: '0.8rem',
    minWidth: 0,
  },
  iconBtn: {
    background: '#2563eb',
    border: 'none',
    color: '#fff',
    borderRadius: '6px',
    padding: '0.4rem 0.55rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  },
  sidebarFooter: {
    marginTop: 'auto',
    paddingTop: '1rem',
    borderTop: '1px solid #1e293b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
  },
  userInfo: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  userName: { fontSize: '0.85rem', fontWeight: '600', color: '#f8fafc' },
  userEmail: {
    fontSize: '0.72rem',
    color: '#94a3b8',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  logoutBtn: {
    background: 'transparent',
    border: '1px solid #334155',
    color: '#cbd5e1',
    borderRadius: '6px',
    padding: '0.45rem',
    cursor: 'pointer',
    display: 'flex',
  },
  main: {
    flex: 1,
    padding: '1.5rem 2rem',
    overflowX: 'auto',
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  pageTitle: { margin: 0, fontSize: '1.5rem', color: '#0f172a' },
  pageSub: { margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' },
  taskForm: { display: 'flex', gap: '0.5rem', alignItems: 'center' },
  taskInput: {
    padding: '0.55rem 0.85rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.9rem',
    width: '220px',
  },
  select: {
    padding: '0.55rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.85rem',
    background: '#fff',
  },
  addBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    padding: '0.55rem 1rem',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  board: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(240px, 1fr))',
    gap: '1rem',
    alignItems: 'start',
  },
  column: {
    background: '#e2e8f0',
    borderRadius: '12px',
    padding: '0.85rem',
    minHeight: '300px',
  },
  colHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    marginBottom: '0.75rem',
  },
  colDot: { width: '10px', height: '10px', borderRadius: '50%' },
  colTitle: { fontWeight: '700', fontSize: '0.9rem', color: '#1e293b' },
  colCount: {
    marginLeft: 'auto',
    background: '#cbd5e1',
    color: '#334155',
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.15rem 0.5rem',
    borderRadius: '999px',
  },
  colBody: { display: 'flex', flexDirection: 'column', gap: '0.65rem' },
  card: {
    background: '#fff',
    borderRadius: '10px',
    padding: '0.85rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  cardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.45rem',
  },
  cardActions: { display: 'flex', alignItems: 'center', gap: '0.25rem' },
  actionBtn: {
    background: 'transparent',
    border: 'none',
    color: '#64748b',
    cursor: 'pointer',
    padding: '0.15rem',
  },
  badge: {
    fontSize: '0.65rem',
    fontWeight: '700',
    padding: '0.15rem 0.45rem',
    borderRadius: '4px',
  },
  delBtn: {
    background: 'transparent',
    border: 'none',
    color: '#94a3b8',
    cursor: 'pointer',
    padding: '0.15rem',
  },
  cardTitle: {
    margin: '0 0 0.25rem',
    fontWeight: '600',
    fontSize: '0.92rem',
    color: '#0f172a',
  },
  cardDesc: {
    margin: '0 0 0.6rem',
    fontSize: '0.8rem',
    color: '#64748b',
  },
  statusSelect: {
    width: '100%',
    padding: '0.35rem 0.5rem',
    borderRadius: '6px',
    border: '1px solid #e2e8f0',
    fontSize: '0.78rem',
    color: '#334155',
    background: '#f8fafc',
    cursor: 'pointer',
  },
  emptyState: {
    textAlign: 'center',
    marginTop: '4rem',
    color: '#475569',
  },
  // Styles untuk Modal
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
    padding: '1rem',
  },
  modalBox: {
    background: '#fff',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '440px',
    padding: '1.25rem',
    boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  modalTitle: { margin: 0, fontSize: '1.1rem', color: '#0f172a' },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: '#64748b',
    cursor: 'pointer',
    display: 'flex',
  },
  modalForm: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  label: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: '#334155',
    marginBottom: '-0.35rem',
  },
  modalInput: {
    padding: '0.55rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.9rem',
    fontFamily: 'inherit',
  },
  modalTextarea: {
    padding: '0.55rem 0.75rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.88rem',
    fontFamily: 'inherit',
    resize: 'vertical',
  },
  modalRow: { display: 'flex', gap: '0.75rem' },
  modalCol: { flex: 1, display: 'flex', flexDirection: 'column', gap: '0.45rem' },
  modalSelect: {
    padding: '0.5rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.85rem',
    background: '#fff',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.5rem',
    marginTop: '0.5rem',
  },
  cancelBtn: {
    background: '#e2e8f0',
    color: '#334155',
    border: 'none',
    padding: '0.55rem 1rem',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  saveBtn: {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    padding: '0.55rem 1rem',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
  },
};