/* ============================================================
   modal.js — Login / Signup / OTP / Checkout Modals
   ============================================================ */

// ─── OTP System ───────────────────────────────────────────────
export function initOTP(containerId, onSuccess) {
  const container = document.getElementById(containerId)
  if (!container) return
  const boxes   = container.querySelectorAll('.otp-box')
  const digits  = container.querySelectorAll('.otp-digit')
  const inputs  = container.querySelectorAll('.otp-hidden-input')
  const values  = new Array(6).fill('')

  // Random digit reel animation
  function spinBox(idx, realDigit) {
    const digit = digits[idx]
    digit.classList.add('flipping')
    let count = 0
    const interval = setInterval(() => {
      digit.textContent = Math.floor(Math.random() * 10)
      count++
      if (count >= 8) {
        clearInterval(interval)
        digit.textContent = realDigit
        values[idx] = realDigit
        digit.classList.remove('flipping')
        digit.classList.add('filled')
        checkComplete()
      }
    }, 50)
  }

  function checkComplete() {
    const code = values.join('')
    const verifyBtn = document.getElementById('otpVerifyBtn')
    if (code.length === 6 && values.every(v => v !== '')) {
      if (verifyBtn) {
        verifyBtn.disabled = false
        verifyBtn.style.opacity = '1'
        verifyBtn.style.cursor = 'pointer'
        verifyBtn.style.animation = 'pulse 1.5s ease-in-out infinite'
      }
    } else {
      if (verifyBtn) {
        verifyBtn.disabled = true
        verifyBtn.style.opacity = '0.5'
        verifyBtn.style.cursor = 'not-allowed'
        verifyBtn.style.animation = 'none'
      }
    }
  }

  // Hidden inputs for real keyboard input
  inputs.forEach((input, i) => {
    input.addEventListener('input', e => {
      const val = e.target.value.replace(/\D/g, '').slice(-1)
      e.target.value = ''
      if (!val) return
      spinBox(i, val)
      if (i < 5) inputs[i + 1]?.focus()
    })
    input.addEventListener('keydown', e => {
      if (e.key === 'Backspace') {
        values[i] = ''
        digits[i].textContent = ''
        digits[i].classList.remove('filled')
        const verifyBtn = document.getElementById('otpVerifyBtn')
        if (verifyBtn) verifyBtn.disabled = true
        if (i > 0) inputs[i - 1]?.focus()
      }
    })
  })

  // Click digit box to focus its hidden input
  digits.forEach((d, i) => {
    d.addEventListener('click', () => inputs[i]?.focus())
  })

  // Verify button
  const verifyBtn = document.getElementById('otpVerifyBtn')
  if (verifyBtn) {
    verifyBtn.addEventListener('click', async () => {
      if (verifyBtn.disabled) return
      
      const code = values.join('')
      verifyBtn.textContent = 'Verifying...'
      verifyBtn.disabled = true
      
      try {
        // onSuccess is now an async function that throws if invalid
        await onSuccess(code)
        successAnimation(digits, () => {})
      } catch (err) {
        showToast(err.message || 'Invalid OTP', 'error')
        // Reset boxes
        values.fill('')
        digits.forEach((d, i) => {
          d.textContent = ''
          d.classList.remove('filled')
          inputs[i].value = ''
        })
        inputs[0]?.focus()
      } finally {
        verifyBtn.textContent = 'Verify & Continue →'
        checkComplete()
      }
    })
  }

  // Resend countdown
  startResendCountdown(containerId)
}

function successAnimation(digits, callback) {
  digits.forEach((d, i) => {
    setTimeout(() => {
      d.classList.remove('filled')
      d.classList.add('success')
      d.textContent = '✓'
    }, i * 80)
  })
  setTimeout(() => {
    launchConfetti()
    setTimeout(callback, 800)
  }, digits.length * 80 + 200)
}

function startResendCountdown(containerId) {
  const resendBtn = document.getElementById('resendOtpBtn')
  const timer     = document.getElementById('resendTimer')
  if (!resendBtn || !timer) return
  let seconds = 30
  resendBtn.disabled = true
  const interval = setInterval(() => {
    seconds--
    timer.textContent = `(${seconds}s)`
    if (seconds <= 0) {
      clearInterval(interval)
      resendBtn.disabled = false
      timer.textContent = ''
    }
  }, 1000)
  resendBtn.addEventListener('click', () => {
    if (resendBtn.disabled) return
    seconds = 30
    resendBtn.disabled = true
    timer.textContent = `(30s)`
    const interval2 = setInterval(() => {
      seconds--
      timer.textContent = `(${seconds}s)`
      if (seconds <= 0) { clearInterval(interval2); resendBtn.disabled = false; timer.textContent = '' }
    }, 1000)
    // Show resent toast
    showToast('OTP resent successfully!', 'success')
  })
}

// ─── Confetti ─────────────────────────────────────────────────
function launchConfetti() {
  const colors = ['#E4232C','#FF7A00','#FF3B30','#FFD700','#fff']
  for (let i = 0; i < 80; i++) {
    const piece = document.createElement('div')
    piece.className = 'confetti-piece'
    piece.style.cssText = `
      left: ${Math.random() * 100}vw;
      top: -10px;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
      width: ${6 + Math.random() * 6}px;
      height: ${6 + Math.random() * 6}px;
      animation-duration: ${1.5 + Math.random() * 2}s;
      animation-delay: ${Math.random() * 0.5}s;
    `
    document.body.appendChild(piece)
    setTimeout(() => piece.remove(), 4000)
  }
}

// ─── Toast ───────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  const toast = document.createElement('div')
  toast.style.cssText = `
    position:fixed;bottom:2rem;right:2rem;z-index:9999;
    padding:1rem 1.5rem;border-radius:0.75rem;
    background:${type === 'success' ? '#16a34a' : '#E4232C'};
    color:white;font-weight:600;font-size:0.9rem;
    box-shadow:0 8px 24px rgba(0,0,0,0.15);
    transform:translateY(20px);opacity:0;
    transition:all 0.3s ease;
  `
  toast.textContent = msg
  document.body.appendChild(toast)
  requestAnimationFrame(() => { toast.style.transform = 'translateY(0)'; toast.style.opacity = '1' })
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 400) }, 3000)
}

// ─── Modal System ─────────────────────────────────────────────
export function openModal(id) {
  const overlay = document.getElementById(id)
  if (overlay) { overlay.classList.add('open'); document.body.style.overflow = 'hidden' }
}
export function closeModal(id) {
  const overlay = document.getElementById(id)
  if (overlay) { overlay.classList.remove('open'); document.body.style.overflow = '' }
}
export function closeAllModals() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'))
  document.body.style.overflow = ''
}

// Click outside to close
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) closeAllModals()
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeAllModals()
})

// ─── Auth Modal Tabs ─────────────────────────────────────────
import { API_URL } from './config.js';

export function initAuthModal() {
  const tabs = document.querySelectorAll('.auth-tab')
  const panels = document.querySelectorAll('.auth-panel')
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'))
      panels.forEach(p => { p.style.display = 'none' })
      tab.classList.add('active')
      const target = tab.dataset.tab
      const panel = document.getElementById(target)
      if (panel) panel.style.display = 'block'
    })
  })
  // Show login by default
  panels.forEach(p => { p.style.display = 'none' })
  const firstPanel = document.getElementById('loginPanel')
  if (firstPanel) firstPanel.style.display = 'block'

  // Real API Logic for Login & Signup
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const otpPanel = document.getElementById('otpPanel');
  
  let tempSignupData = null; // Store user data while waiting for OTP

  async function handleAuth(form, isLogin) {
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      const origText = btn ? btn.textContent : 'Submit';
      if (btn) { btn.textContent = isLogin ? 'Logging in... ⏳' : 'Creating account... ⏳'; btn.disabled = true; }
      
      // Show note for first-time (server may be waking up)
      let slowTimer = setTimeout(() => {
        if (btn && btn.disabled) btn.textContent = 'Server waking up, please wait...';
      }, 5000);
      
      try {
        const payload = {};
        const inputs = form.querySelectorAll('input');
        
        if (isLogin) {
          payload.email = inputs[0].value;
          payload.password = inputs[1].value;
          
          // --- Standard Login Flow ---
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 60000); // 60s timeout
          const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal
          });
          clearTimeout(timeout);
          const data = await res.json();
          if (data.success) {
            loginUser(data.user);
          } else {
            alert(data.error || 'Authentication failed');
          }
        } else {
          // --- DIRECT SIGNUP (NO OTP) ---
          payload.name = inputs[0].value;
          payload.email = inputs[1].value;
          payload.phone = inputs[2].value;
          payload.password = inputs[3].value; // 0=name, 1=email, 2=phone, 3=password
          
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 60000);
          const finalRes = await fetch(`${API_URL}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal
          });
          clearTimeout(timeout);
          const finalData = await finalRes.json();
          
          if (finalData.success) {
            // Populate success panel for screenshot
            const sName = document.getElementById('successName');
            const sEmail = document.getElementById('successEmail');
            const sPhone = document.getElementById('successPhone');
            const sPass = document.getElementById('successPass');
            
            if (sName) sName.textContent = payload.name;
            if (sEmail) sEmail.textContent = payload.email;
            if (sPhone) sPhone.textContent = payload.phone;
            if (sPass) sPass.textContent = payload.password;
            
            document.getElementById('signupPanel').style.display = 'none';
            const authSuccess = document.getElementById('authSuccess');
            if (authSuccess) {
              authSuccess.style.display = 'block';
              const continueBtn = document.getElementById('authSuccessContinue');
              if (continueBtn) {
                continueBtn.onclick = () => loginUser(finalData.user);
              } else {
                setTimeout(() => loginUser(finalData.user), 5000);
              }
            } else {
              loginUser(finalData.user);
            }
          } else {
            alert(finalData.error || 'Failed to create account');
          }
        }
      } catch (err) {
        if (err.name === 'AbortError') {
          alert('Connection timed out. The server may be waking up — please try again in 30 seconds.');
        } else {
          alert('Server error. Please try again in a moment.');
        }
      } finally {
        clearTimeout(slowTimer);
        if (btn) { btn.textContent = origText; btn.disabled = false; }
      }
    });
  }

  handleAuth(loginForm, true);
  handleAuth(signupForm, false);
}

// Helper to get OTP from UI
function getOtpCode(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return '';
  const inputs = container.querySelectorAll('.otp-hidden-input');
  let code = '';
  inputs.forEach(input => code += input.value);
  // Wait, in modal.js values are stored in digit elements textContent or array.
  // Actually, let's grab it from the DOM.
  const digits = container.querySelectorAll('.otp-digit');
  code = '';
  digits.forEach(d => code += d.textContent);
  return code;
}

async function loginUser(user) {
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('userId', user.id);
  localStorage.setItem('userName', user.name);
  closeAllModals();
  const redirect = localStorage.getItem('redirectAfterAuth');
  if (redirect) {
    localStorage.removeItem('redirectAfterAuth');
    window.location.href = redirect;
    return;
  }

  const { resumePendingCheckout } = await import('./coupon.js').catch(() => ({}));
  if (resumePendingCheckout && resumePendingCheckout()) {
    showToast('Success! Resuming checkout...', 'success');
  } else {
    window.location.href = 'dashboard.html';
  }
}

// ─── OTP HTML Generator ───────────────────────────────────────
export function otpHTML(id) {
  return `
  <div class="otp-container" id="${id}">
    ${[0,1,2,3,4,5].map(i => `
    <div class="otp-box" id="box${i}">
      <div class="otp-digit" id="digit${i}"></div>
      <input class="otp-hidden-input" type="text" inputmode="numeric" maxlength="1" autocomplete="one-time-code"/>
    </div>`).join('')}
  </div>
  `
}

export { showToast, launchConfetti }
