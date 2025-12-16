// Конфигурация API
const API_BASE_URL = 'http://localhost:8000';

// Глобальные переменные
let accessToken = localStorage.getItem('access_token') || null;
let currentUser = null;
let currentChatId = null;

// DOM элементы
const authContainer = document.getElementById('auth-container');
const chatContainer = document.getElementById('chat-container');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const showRegisterLink = document.getElementById('show-register');
const showLoginLink = document.getElementById('show-login');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const logoutBtn = document.getElementById('logout-btn');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const messagesContainer = document.getElementById('messages-container');
const typingIndicator = document.getElementById('typing-indicator');
const currentUsernameSpan = document.getElementById('current-username');
const recommendationsList = document.getElementById('recommendations-list');
const chatHistory = document.getElementById('chat-history');
const newChatBtn = document.getElementById('new-chat-btn');
const clearHistoryBtn = document.getElementById('clear-history-btn');

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    // Проверяем, авторизован ли пользователь
    if (accessToken) {
        checkAuthAndLoadUser();
    } else {
        showAuthPage();
    }
    
    // Настройка обработчиков событий
    setupEventListeners();
});

// Показать страницу аутентификации
function showAuthPage() {
    authContainer.classList.remove('hidden');
    chatContainer.classList.add('hidden');
}

// Показать страницу чата
function showChatPage() {
    authContainer.classList.add('hidden');
    chatContainer.classList.remove('hidden');
    loadChatHistory();
}

// Настройка обработчиков событий
function setupEventListeners() {
    // Переключение между формами входа и регистрации
    if (showRegisterLink) {
        showRegisterLink.addEventListener('click', function(e) {
            e.preventDefault();
            loginForm.classList.remove('active');
            registerForm.classList.add('active');
        });
    }
    
    if (showLoginLink) {
        showLoginLink.addEventListener('click', function(e) {
            e.preventDefault();
            registerForm.classList.remove('active');
            loginForm.classList.add('active');
        });
    }
    
    // Кнопка входа
    if (loginBtn) {
        loginBtn.addEventListener('click', handleLogin);
    }
    
    // Кнопка регистрации
    if (registerBtn) {
        registerBtn.addEventListener('click', handleRegister);
    }
    
    // Кнопка выхода
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // Отправка сообщения по Enter
    if (messageInput) {
        messageInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessageMessage();
            }
        });
    }
    
    // Кнопка отправки сообщения
    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }
    
    // Кнопка нового чата
    if (newChatBtn) {
        newChatBtnBtn.addEventListener('click', startNewChat);
    }
    
    // Кнопка очистки истории
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', clearChatHistory);
    }
    
    // Обработчики для быстрых предложений
    document.querySelectorAll('.suggestion-chip').forEach(button => {
        button.addEventListener('click', function() {
            const query = this.getAttribute('data-query');
            if (messageInput) {
                messageInput.value = query;
                sendMessage();
            }
        });
    });
    
    // Голосовой ввод
    const voiceBtn = document.getElementById('voice-btn');
    if (voiceBtn) {
        voiceBtn.addEventListener('click', startVoiceInput);
    }
}

// Обработка входа
async function handleLogin() {
    const username = document.getElementById('login-username')?.value;
    const password = document.getElementById('login-password')?.value;
    
    // Валидация
    if (!username || !password) {
        showError('login-password-error', 'Заполните все поля');
        return;
    }
    
    try {
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Вход...';
        
        await login(username, password);
        
        // Очистка полей
        const loginUsername = document.getElementById('login-username');
        const loginPassword = document.getElementById('login-password');
        if (loginUsername) loginUsername.value = '';
        if (loginPassword) loginPassword.value = '';
        
        // Показать страницу чата
        showChatPage();
        
    } catch (error) {
        console.error('Ошибка входа:', error);
    } finally {
        loginBtn.disabled = false;
        loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Войти';
    }
}

// Обработка регистрации
async function handleRegister() {
    const username = document.getElementById('register-username')?.value;
    const email = document.getElementById('register-email')?.value;
    const password = document.getElementById('register-password')?.value;
    const passwordConfirm = document.getElementById('register-password-confirm')?.value;
    
    // Валидация
    if (!username || !email || !password || !passwordConfirm) {
        showError('register-password-error', 'Заполните все поля');
        return;
    }
    
    if (password !== passwordConfirm) {
        showError('register-password-confirm-error', 'Пароли не совпадают');
        return;
    }
    
    if (password.length < 6) {
        showError('register-password-error', 'Пароль должен быть не менее 6 символов');
        return;
    }
    
    try {
        registerBtn.disabled = true;
        registerBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Регистрация...';
        
        await register(username, email, password);
        
        // Автоматический вход после регистрации
        await login(username, password);
        
        // Очистка полей
        const registerUsername = document.getElementById('register-username');
        const registerEmail = document.getElementById('register-email');
        const registerPassword = document.getElementById('register-password');
        const registerPasswordConfirm = document.getElementById('register-password-confirm');
        
        if (registerUsername) registerUsername.value = '';
        if (registerEmail) registerEmail.value = '';
        if (registerPassword) registerPassword.value = '';
        if (registerPasswordConfirm) registerPasswordConfirm.value = '';
        
        // Показать страницу чата
        showChatPage();
        
        // Показать сообщение об успешной регистрации
        addMessage("Добро пожаловать! Вы успешно зарегистрировались. Я готов помочь вам найти интересные книги. Чем могу помочь?", false);
        
    } catch (error) {
        console.error('Ошибка регистрации:', error);

    } finally {
        registerBtn.disabled = false;
        registerBtn.innerHTML = '<i class="fas fa-user-plus"></i> Зарегистрироваться';
    }
}

// Функция входа
async function login(username, password) {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);
    
    try {
        const response = await fetch(`${API_BASE_URL}/token`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error('Неверные учетные данные');
        }
        
        const data = await response.json();
        accessToken = data.access_token;
        
        // Сохраняем токен в localStorage
        localStorage.setItem('access_token', accessToken);
        
        // Получаем информацию о пользователе
        const userResponse = await fetch(`${API_BASE_URL}/users/me`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });
        
        if (userResponse.ok) {
            currentUser = await userResponse.json();
            updateUserInterface();
        }
        
    } catch (error) {
        showError('login-password-error', error.message);
        throw error;
    }
}

// Функция регистрации
async function register(username, email, password) {
    try {
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                username: username,
                email: email,
                password: password
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Ошибка регистрации');
        }
        
        return await response.json();
        
    } catch (error) {
        showError('register-password-error', error.message);
        throw error;
    }
}

// Проверка авторизации и загрузка пользователя
async function checkAuthAndLoadUser() {
    try {
        const response = await fetch(`${API_BASE_URL}/users/me`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });
        
        if (response.ok) {
            currentUser = await response.json();
            showChatPage();
            updateUserInterface();
        } else {
            // Если токен невалидный, разлогиниваем
            localStorage.removeItem('access_token');
            accessToken = null;
            showAuthPage();
        }
    } catch (error) {
        console.error('Ошибка проверки авторизации:', error);
        showAuthPage();
    }
}

// Обновление интерфейса пользователя
function updateUserInterface() {
    if (currentUser) {
        if (currentUsernameSpan) {
            currentUsernameSpan.textContent = currentUser.username;
        }
        
        const bookCount = document.getElementById('book-count');
        const messageCount = document.getElementById('message-count');
        
        if (bookCount) {
            bookCount.textContent = currentUser.books_read || 0;
        }
        
        if (messageCount) {
            messageCount.textContent = currentUser.messages_sent || 0;
        }
    }
}

// Обработка выхода
function handleLogout() {
    localStorage.removeItem('access_token');
    accessToken = null;
    currentUser = null;
    showAuthPage();
    
    // Очистка чата
    if (messagesContainer) {
        messagesContainer.innerHTML = `
            <div class="welcome-message">
                <div class="message bot-message">
                    <div class="message-content">
                        <strong>Книжный Бот:</strong> Добро пожаловать! Я помогу вам найти интересные книги. 
                        Вы можете спросить меня о книгах по жанру, автору или просто рассказать, что вам нравится.
                    </div>
                </div>
                <div class="suggestions">
                    <h4>Примеры запросов:</h4>
                    <div class="suggestion-chips">
                        <button class="suggestion-chip" data-query="Рекомендуй книги в жанре фэнтези">
                            Рекомендуй книги в жанре фэнтези
                        </button>
                        <button class="suggestion-chip" data-query="Какие книги похожи на Гарри Поттера?">
                            Какие книги похожи на Гарри Поттера?
                        </button>
                        <button class="suggestion-chip" data-query="Посоветуй что-то легкое для чтения">
                            Посоветуй что-то легкое для чтения
                        </button>
                        <button class="suggestion-chip" data-query="Книги про любовь с хорошим концом">
                            Книги про любовь с хорошим концом
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        // Обновить обработчики для новых кнопок предложений
        document.querySelectorAll('.suggestion-chip').forEach(button => {
            button.addEventListener('click', function() {
                const query = this.getAttribute('data-query');
                if (messageInput) {
                    messageInput.value = query;
                    sendMessage();
                }
            });
        });
    }
    
    // Очистка рекомендаций
    if (recommendationsList) {
        recommendationsList.innerHTML = `
            <div class="empty-recommendations">
                <i class="fas fa-book-open"></i>
                <p>Здесь появятся рекомендации книг</p>
            </div>
        `;
    }
}

// Отправка сообщения
async function sendMessage() {
    if (!messageInput) return;
    
    const message = messageInput.value.trim();
    if (!message) return;
    
    // Добавляем сообщение пользователя в чат
    addMessage(message, true);
    messageInput.value = '';
    
    // Отправляем сообщение на API
    try {
        await sendMessageToApi(message);
    } catch (error) {
        console.error('Ошибка отправки сообщения:', error);
        addMessage("Извините, произошла ошибка. Пожалуйста, попробуйте еще раз.", false);
    }
}

// Отправка сообщения на API
async function sendMessageToApi(message) {
    try {
        showTypingIndicator();
        
        const response = await fetch(`${API_BASE_URL}/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
            },
            body: JSON.stringify({
                message: message,
                is_user: true
            })
        });
        
        hideTypingIndicator();
        
        if (!response.ok) {
            if (response.status === 401) {
                handleLogout();
                throw new Error('Сессия истекла. Пожалуйста, войдите снова.');
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        addMessage(data.response, false);
        
        if (data.recommendations && data.recommendations.length > 0) {
            data.recommendations.forEach(book => {
                addBookSuggestion(book);
            });
        }
        
        // Обновляем счетчик сообщений
        const messageCount = document.getElementById('message-count');
        if (messageCount) {
            messageCount.textContent = 
                parseInt(messageCount.textContent) + 1;
        }
        
    } catch (error) {
        hideTypingIndicator();
        console.error('Ошибка при отправке сообщения:', error);
        addMessage(error.message || "Извините, произошла ошибка.", false);
    }
}

// Добавление сообщения в чат
function addMessage(text, isUser) {
    if (!messagesContainer) return;
    
    const messageDiv = document.createElement('divdiv');
    messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
    
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    messageDiv.innerHTML = `
        <div class="message-avatar">
            ${isUser ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>'}
        </div>
        <div class="message-content">
            <div class="message-header">
                <strong>${isUser ? 'Вы' : 'Книжный Бот'}</strong>
                <span class="message-time">${timestamp}</span>
            </div>
            <div class="message-text">${escapeHtml(text)}</div>
        </div>
    `;
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Добавление рекомендации книги
function addBookSuggestion(book) {
    if (!recommendationsList) return;
    
    const bookElement = document.createElement('div');
    bookElement.className = 'book-recommendation';
    bookElement.innerHTML = `
        <div class="book-cover">
            <i class="fas fa-book"></i>
        </div>
        <div class="book-info">
            <h4>${escapeHtml(book.title)}</h4>
            <p class="book-author">${escapeHtml(book.author)}</p>
            <p class="book-genre">${book.genre}</p>
            <div class="book-rating">
                ${getRatingStars(book.rating || 4)}
                <span>${book.rating || 4}/5</span>
            </div>
            <button class="btn-book-details" data-book-id="${book.id}">
                <i class="fas fa-info-circle"></i> Подробнее
            </button>
        </div>
    `;
    
    recommendationsList.insertBefore(bookElement, recommendationsList.firstChild);
    
    // Обработчик для кнопки подробнее
    bookElement.querySelector('.btn-book-details').addEventListener('click', function() {
        showBookDetails(book);
    });
    
    // Убираем сообщение "пустые рекомендации" если оно есть
    const emptyMsg = recommendationsList.querySelector('.empty-recommendations');
    if (emptyMsg) {
        emptyMsg.remove();
    }
}

// Показать детали книги
function showBookDetails(book) {
    const modal = document.getElementById('book-modal');
    const modalContent = document.getElementById('book-modal-content');
    
    if (!modal || !modalContent) return;
    
    modalContent.innerHTML = `
        <div class="book-details">
            <div class="book-details-header">
                <h2>${escapeHtml(book.title)}</h2>
                <p class="book-details-author">${escapeHtml(book.author)}</p>
            </div>
            <div class="book-details-body">
                <div class="book-details-cover">
                    <i class="fas fa-book-open"></i>
                </div>
                <div class="book-details-info">
                    <p><strong>Жанр:</strong> ${book.genre}</p>
                    <p><strong>Рейтинг:</strong> ${getRatingStars(book.rating || 4)} ${book.rating || 4}/5</p>
                    <p><strong>Год:</strong> ${book.year || 'Не указан'}</p>
                    <p><strong>Страниц:</strong> ${book.pages || 'Не указано'}</p>
                    <div class="book-description">
                        <h4>Описание:</h4>
                        <p>${book.description || 'Описание отсутствует.'}</p>
                    </div>
                </div>
            </div>
            <div class="book-details-footer">
                <button class="btn-primary" id="add-to-favorites">
                    <i class="fas fa-heart"></i> Добавить в избранное
                </button>
                <button class="btn-secondary" id="find-similar">
                    <i class="fas fa-search"></i> Найти похожие
                </button>
            </div>
        </div>
    `;
    
    modal.style.display = 'block';
    
    // Обработчики для кнопок в модальном окне
    const addToFavoritesBtn = document.getElementById('add-to-favorites');
    const findSimilarBtn = document.getElementById('find-similar');
    
    if (addToFavoritesBtn) {
        addToFavoritesBtn.addEventListener('click', function() {
            addToFavorites(book.id);
        });
    }
    
    if (findSimilarBtn) {
        findSimilarBtn.addEventListener('click', function() {
            findSimilarBooks(book.title);
        });
    }
    
    // Закрытие модального окна
    const closeModalBtn = document.querySelector('.close-modal');
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', function() {
            modal.style.display = 'none';
        });
    }
    
    window.addEventListener.addEventListener('click', function(event) {
        if (event.target == modal) {
            modal.style.display = 'none';
        }
    });
}

// Вспомогательные функции
function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.style.display = 'block';
        
        // Автоматически скрыть ошибку через 5 секунд
        setTimeout(() => {
            element.style.display = 'none';
        }, 5000);
    }
}

function showTypingIndicator() {
    if (typingIndicator) {
        typingIndicator.style.display = 'flex';
        if (messagesContainer) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    }
}

function hideTypingIndicator() {
    if (typingIndicator) {
        typingIndicator.style.display = 'none';
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getRatingStars(rating) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
    
    let stars = '';
    for (let i = 0; i < fullStars; i++) stars += '<i class="fas fa-star"></i>';
    if (halfStar) stars += '<i class="fas fa-star-half-alt"></i>';
    for (let i = 0; i < emptyStars; i++) stars += '<i class="far fa-star"></i>';
    
    return stars;
}

// Загрузка истории чатов
async function loadChatHistory() {
    if (!chatHistory) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/chats`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });
        
        if (response.ok) {
            const chats = await response.json();
            displayChatHistory(chats);
        }
    } catch (error) {
        console.error('Ошибка загрузки истории:', error);
    }
}

// Отображение истории чатов
function displayChatHistory(chats) {
    if (!chatHistory) return;
    
    chatHistory.innerHTML = '';
    
    chats.forEach(chat => {
        const chatItem = document.createElement('div');
        chatItem.className = 'chat-history-item';
        chatItem.innerHTML = `
            <div class="chat-history-preview">
                <strong>${chat.title || 'Новый чат'}</strong>
                <span class="chat-history-time">${new Date(chat.created_at).toLocaleDateString()}</span>
            </div>
            <p class="chat-history-last-message">${chat.last_message || 'Нет сообщений'}</p>
        `;
        
        chatItem.addEventListener('click', () => loadChat(chat.id));
        chatHistory.appendChild(chatItem);
    });
}

// Загрузка конкретного чата
async function loadChat(chatId) {
    currentChatId = chatId;
    // Здесь можно реализовать загрузку сообщений конкретного чата
}

// Начать новый чат
function startNewChat() {
    currentChatId = null;
    
    if (messagesContainer) {
        messagesContainer.innerHTML = `
            <div class="welcome-message">
                <div class="message bot-message">
                    <div class="message-content">
                        <strong>Книжный Бот:</strong> Начнем новый диалог! Чем могу помочь?
                    </div>
                </div>
            </div>
        `;
    }
    
    if (recommendationsList) {
        recommendationsList.innerHTML = `
            <div class="empty-recommendations">
                <i class="fas fa-book-open"></i>
                <p>Здесь появятся рекомендации книг</p>
            </div>
        `;
    }
}

// Очистка истории чатов
async function clearChatHistory() {
    if (confirm('Вы уверены, что хотите очистить всю историю чатов?')) {
        try {
            const response = await fetch(`${API_BASE_URL}/chats/clear`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                }
            });
            
            if (response.ok) {
                if (chatHistory) {
                    chatHistory.innerHTML = '';
                }
                startNewChat();
            }
        } catch (error) {
            console.error('Ошибка очистки истории:', error);
        }
    }
}

// Голосовой ввод
function startVoiceInput() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.lang = 'ru-RU';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        
        recognition.start();
        
        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript;
            if (messageInput) {
                messageInput.value = transcript;
            }
        };
        
        recognition.onerror = function(event) {
            console.error('Ошибка распознавания речи:', event.error);
        };
    } else {
        alert('Ваш браузер не поддерживает голосовой ввод');
    }
}

// Добавить в избранное
async function addToFavorites(bookId) {
    try {
        const response = await fetch(`${API_BASE_URL}/favorites`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
            },
            body: JSON.stringify({ book_id: bookId })
        });
        
        if (response.ok) {
            alert('Книга добавлена в избранное!');
        }
    } catch (error) {
        console.error('Ошибка добавления в избранное:', error);
    }
}

// Найти похожие книги
function findSimilarBooks(bookTitle) {
    if (messageInput) {
        messageInput.value = `Найди книги похожие на "${bookTitle}"`;
        sendMessage();
    }
    
    const modal = document.getElementById('book-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}