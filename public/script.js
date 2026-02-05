// API Base URL
const API_URL = 'http://localhost:8000/api';

// DOM Elements
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const forgotForm = document.getElementById('forgotForm');
const toast = document.getElementById('toast');

// Switch between forms
function switchForms(formType) {
  // Hide all forms
  document.querySelectorAll('.form').forEach(form => {
    form.classList.remove('active');
  });

  // Show selected form
  if (formType === 'login') {
    document.getElementById('loginForm').classList.add('active');
  } else if (formType === 'signup') {
    document.getElementById('signupForm').classList.add('active');
  } else if (formType === 'forgot') {
    document.getElementById('forgotForm').classList.add('active');
  }
}

// Show toast notification
function showToast(message, type = 'success') {
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Set loading state on button
function setButtonLoading(button, isLoading) {
  if (isLoading) {
    button.disabled = true;
    button.classList.add('loading');
  } else {
    button.disabled = false;
    button.classList.remove('loading');
  }
}

// Login Handler
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const button = loginForm.querySelector('.btn-login');

  setButtonLoading(button, true);

  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Login failed');
    }

    // Save tokens
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('user', JSON.stringify(data.user));

    showToast('Login successful! Redirecting...', 'success');

    // Redirect based on role
    setTimeout(() => {
      const role = data.user.role;
      if (role === 'customer') {
        window.location.href = '/dashboard.html';
      } else if (role === 'partner') {
        window.location.href = '/partner-dashboard.html';
      } else if (role === 'bunk_owner') {
        window.location.href = '/owner-dashboard.html';
      } else if (role === 'admin') {
        window.location.href = '/admin-dashboard.html';
      }
    }, 1500);
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    setButtonLoading(button, false);
  }
});

// Signup Handler
signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const firstName = document.getElementById('signupFirstName').value;
  const lastName = document.getElementById('signupLastName').value;
  const email = document.getElementById('signupEmail').value;
  const phone = document.getElementById('signupPhone').value;
  const password = document.getElementById('signupPassword').value;
  const role = document.getElementById('signupRole').value;
  const button = signupForm.querySelector('.btn-signup');

  setButtonLoading(button, true);

  try {
    const response = await fetch(`${API_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        firstName,
        lastName,
        email,
        phone,
        password,
        role,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Signup failed');
    }

    showToast('Account created successfully! Logging in...', 'success');

    // Auto-login after signup
    setTimeout(() => {
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      localStorage.setItem('user', JSON.stringify(data.user));

      const role = data.user.role;
      if (role === 'customer') {
        window.location.href = '/dashboard.html';
      } else if (role === 'partner') {
        window.location.href = '/partner-dashboard.html';
      } else if (role === 'bunk_owner') {
        window.location.href = '/owner-dashboard.html';
      } else if (role === 'admin') {
        window.location.href = '/admin-dashboard.html';
      }
    }, 1500);
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    setButtonLoading(button, false);
  }
});

// Forgot Password Handler
document.getElementById('forgotPasswordLink').addEventListener('click', (e) => {
  e.preventDefault();
  switchForms('forgot');
});

forgotForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('forgotEmail').value;
  const button = forgotForm.querySelector('.btn-forgot');

  setButtonLoading(button, true);

  try {
    const response = await fetch(`${API_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }

    showToast('Reset link sent to your email!', 'success');
    forgotForm.reset();

    // Switch back to login after 2 seconds
    setTimeout(() => {
      switchForms('login');
    }, 2000);
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    setButtonLoading(button, false);
  }
});

// Check if user is already logged in
window.addEventListener('load', () => {
  const accessToken = localStorage.getItem('accessToken');
  if (accessToken) {
    const user = JSON.parse(localStorage.getItem('user'));
    const role = user?.role;

    if (role === 'customer') {
      window.location.href = '/dashboard.html';
    } else if (role === 'partner') {
      window.location.href = '/partner-dashboard.html';
    } else if (role === 'bunk_owner') {
      window.location.href = '/owner-dashboard.html';
    } else if (role === 'admin') {
      window.location.href = '/admin-dashboard.html';
    }
  }
});
