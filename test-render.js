const base = 'https://zerotok-n9vf.onrender.com/api';

async function test() {
  console.log('=== ZeroTok Render Test ===\n');

  const reg = await fetch(base + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test', email: 'test50@zerotok.com', password: '123456', confirmPassword: '123456' })
  });
  const regData = await reg.json();
  const token = regData.token;
  console.log('1. Register:', regData.user ? 'OK' : 'FAIL');
  
  const auth = { headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' } };
  const url = 'https://www.tiktok.com/@cs2webradar/video/7665373803337256222';

  const vi = await fetch(base + '/tiktok/video-info', { method: 'POST', ...auth, body: JSON.stringify({ url }) });
  const viData = await vi.json();
  console.log('2. Video Info:', viData.success ? 'OK' : 'FAIL');

  const vs = await fetch(base + '/tiktok/video-stats', { method: 'POST', ...auth, body: JSON.stringify({ url }) });
  const vsData = await vs.json();
  console.log('3. Stats:', vsData.success ? 'likes:' + vsData.likes + ' views:' + vsData.views : 'FAIL');

  const cm = await fetch(base + '/tiktok/comments', { method: 'POST', ...auth, body: JSON.stringify({ url, limit: 5 }) });
  const cmData = await cm.json();
  console.log('4. Comments:', cmData.success ? 'total:' + cmData.total : 'FAIL');

  console.log('\n5. Creating 100 hearts task...');
  const tk = await fetch(base + '/tasks', {
    method: 'POST', ...auth,
    body: JSON.stringify({ videoUrl: url, taskType: 'Up Hearts', limit: 100, provider: 'zefoy', headless: true, autoCaptcha: true })
  });
  const tkData = await tk.json();
  console.log('   Task:', tkData.taskId || tkData.error || 'unknown');

  console.log('\n--- Monitoring for 2 min ---');
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 15000));
    try {
      const lr = await fetch(base + '/logs');
      const logs = await lr.json();
      const latest = logs.slice(-3);
      latest.forEach(l => console.log(`[${l.level}] ${l.message}`));
      const hr = await fetch(base + '/health');
      const h = await hr.json();
      console.log(`   active: ${h.activeTasks}, uptime: ${Math.round(h.uptime)}s`);
    } catch(e) { console.log('   (fetch error, retrying...)') }
  }
  console.log('\n=== Done ===');
}

test().catch(e => console.error(e));
