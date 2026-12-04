import type { ProjectFile } from '../lib/types';
import { requestJson } from './httpClient';

export const filesApi = {
  async getProjectFiles(projectId: string): Promise<ProjectFile[]> {
    return requestJson<ProjectFile[]>(`/projects/${encodeURIComponent(projectId)}/files`);
  },

  async createFile(
    projectId: string,
    name: string,
    isFolder: boolean = false,
    parentId?: string | null,
    content: string = ''
  ): Promise<ProjectFile> {
    return requestJson<ProjectFile>(
      `/projects/${encodeURIComponent(projectId)}/files`,
      { method: 'POST' },
      { jsonBody: { name, isFolder, parentId, content } }
    );
  },

  async updateFile(fileId: string, data: Partial<ProjectFile>): Promise<ProjectFile> {
    return requestJson<ProjectFile>(
      `/files/${encodeURIComponent(fileId)}`,
      { method: 'PATCH' },
      { jsonBody: data }
    );
  },

  async deleteFile(fileId: string): Promise<void> {
    return requestJson<void>(`/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
    });
  },
};
