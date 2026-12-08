const CONTACT_API_URL = 'https://somone-tech-gear-backend.onrender.com/api/contact';

document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.getElementById('contact-form');

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const nameInput = document.getElementById('contact-name');
      const emailInput = document.getElementById('contact-email');
      const subjectInput = document.getElementById('contact-subject');
      const messageInput = document.getElementById('contact-message');
      const submitBtn = contactForm.querySelector('button[type="submit"]');

      const name = nameInput ? nameInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim() : '';
      const subject = subjectInput ? subjectInput.value.trim() : '';
      const message = messageInput ? messageInput.value.trim() : '';

      if (!name || !email || !subject || !message) return;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.originalText = submitBtn.textContent;
        submitBtn.textContent = 'Envoi en cours...';
      }

      try {
        const response = await fetch(CONTACT_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name, email, subject, message })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || `Erreur HTTP ${response.status}`);
        }

        showContactConfirmation(name, email, () => {
          contactForm.reset();
        });
      } catch (error) {
        console.error("Erreur lors de l'envoi du message de contact :", error);
        alert(`Impossible d'envoyer le message pour le moment : ${error.message}`);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (submitBtn.dataset.originalText) {
            submitBtn.textContent = submitBtn.dataset.originalText;
          }
        }
      }
    });
  }
});

function showContactConfirmation(name, email, onConfirm) {
  const modal = document.getElementById('custom-modal');
  if (!modal) {
    alert(`Merci ${name}, votre message a bien été envoyé !`);
    if (onConfirm) onConfirm();
    return;
  }

  const modalIcon = document.getElementById('modal-icon');
  const modalTitle = document.getElementById('modal-title');
  const modalMessage = document.getElementById('modal-message');
  const cancelBtn = document.getElementById('modal-cancel-btn');
  const confirmBtn = document.getElementById('modal-confirm-btn');

  if (modalIcon) {
    modalIcon.innerHTML = '<i data-lucide="check-circle-2"></i>';
    if (window.lucide) lucide.createIcons();
  }
  if (modalTitle) modalTitle.textContent = 'Message envoyé !';
  if (modalMessage) {
    modalMessage.textContent = `Merci ${name}, nous avons bien reçu votre message. Notre équipe vous répondra très vite à l'adresse ${email}.`;
  }
  if (cancelBtn) cancelBtn.style.display = 'none';

  if (confirmBtn) {
    const newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

    newConfirmBtn.addEventListener('click', () => {
      modal.classList.remove('active');
      if (onConfirm) onConfirm();
    });
  }

  modal.classList.add('active');
}