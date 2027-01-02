import api from '../utils/api';

const adminApi = {
  getStats: (range = '7d') => api.get('/admin/stats', { params: { range } }),
  getActivity: (limit = 12) => api.get('/admin/activity', { params: { limit } }),

  // Users & Roles
  getUsers: (params) => api.get('/admin/users', { params }),
  getUserDetails: (id) => api.get(`/admin/users/${id}`),
  suspendUser: (id, reason = '') => api.put(`/admin/users/${id}/suspend`, { reason }),
  activateUser: (id) => api.put(`/admin/users/${id}/activate`),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),

  // Posts
  getPosts: (params) => api.get('/admin/posts', { params }),
  removePost: (id, reason = '') => api.put(`/admin/posts/${id}/remove`, { reason }),
  restorePost: (id) => api.put(`/admin/posts/${id}/restore`),
  deletePost: (id) => api.delete(`/admin/posts/${id}`),

  // Projects
  getProjects: (params) => api.get('/admin/projects', { params }),
  removeProject: (id, reason = '') => api.put(`/admin/projects/${id}/remove`, { reason }),
  restoreProject: (id) => api.put(`/admin/projects/${id}/restore`),
  deleteProject: (id) => api.delete(`/admin/projects/${id}`),

  // Comments
  getComments: (params) => api.get('/admin/comments', { params }),
  removeComment: (id, reason = '') => api.put(`/admin/comments/${id}/remove`, { reason }),
  restoreComment: (id) => api.put(`/admin/comments/${id}/restore`),
  deleteComment: (id) => api.delete(`/admin/comments/${id}`),

  // Reports
  getReports: (params) => api.get('/admin/reports', { params }),
  reviewReport: (id, moderationNotes = '') => api.put(`/admin/reports/${id}/review`, { moderationNotes }),
  resolveReport: (id, moderationNotes = '') => api.put(`/admin/reports/${id}/resolve`, { moderationNotes }),
  dismissReport: (id, moderationNotes = '') => api.put(`/admin/reports/${id}/dismiss`, { moderationNotes }),

  // Roles, Audit Logs, Settings
  getRolesOverview: () => api.get('/admin/roles'),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (payload) => api.put('/admin/settings', payload),
};

export default adminApi;
