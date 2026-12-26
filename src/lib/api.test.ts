import type { AxiosAdapter } from 'axios';
import { describe, expect, it } from 'vitest';
import { apiClient } from '@/lib/api';

// 실제로 전송하지 않고, axios가 보내려던 데이터를 그대로 돌려줍니다.
const echoAdapter: AxiosAdapter = async (config) => ({
  data: config.data,
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
});

describe('apiClient', () => {
  it('사진이 담긴 FormData를 JSON으로 바꾸지 않고 보낸다', async () => {
    const form = new FormData();
    form.append('files', new Blob(['image'], { type: 'image/jpeg' }), 'sample.jpg');

    const response = await apiClient.post('/upload', form, { adapter: echoAdapter });

    expect(response.data).toBe(form);
  });

  it('객체는 JSON으로 보낸다', async () => {
    const response = await apiClient.post('/reports', { report_id: 1 }, { adapter: echoAdapter });

    expect(response.config.headers.getContentType()).toContain('application/json');
  });
});
