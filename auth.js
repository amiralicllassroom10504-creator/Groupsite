(() => {
  const overlay = document.getElementById('authOverlay');
  if (!overlay) return;

  const title = document.getElementById('authTitle');
  const tabs = [...overlay.querySelectorAll('[data-auth-tab]')];
  const signIn = document.getElementById('signInForm');
  const signUp = document.getElementById('signUpForm');
  const feedback = document.getElementById('authFeedback');
  const tabWrap = overlay.querySelector('.auth-tabs');
  const switchCopy = overlay.querySelector('[data-auth-switch-copy]');
  const switchButton = overlay.querySelector('[data-auth-switch]');
  let activeMode = 'signin';
  let lastFocus = null;

  function setMode(mode) {
    activeMode = mode;
    const signup = mode === 'signup';
    signIn.hidden = signup;
    signUp.hidden = !signup;
    tabWrap.classList.toggle('signup', signup);
    tabs.forEach(tab => {
      const active = tab.dataset.authTab === mode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    title.textContent = signup ? 'Create Account' : 'Welcome Back';
    overlay.querySelector('.auth-subtitle').textContent = signup
      ? 'Join the NEURA community and follow the signal'
      : 'Enter your details to access your account';
    switchCopy.textContent = signup ? 'Already have an account?' : 'New to NEURA?';
    switchButton.textContent = signup ? 'Sign in' : 'Create an account';
    feedback.textContent = '';
  }

  function open(mode = 'signin') {
    lastFocus = document.activeElement;
    setMode(mode);
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('auth-is-open');
    window.setTimeout(() => {
      const first = (mode === 'signup' ? signUp : signIn).querySelector('input');
      first?.focus();
    }, 120);
  }

  function close() {
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('auth-is-open');
    lastFocus?.focus?.();
  }

  document.querySelectorAll('[data-auth-open]').forEach(button => {
    button.addEventListener('click', () => open(button.dataset.authOpen));
  });
  overlay.querySelectorAll('[data-auth-close]').forEach(button => button.addEventListener('click', close));
  tabs.forEach(tab => tab.addEventListener('click', () => setMode(tab.dataset.authTab)));
  switchButton.addEventListener('click', () => setMode(activeMode === 'signin' ? 'signup' : 'signin'));

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && overlay.classList.contains('is-open')) close();
  });

  overlay.querySelectorAll('.password-toggle').forEach(button => {
    button.addEventListener('click', () => {
      const input = button.parentElement.querySelector('input');
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      button.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
      button.textContent = reveal ? '◎' : '◉';
    });
  });

  overlay.querySelector('[data-auth-forgot]').addEventListener('click', event => {
    event.preventDefault();
    feedback.textContent = 'Password recovery needs an email delivery service connection.';
  });

  overlay.querySelectorAll('[data-auth-provider]').forEach(button => {
    button.addEventListener('click', () => {
      feedback.textContent = `${button.dataset.authProvider} sign-in needs OAuth credentials and a backend connection.`;
    });
  });

  function validateForm(form) {
    if (!form.reportValidity()) return false;
    if (form === signUp) {
      const password = form.elements.password.value;
      const confirmation = form.elements.confirmPassword.value;
      if (password !== confirmation) {
        feedback.textContent = 'Your passwords do not match.';
        form.elements.confirmPassword.focus();
        return false;
      }
    }
    return true;
  }

  signIn.addEventListener('submit', event => {
    event.preventDefault();
    if (!validateForm(signIn)) return;
    feedback.textContent = 'The sign-in interface is ready. Connect your authentication backend to verify accounts.';
  });

  signUp.addEventListener('submit', event => {
    event.preventDefault();
    if (!validateForm(signUp)) return;
    feedback.textContent = 'The sign-up interface is ready. Connect your authentication backend to create accounts.';
  });

  // Header entry point can open either tab with data-auth-open="signup".
  window.NEURAAuth = { open, close, setMode };
})();
