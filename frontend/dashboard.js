/* ============================================================
   dashboard.js — Handles dashboard tab logic and file upload simulation
   ============================================================ */

import { showToast } from './modal.js'
import { API_URL } from './config.js';

document.addEventListener('DOMContentLoaded', () => {

  // ─── TAB SWITCHING ──────────────────────────────────────────
  const links = document.querySelectorAll('.sidebar-link')
  const panels = document.querySelectorAll('.dashboard-panel')

  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault()
      const targetId = link.dataset.target
      if (!targetId) return

      // Update links
      links.forEach(l => l.classList.remove('active'))
      link.classList.add('active')

      // Update panels
      panels.forEach(p => p.classList.remove('active'))
      const targetPanel = document.getElementById(targetId)
      if (targetPanel) targetPanel.classList.add('active')
    })
  })

  // ─── PLAN STATE LOGIC ───────────────────────────────────────
  const pendingState = document.getElementById('pendingPlanState');
  const activeState = document.getElementById('activePlanState');
  const rejectedState = document.getElementById('rejectedPlanState');
  
  async function loadUserPlan() {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      if (pendingState) pendingState.style.display = 'none';
      if (rejectedState) rejectedState.style.display = 'none';
      if (activeState) activeState.style.display = 'block';
      return;
    }
    
    try {
      const res = await fetch(`${API_URL}/users/${userId}/plan`);
      const data = await res.json();
      const plan = data.plan;
      
      if (pendingState) pendingState.style.display = 'none';
      if (rejectedState) rejectedState.style.display = 'none';
      if (activeState) activeState.style.display = 'none';
      
      if (plan && plan.status === 'pending') {
        if (pendingState) pendingState.style.display = 'block';
      } else if (plan && plan.status === 'rejected') {
        if (rejectedState) rejectedState.style.display = 'block';
      } else {
        if (activeState) activeState.style.display = 'block';
        
        if (plan && plan.status === 'active') {
          const nameEl = document.getElementById('dashboardPlanName');
          const priceEl = document.getElementById('dashboardPlanPrice');
          if (nameEl) nameEl.textContent = plan.planName + ' Plan';
          if (priceEl) priceEl.innerHTML = `₹${plan.price.toLocaleString('en-IN')}<span style="font-size:1rem;color:#888;">/2 yr</span>`;
        }
      }
    } catch (err) {
      console.error('Error fetching plan:', err);
    }
  }
  
  loadUserPlan();

  // ─── PROFILE AVATAR LOGIC ───────────────────────────────────
  const profileAvatar = document.getElementById('profileAvatar');
  const profilePicInput = document.getElementById('profilePicInput');
  const uploadStatus = document.getElementById('uploadStatus');

  async function loadUserProfile() {
    const userId = localStorage.getItem('userId');
    if (!userId) return;
    
    try {
      const res = await fetch(`${API_URL}/users/${userId}`);
      const data = await res.json();
      if (data.success && data.user) {
        if (data.user.profilePic && profileAvatar) {
          profileAvatar.style.backgroundImage = `url('${data.user.profilePic}')`;
          profileAvatar.textContent = ''; // Clear text initials
        }
      }
    } catch (err) {
      console.error('Error loading profile:', err);
    }
  }
  
  loadUserProfile();

  if (profilePicInput) {
    profilePicInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const userId = localStorage.getItem('userId');
      if (!userId) {
        if (uploadStatus) uploadStatus.textContent = 'Please log in first.';
        return;
      }

      if (uploadStatus) uploadStatus.textContent = 'Uploading to Cloudinary... ⏳';

      const formData = new FormData();
      formData.append('image', file);

      try {
        // Step 1: Upload to Cloudinary
        const uploadRes = await fetch(`${API_URL}/upload-image`, {
          method: 'POST',
          body: formData
        });
        const uploadData = await uploadRes.json();

        if (uploadData.success) {
          // Step 2: Save URL to database
          const saveRes = await fetch(`${API_URL}/users/${userId}/profile-pic`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: uploadData.url })
          });
          const saveData = await saveRes.json();

          if (saveData.success) {
            if (uploadStatus) uploadStatus.textContent = '';
            if (profileAvatar) {
              profileAvatar.style.backgroundImage = `url('${saveData.url}')`;
              profileAvatar.textContent = '';
            }
            showToast('Profile picture uploaded via Cloudinary!', 'success');
          } else {
            if (uploadStatus) uploadStatus.textContent = 'Failed to save URL.';
          }
        } else {
          if (uploadStatus) uploadStatus.textContent = uploadData.error || 'Upload failed.';
        }
      } catch (err) {
        console.error(err);
        if (uploadStatus) uploadStatus.textContent = 'Server error.';
      }
    });
  }

  // ─── PROFILE UPDATE (Mock) ──────────────────────────────────
  const profileForm = document.getElementById('profileForm')
  if (profileForm) {
    profileForm.addEventListener('submit', (e) => {
      e.preventDefault()
      // Simulate saving delay
      const btn = profileForm.querySelector('button[type="submit"]')
      const originalText = btn.textContent
      btn.textContent = 'Saving...'
      btn.disabled = true
      
      setTimeout(() => {
        btn.textContent = originalText
        btn.disabled = false
        showToast('Profile updated successfully!', 'success')
      }, 800)
    })
  }

  // ─── FILE UPLOAD (Mock) ─────────────────────────────────────
  const uploadZone = document.getElementById('uploadZone')
  const fileInput = document.getElementById('websiteZip')
  const uploadBtn = document.getElementById('uploadWebsiteBtn')
  const progressContainer = document.getElementById('uploadProgress')
  const progressBar = document.getElementById('uploadProgressBar')
  const selectedFileName = document.getElementById('selectedFileName')
  const websiteList = document.getElementById('websiteList')
  const currentPlanSites = document.getElementById('currentPlanSites')

  // Mock State
  let uploadedSites = 0
  const maxSites = 5 // Premium plan limit mock

  if (uploadZone && fileInput) {
    // Drag & Drop styles
    uploadZone.addEventListener('dragover', e => {
      e.preventDefault()
      uploadZone.classList.add('dragover')
    })
    uploadZone.addEventListener('dragleave', e => {
      e.preventDefault()
      uploadZone.classList.remove('dragover')
    })
    uploadZone.addEventListener('drop', e => {
      e.preventDefault()
      uploadZone.classList.remove('dragover')
      if (e.dataTransfer.files.length) {
        fileInput.files = e.dataTransfer.files
        handleFileSelect(fileInput.files[0])
      }
    })

    fileInput.addEventListener('change', () => {
      if (fileInput.files.length) {
        handleFileSelect(fileInput.files[0])
      }
    })
  }

  function handleFileSelect(file) {
    if (!file.name.endsWith('.zip')) {
      showToast('Please upload a .zip file only.', 'error')
      fileInput.value = ''
      selectedFileName.textContent = ''
      uploadBtn.disabled = true
      return
    }
    selectedFileName.textContent = `Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`
    uploadBtn.disabled = false
  }

  const uploadForm = document.getElementById('uploadForm')
  if (uploadForm) {
    uploadForm.addEventListener('submit', (e) => {
      e.preventDefault()

      if (uploadedSites >= maxSites) {
        showToast('Plan limit reached! Please upgrade your plan to add more websites.', 'error')
        return
      }

      const webName = document.getElementById('websiteName').value
      const domainName = document.getElementById('domainName').value

      // Start upload simulation
      uploadBtn.disabled = true
      progressContainer.style.display = 'block'
      progressBar.style.width = '0%'

      let progress = 0
      const interval = setInterval(() => {
        progress += Math.random() * 15
        if (progress > 100) progress = 100
        progressBar.style.width = `${progress}%`

        if (progress === 100) {
          clearInterval(interval)
          setTimeout(() => {
            progressContainer.style.display = 'none'
            progressBar.style.width = '0%'
            uploadBtn.disabled = false
            
            // Add to list
            addWebsiteCard(webName, domainName)
            showToast('Website deployed successfully!', 'success')
            
            // Reset form
            uploadForm.reset()
            selectedFileName.textContent = ''
            
            // Update counts
            uploadedSites++
            currentPlanSites.textContent = `${uploadedSites} / ${maxSites} Websites Hosted`

            // Close modal
            document.getElementById('uploadModal').classList.remove('open')
            document.body.style.overflow = ''
          }, 500)
        }
      }, 300)
    })
  }

  function addWebsiteCard(name, domain) {
    const emptyState = document.getElementById('emptyWebsites')
    if (emptyState) emptyState.style.display = 'none'

    const card = document.createElement('div')
    card.className = 'website-card'
    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:1.5rem;">
        <div style="width:50px;height:50px;border-radius:1rem;background:linear-gradient(135deg, rgba(228,35,44,0.1), rgba(255,122,0,0.1));display:flex;align-items:center;justify-content:center;font-size:1.5rem;">🌐</div>
        <div>
          <div style="font-weight:700;font-size:1.1rem;color:#1A1A1A;">${name}</div>
          <a href="https://${domain}" target="_blank" style="color:#666;font-size:0.9rem;text-decoration:none;display:flex;align-items:center;gap:0.4rem;">${domain} <span>↗</span></a>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:1.5rem;">
        <div class="status-badge">Active & Online</div>
        <button class="btn-ghost" style="padding:0.5rem 1rem;">Manage</button>
      </div>
    `
    websiteList.appendChild(card)
  }

  // ─── WALLET WITHDRAWAL (Mock) ───────────────────────────────
  const withdrawForm = document.getElementById('withdrawForm')
  const walletBalance = document.getElementById('walletBalance')

  if (withdrawForm) {
    withdrawForm.addEventListener('submit', (e) => {
      e.preventDefault()

      const btn = withdrawForm.querySelector('button[type="submit"]')
      const originalText = btn.innerHTML
      
      if (walletBalance.textContent === '₹0') {
        showToast('Insufficient balance!', 'error')
        return
      }

      btn.innerHTML = 'Processing... ⏳'
      btn.disabled = true
      btn.style.opacity = '0.7'

      setTimeout(() => {
        btn.innerHTML = 'Withdrawal Successful! ✅'
        btn.style.background = '#16a34a'
        btn.style.color = 'white'
        
        walletBalance.textContent = '₹0'
        showToast('Funds transferred to your UPI ID.', 'success')
        
        setTimeout(() => {
          btn.innerHTML = originalText
          btn.style.background = 'linear-gradient(135deg,#D4AF37,#AA771C)'
          btn.style.color = 'black'
          btn.disabled = false
          btn.style.opacity = '1'
          withdrawForm.reset()
        }, 3000)
      }, 1500)
    })
  }

})
