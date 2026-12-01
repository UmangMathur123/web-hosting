/* ============================================================
   chatbot.js — AI Support Chatbot UI and Logic Engine
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  // Inject HTML
  const widgetHTML = `
    <div id="chatbot-widget">
      <div id="chatbot-toggle">💬</div>
      <div id="chatbot-window">
        <div id="chatbot-header">
          Support Assistant
          <button id="chatbot-close">✕</button>
        </div>
        <div id="chatbot-messages">
          <div class="chat-msg bot">Hi! I'm your AI assistant. How can I help you with our hosting plans today?</div>
        </div>
        <form id="chatbot-input-area">
          <input type="text" id="chatbot-input" placeholder="Type a message..." autocomplete="off"/>
          <button type="submit" id="chatbot-send">➤</button>
        </form>
      </div>
    </div>
  `
  document.body.insertAdjacentHTML('beforeend', widgetHTML)

  const toggleBtn = document.getElementById('chatbot-toggle')
  const closeBtn = document.getElementById('chatbot-close')
  const chatWindow = document.getElementById('chatbot-window')
  const form = document.getElementById('chatbot-input-area')
  const input = document.getElementById('chatbot-input')
  const messagesContainer = document.getElementById('chatbot-messages')

  // UI Toggles
  toggleBtn.addEventListener('click', () => {
    chatWindow.classList.add('open')
    input.focus()
  })
  closeBtn.addEventListener('click', () => {
    chatWindow.classList.remove('open')
  })

  // Logic Engine
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const text = input.value.trim()
    if (!text) return

    appendMessage(text, 'user')
    input.value = ''

    // Simulate thinking delay
    setTimeout(() => {
      const response = generateResponse(text.toLowerCase())
      appendMessage(response, 'bot')
    }, 600)
  })

  function appendMessage(text, sender) {
    const msg = document.createElement('div')
    msg.className = `chat-msg ${sender}`
    msg.innerHTML = text
    messagesContainer.appendChild(msg)
    messagesContainer.scrollTop = messagesContainer.scrollHeight
  }

  function generateResponse(query) {
    // Basic plan
    if (query.includes('basic')) {
      return "The <strong>Basic plan</strong> is ₹1,499 for 2 years. It includes 1 Core Service Package, Standard Support, 50 GB NVMe Storage, and a Free SSL Certificate. It's great for starting out!"
    }
    // Premium plan
    else if (query.includes('premium')) {
      return "The <strong>Premium plan</strong> (our most popular!) is ₹2,140 for 2 years. It includes everything in Basic, plus Priority 24/7 Support, 200 GB NVMe Storage, Wildcard SSL + CDN, and Priority Queue Access."
    }
    // Advance plan
    else if (query.includes('advance')) {
      return "The <strong>Advance plan</strong> is ₹3,900 for 2 years. It gives you Unlimited NVMe Storage, a Dedicated Account Manager, White-glove Onboarding, and a Custom SLA Agreement for enterprise needs."
    }
    // Pricing
    else if (query.includes('price') || query.includes('cost') || query.includes('pricing') || query.includes('how much')) {
      return "Our 2-year access plans are: Basic (₹1,499), Premium (₹2,140), and Advance (₹3,900)."
    }
    // Storage
    else if (query.includes('storage') || query.includes('space') || query.includes('nvme')) {
      return "We offer NVMe storage for blazing fast speeds! Basic gets 50 GB, Premium gets 200 GB, and Advance gets Unlimited storage."
    }
    // SSL / Security
    else if (query.includes('ssl') || query.includes('security') || query.includes('https')) {
      return "All plans include Free SSL Certificates. The Premium and Advance plans upgrade this to a Wildcard SSL along with a global CDN for faster loading worldwide."
    }
    // General website
    else if (query.includes('website') || query.includes('host') || query.includes('domain')) {
      return "We provide lightning-fast web hosting optimized for any website. You can view our full feature list on the Services page."
    }
    // Default fallback
    else {
      return "Sorry, I don't know the answer to that. Please contact our Admin through the <a href='contact.html' style='color:#E4232C;font-weight:bold;'>Contact Us</a> page for further queries."
    }
  }
})
