import type { ExecutionResult } from '../lib/types';
import { requestJson } from './httpClient';

export interface RuntimeStatus {
  language: string;
  available: boolean;
  version?: string;
  hint?: string;
}

export const executionApi = {
  async executeCode(
    code: string,
    language: string,
    fileName?: string
  ): Promise<ExecutionResult> {
    return requestJson<ExecutionResult>(
      '/execute',
      { method: 'POST' },
      { jsonBody: { code, language, fileName } }
    );
  },

  async getRuntimes(): Promise<{ runtimes: RuntimeStatus[] }> {
    return requestJson<{ runtimes: RuntimeStatus[] }>('/execute/runtimes');
  },
};
