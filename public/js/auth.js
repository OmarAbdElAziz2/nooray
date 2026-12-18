/* Login / register page. */
(function () {
  const N = window.Nooray;
  N.renderHeader('');
  N.renderFooter();

  const $ = (s) => document.querySelector(s);
  const go = (user) => {
    location.href = user && user.role === 'admin' ? 'admin.html' : 'account.html';
  };

  const existing = N.currentUser();
  if (existing) go(existing);

  function setTab(which) {
    const isLogin = which === 'login';
    $('#tab-login').classList.toggle('active', isLogin);
    $('#tab-register').classList.toggle('active', !isLogin);
    $('#login-form').classList.toggle('hidden', !isLogin);
    $('#register-form').classList.toggle('hidden', isLogin);
    $('#auth-title').textContent = isLogin ? 'ورود به حساب' : 'ساخت حساب جدید';
  }

  $('#tab-login').addEventListener('click', () => setTab('login'));
  $('#tab-register').addEventListener('click', () => setTab('register'));

  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    try {
      const res = await N.api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: $('#login-email').value,
          password: $('#login-password').value,
        }),
      });
      N.setSession(res);
      N.toast(`خوش آمدید ${res.user.name}`, 'ok');
      setTimeout(() => go(res.user), 400);
    } catch (err) {
      N.toast(err.message, 'err');
      btn.disabled = false;
    }
  });

  $('#register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    try {
      const res = await N.api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: $('#reg-name').value,
          email: $('#reg-email').value,
          phone: $('#reg-phone').value,
          password: $('#reg-password').value,
        }),
      });
      N.setSession(res);
      N.toast('حساب ساخته شد', 'ok');
      setTimeout(() => go(res.user), 400);
    } catch (err) {
      N.toast(err.message, 'err');
      btn.disabled = false;
    }
  });
})();
