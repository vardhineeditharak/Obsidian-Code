import type { VersionCheckpoint } from '../lib/types';
import { requestJson } from './httpClient';

export const versionsApi = {
  async getVersions(projectId: string): Promise<VersionCheckpoint[]> {
    return requestJson<VersionCheckpoint[]>(
      `/projects/${encodeURIComponent(projectId)}/versions`
    );
  },

  async createVersion(
    projectId: string,
    name: string,
    note?: string,
    files?: { fileId: string; fileName: string; content: string }[],
    type?: 'auto' | 'manual',
    trigger?: string
  ): Promise<VersionCheckpoint> {
    return requestJson<VersionCheckpoint>(
      `/projects/${encodeURIComponent(projectId)}/versions`,
      { method: 'POST' },
      { jsonBody: { name, note, files, type, trigger } }
    );
  },

  async restoreVersion(versionId: string): Promise<VersionCheckpoint> {
    return requestJson<VersionCheckpoint>(
      `/versions/${encodeURIComponent(versionId)}/restore`,
      { method: 'POST' }
    );
  },
};
