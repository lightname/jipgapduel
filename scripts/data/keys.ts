import { existsSync } from 'node:fs';
import { secrets } from '../../config';

// 키는 소스에 두지 않는다. 프로젝트 루트 .env(커밋 금지) 또는 환경변수에서만 읽는다.
if (existsSync('.env')) {
  try {
    process.loadEnvFile('.env');
  } catch {
    // .env 형식 오류는 무시하고 환경변수만 사용
  }
}

export function getDataGoKrKey(): string {
  return secrets.dataGoKrKey || process.env.DATA_GO_KR_KEY || process.env.REAL_ESTATE_CERT_KEY || '';
}

export function getKakaoRestKey(): string {
  return process.env.KAKAO_REST_API_KEY || '';
}

export function getVworldKey(): string {
  return secrets.vworldKey || process.env.VWORLD_KEY || '';
}
