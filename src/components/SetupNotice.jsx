import { useEffect } from 'react';
import Mascot from './Mascot';
import { hideSplash } from '../lib/splash';

/** .env.local 이 없을 때 흰 화면 대신 보여주는 설정 안내 */
export default function SetupNotice() {
  useEffect(hideSplash, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="card max-w-md animate-rise p-8 text-center">
        <Mascot size={88} mood="wow" className="mx-auto animate-floaty" />
        <h1 className="mt-4 font-serif text-2xl font-bold">Supabase 연결이 필요해요</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          프로젝트 루트에 <code className="rounded bg-subtle px-1.5 py-0.5 text-ink">.env.local</code> 파일을 만들고
          아래 두 값을 채운 뒤 개발 서버를 다시 실행해 주세요.
        </p>
        <pre className="mt-5 overflow-x-auto rounded-lg bg-ink p-4 text-left text-[13px] leading-relaxed text-paper">
{`VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...`}
        </pre>
      </div>
    </main>
  );
}
