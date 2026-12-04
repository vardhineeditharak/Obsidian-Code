import type { Project, ProjectMember, ProjectRole } from '../lib/types';
import { requestJson } from './httpClient';

export const projectsApi = {
  async getProjects(): Promise<Project[]> {
    return requestJson<Project[]>('/projects');
  },

  async createProject(
    name: string,
    description?: string,
    template: string = 'blank'
  ): Promise<Project> {
    return requestJson<Project>(
      '/projects',
      { method: 'POST' },
      { jsonBody: { name, description, template } }
    );
  },

  async getProject(projectId: string): Promise<{ project: Project; userRole: ProjectRole }> {
    return requestJson<{ project: Project; userRole: ProjectRole }>(
      `/projects/${encodeURIComponent(projectId)}`
    );
  },

  async updateProject(projectId: string, data: Partial<Project>): Promise<Project> {
    const cleanData = Object.fromEntries(
      Object.entries(data).filter(([, value]) => value !== undefined)
    );
    return requestJson<Project>(
      `/projects/${encodeURIComponent(projectId)}`,
      { method: 'PATCH' },
      { jsonBody: cleanData }
    );
  },

  async deleteProject(projectId: string): Promise<void> {
    return requestJson<void>(`/projects/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
    });
  },

  async updateMemberRole(
    projectId: string,
    userId: string,
    role: ProjectRole
  ): Promise<{ message: string; member: ProjectMember }> {
    return requestJson<{ message: string; member: ProjectMember }>(
      `/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(userId)}`,
      { method: 'PATCH' },
      { jsonBody: { role } }
    );
  },

  async removeMember(projectId: string, userId: string): Promise<{ message: string }> {
    return requestJson<{ message: string }>(
      `/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(userId)}`,
      { method: 'DELETE' }
    );
  },
};
