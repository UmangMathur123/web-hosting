/* ============================================================
   coupon.js — Coupon logic + Checkout Modal
   ============================================================ */
import { openModal, closeModal, closeAllModals, initOTP, showToast, launchConfetti } from './modal.js'
import { API_URL } from './config.js';

// ─── Plan Data ───────────────────────────────────────────────
export const plans = {
  basic:   { name: 'Basic',   price: 1499, coupon: { code: 'UMANG001', finalPrice: 1349 } },
  premium: { name: 'Premium', price: 2140, coupon: { code: 'UMANG001', finalPrice: 1730 } },
  advance: { name: 'Advance', price: 3900, coupon: { code: 'UMANG001', finalPrice: 3400 } },
}

let currentPlan   = null
let couponApplied = false
let couponCode    = ''

// ─── Coupon UI ────────────────────────────────────────────────
export function initCoupon() {
  const input   = document.getElementById('couponInput')
  const applyBtn = document.getElementById('applyCouponBtn')
  const msg     = document.getElementById('couponMsg')
  if (!input || !applyBtn) return

  applyBtn.addEventListener('click', () => {
    const code = input.value.trim().toUpperCase()
    if (code === 'UMANG001' || code === 'WEBHOSTING001') {
      couponApplied = true
      couponCode    = code
      applyPrices()
      if (msg) {
        msg.innerHTML = '💎 <strong>VIP Offer Applied!</strong> Prices updated below.'
        msg.style.color = '#D4AF37'
        msg.style.textShadow = '0 0 10px rgba(212,175,55,0.4)'
      }
      applyBtn.innerHTML = '💎 VIP Applied'
      applyBtn.style.background = 'linear-gradient(135deg, #D4AF37, #AA771C)'
      applyBtn.style.color = '#000'
      applyBtn.style.boxShadow = '0 4px 15px rgba(212,175,55,0.4)'
      applyBtn.style.border = 'none'
      input.disabled = true
      applyBtn.disabled = true
    } else if (code === '') {
      if (msg) { msg.textContent = 'Please enter a coupon code.'; msg.style.color = '#E4232C' }
    } else {
      if (msg) { msg.textContent = '❌ Invalid coupon code.'; msg.style.color = '#E4232C' }
    }
  })

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') applyBtn.click()
  })
}

function applyPrices() {
  Object.entries(plans).forEach(([key, plan]) => {
    const priceEl    = document.getElementById(`price-${key}`)
    const origEl     = document.getElementById(`orig-${key}`)
    const discountEl = document.getElementById(`discount-${key}`)
    if (!priceEl) return

    if (couponApplied) {
      let currentFinalPrice = plan.coupon.finalPrice
      if (couponCode === 'WEBHOSTING001') {
        currentFinalPrice = plan.price - 200
      }

      priceEl.style.display    = 'none'
      if (origEl) {
        origEl.style.display   = 'inline'
        origEl.textContent     = `₹${plan.price.toLocaleString('en-IN')}`
      }
      if (discountEl) {
        discountEl.style.display = 'inline'
        discountEl.textContent   = `₹${currentFinalPrice.toLocaleString('en-IN')}`
        discountEl.style.color   = '#D4AF37'
        discountEl.style.textShadow = '0 0 10px rgba(212,175,55,0.3)'
      }
      const saveEl = document.getElementById(`save-${key}`)
      if (saveEl) {
        saveEl.style.display = 'inline'
        saveEl.textContent   = `Save ₹${(plan.price - currentFinalPrice).toLocaleString('en-IN')}`
        saveEl.style.background = 'linear-gradient(135deg, rgba(212,175,55,0.15), rgba(170,119,28,0.15))'
        saveEl.style.color = '#D4AF37'
        saveEl.style.border = '1px solid rgba(212,175,55,0.3)'
      }
    } else {
      priceEl.style.display     = 'inline'
      if (origEl)     origEl.style.display     = 'none'
      if (discountEl) discountEl.style.display  = 'none'
      const saveEl = document.getElementById(`save-${key}`)
      if (saveEl) saveEl.style.display = 'none'
    }
  })
}

// ─── Choose Plan → Open Checkout ─────────────────────────────
export function choosePlan(planKey) {
  if (localStorage.getItem('isLoggedIn') !== 'true') {
    // User not logged in. Save intent and show auth modal.
    localStorage.setItem('pendingPlan', planKey)
    openModal('authModal')
    return
  }
  // If logged in, proceed to checkout
  currentPlan = plans[planKey]
  populateCheckout()
  openModal('checkoutModal')
  showStep('checkoutStep1')
}

// Function to resume checkout after successful login
export function resumePendingCheckout() {
  const pending = localStorage.getItem('pendingPlan')
  if (pending && plans[pending]) {
    localStorage.removeItem('pendingPlan')
    choosePlan(pending)
    return true
  }
  return false
}

function populateCheckout() {
  if (!currentPlan) return
  const nameEl    = document.getElementById('summaryPlanName')
  const priceEl   = document.getElementById('summaryPrice')
  const couponEl  = document.getElementById('summaryCoupon')
  if (nameEl)   nameEl.textContent  = currentPlan.name + ' Plan'
  
  let finalP = currentPlan.price
  if (couponApplied) {
    if (couponCode === 'WEBHOSTING001') {
      finalP = currentPlan.price - 200
    } else {
      finalP = currentPlan.coupon.finalPrice
    }
  }

  if (priceEl)  priceEl.textContent  = `₹${finalP.toLocaleString('en-IN')}`
  
  if (couponEl) {
    if (couponApplied) {
      if (couponCode === 'WEBHOSTING001') {
        couponEl.innerHTML = `💎 VIP Coupon ${couponCode} applied!`
        couponEl.style.color = '#D4AF37'
      } else {
        couponEl.textContent = `Coupon ${couponCode} applied ✓`
        couponEl.style.color = '#16a34a'
      }
    } else {
      couponEl.textContent = ''
    }
  }
}

function showStep(id) {
  document.querySelectorAll('.checkout-step').forEach(s => s.style.display = 'none')
  const el = document.getElementById(id)
  if (el) el.style.display = 'block'
}

// ─── Checkout Form Submit → Payment ──────────────────────────────
export function initCheckout() {
  const form = document.getElementById('checkoutForm')
  if (!form) return

  form.addEventListener('submit', e => {
    e.preventDefault()
    // Slide to Payment step
    showStep('checkoutStepPayment')
  })

  const confirmQr = document.getElementById('confirmQrPayment')

  if (confirmQr) {
    confirmQr.addEventListener('click', async () => {
      if (typeof currentPlan === 'undefined' || !currentPlan) return;
      
      const userId = localStorage.getItem('userId');
      if (!userId) {
        alert('Please log in first to purchase a plan!');
        return;
      }
      
      const btn = confirmQr;
      const oldText = btn.innerHTML;
      btn.innerHTML = 'Sending... ⏳';
      btn.disabled = true;
      
      try {
        const res = await fetch(`${API_URL}/plans/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userId,
            planName: currentPlan.name,
            price: currentPlan.price
          })
        });
        
        const data = await res.json();
        if (data.success) {
          // Local fallback for immediate UI feedback
          localStorage.setItem('planStatus', 'pending');
          localStorage.setItem('myPlan', JSON.stringify(currentPlan));
          showStep('checkoutStep3');
        } else {
          alert(data.error || 'Failed to submit payment request.');
        }
      } catch (err) {
        alert('Server error. Is the Node.js backend running?');
      } finally {
        btn.innerHTML = oldText;
        btn.disabled = false;
      }
    });
  }
}

// Expose globally for HTML onclick
window.choosePlan = choosePlan
window.closeCheckout = () => closeModal('checkoutModal')
