from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
import uvicorn

# Конфигурация
SECRET_KEY = "your-secret-key-here-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

app = FastAPI(title="Книжный чат-бот API с аутентификацией", version="1.0.0")

# Настройка CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Настройки безопасности
pwd_context = CryptContext(
    schemes=["sha256_crypt", "md5_crypt", "des_crypt"],
    deprecated="auto"
)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# Модели данных
class UserBase(BaseModel):
    username: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    is_active: bool = True

class UserInDB(User):
    hashed_password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class Book(BaseModel):
    title: str
    author: str
    description: str

class BookRecommendation(BaseModel):
    category: str
    books: List[Book]

class ChatMessage(BaseModel):
    message: str
    is_user: bool = False

class ChatResponse(BaseModel):
    response: str
    recommendations: Optional[List[Book]] = None

# "База данных" пользователей (временная, для демонстрации)
fake_users_db = {
    "testuser": {
        "id": 1,
        "username": "testuser",
        "email": "test@example.com",
        "hashed_password": pwd_context.hash("testpassword"[:72]),
        "is_active": True,
        "favorite_books": []
    }
}

# База знаний о книгах
BOOK_DATABASE = {
    "классика": [
        Book(
            title="Преступление и наказание",
            author="Фёдор Достоевский",
            description="Роман о бывшем студенте Родионе Раскольникове, который совершает убийство, чтобы проверить свою теорию о «праве сильной личности»."
        ),
        Book(
            title="Война и мир",
            author="Лев Толстой",
            description="Эпопея, описывающая русское общество в эпоху войн против Наполеона в 1805-1812 годах."
        ),
        Book(
            title="Мастер и Маргарита",
            author="Михаил Булгаков",
            description="Роман, сочетающий в себе сатиру на советское общество и философские размышления о добре и зле."
        )
    ],
    "фантастика": [
        Book(
            title="Дюна",
            author="Фрэнк Герберт",
            description="Эпическая научно-фантастическая сага о пустынной планете Арракис, источнике самой ценной субстанции во вселенной."
        ),
        Book(
            title="1984",
            author="Джордж Оруэлл",
            description="Антиутопический роман о тоталитарном обществе под постоянным наблюдением Большого Брата."
        ),
        Book(
            title="Автостопом по галактике",
            author="Дуглас Адамс",
            description="Юмористическая научно-фантастическая серия о приключениях землянина Артура Дента после уничтожения Земли."
        )
    ],
    "детектив": [
        Book(
            title="Убийство в Восточном экспрессе",
            author="Агата Кристи",
            description="Знаменитый детектив Эркюль Пуаро расследует убийство в поезде, застрявшем в снегу."
        ),
        Book(
            title="Шерлок Холмс: Собака Баскервилей",
            author="Артур Конан Дойл",
            description="Шерлок Холмс и доктор Ватсон расследуют загадочную смерть сэра Чарльза Баскервиля, связанную с семейным проклятием."
        ),
        Book(
            title="Десять негритят",
            author="Агата Кристи",
            description="Десять незнакомцев приглашены на остров, где они начинают умирать одного за другим согласно детской считалке."
        )
    ],
    "2023": [
        Book(
            title="Песнь Ахилла",
            author="Мадлен Миллер",
            description="Переосмысление истории Ахилла и Патрокла, их дружбы и любви на фоне Троянской войны."
        ),
        Book(
            title="Проект «Счастье»",
            author="Гретхен Рубин",
            description="Автор делится своим годовым экспериментом по поиску счастья в повседневной жизни."
        ),
        Book(
            title="Тайная история",
            author="Донна Тартт",
            description="История группы студентов-классиков в элитном колледже, которые совершают убийство и пытаются скрыть его."
        )
    ],
    "подростки": [
        Book(
            title="Гарри Поттер и философский камень",
            author="Дж. К. Роулинг",
            description="Первая книга серии о юном волшебнике Гарри Поттере, который узнает о своем магическом наследии."
        ),
        Book(
            title="Виноваты звезды",
            author="Джон Грин",
            description="История любви двух подростков, больных раком, которые пытаются прожить свою жизнь полноценно."
        ),
        Book(
            title="Голодные игры",
            author="Сьюзен Коллинз",
            description="В постапокалиптическом мире подростки вынуждены участвовать в смертоносных играх на выживание."
        )
    ],
    "выходные": [
        Book(
            title="Маленькие женщины",
            author="Луиза Мэй Олкотт",
            description="История четырех сестер из семьи Марч, растущих во время Гражданской войны в Америке."
        ),
        Book(
            title="Алхимик",
            author="Пауло Коэльо",
            description="Притча об андалузском пастухе Сантьяго, который отправляется в путешествие в поисках своего сокровища."
        ),
        Book(
            title="Над пропастью во ржи",
            author="Джером Д. Сэлинджер",
            description="История подростка Холдена Колфилда, который сбегает из школы и проводит несколько дней в Нью-Йорке."
        )
    ]
}

# Ответы бота
BOT_RESPONSES = {
    "привет": "Привет! Я книжный помощник. Могу порекомендовать книги по жанрам, авторам или просто поговорить о литературе. Чем могу помочь?",
    "как дела": "У меня всё отлично! Готов помочь вам найти интересную книгу. Что вас интересует?",
    "помощь": "Я могу: 1) Рекомендовать книги по жанрам 2) Рас Рассказать о популярных авторах 3) Посоветовать книгу на выходные 4) Помочь выбрать книгу для подростка. Просто спросите!",
    "спасибо": "Всегда рад помочь! Если понадобятся ещё рекомендации - обращайтесь.",
    "пока": "До свидания! Приятного чтения! Заходите ещё за книжными советами."
}

# Вспомогательные функции
def verify_password(plain_password: str, hashed_password: str) -> bool:
    # Обрезаем пароль до 72 байт для проверки
    if len(plain_password.encode('utf-8')) > 72:
        plain_password = plain_password[:72]
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    # Обрезаем пароль до 72 байт для совместимости с bcrypt
    if len(password.encode('utf-8')) > 72:
        password = password[:72]
    return pwd_context.hash(password)

def get_user(db, username: str):
    if username in db:
        user_dict = db[username]
        return UserInDB(**user_dict)

def authenticate_user(fake_db, username: str, password: str):
    user = get_user(fake_db, username)
    if not user:
        return False
    if not verify_password(password, user.hashed_password):
        return False
    return user

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Неверные учетные данные",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        token_data = TokenData(username=username)
    except JWTError:
        raise credentials_exception
    user = get_user(fake_users_db, username=token_data.username)
    if user is None:
        raise credentials_exception
    return user

async def get_current_active_user(current_user: User = Depends(get_current_user)):
    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Неактивный пользователь")
    return current_user

# Эндпоинты аутентификации
@app.post("/register", response_model=User)
async def register(user: UserCreate):
    if user.username in fake_users_db:
        raise HTTPException(status_code=400, detail="Пользователь уже существует")
    
    hashed_password = get_password_hash(user.password)
    user_id = len(fake_users_db) + 1
    
    fake_users_db[user.username] = {
        "id": user_id,
        "username": user.username,
        "email": user.email,
        "hashed_password": hashed_password,
        "is_active": True,
        "favorite_books": []
    }
    
    return User(
        id=user_id,
        username=user.username,
        email=user.email,
        is_active=True
    )

@app.post("/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    user = authenticate_user(fake_users_db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверное имя пользователя или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/users/me", response_model=User)
async def read_users_me(current_user: User = Depends(get_current_active_user)):
    return current_user

# Защищенные эндпоинты
@app.get("/")
async def root():
    return {"message": "Добро пожаловать в API книжного чат-бота с аутентификацией!", "status": "работает"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.get("/categories", response_model=List[str])
async def get_categories(current_user: User = Depends(get_current_active_user)):
    """Получить список доступных категорий книг"""
    return list(BOOK_DATABASE.keys())

@app.get("/books/{category}", response_model=BookRecommendation)
async def get_books_by_category(category: str, current_user: User = Depends(get_current_active_user)):
    """Получить книги по категории"""
    if category not in BOOK_DATABASE:
        raise HTTPException(status_code=404, detail="Категория не найдена")
    
    return BookRecommendation(category=category, books=BOOK_DATABASE[category])

@app.post("/chat", response_model=ChatResponse)
async def chat(message: ChatMessage, current_user: User = Depends(get_current_active_user)):
    """Обработать сообщение пользователя и вернуть ответ"""
    user_input = message.message.lower().strip()
    
    # Проверяем стандартные ответы
    if user_input in BOT_RESPONSES:
        return ChatResponse(response=BOT_RESPONSES[user_input])
    
    # Проверяем запросы по жанрам/категориям
    found_books = []
    category = None
    
    if "классик" in user_input:
        category = "классика"
    elif "фантастик" in user_input:
        category = "фантастика"
    elif "детектив" in user_input:
        category = "детектив"
    elif "2023" in user_input or "новинк" in user_input:
        category = "2023"
    elif "подростк" in user_input:
        category = "подростки"
    elif "выходн" in user_input:
        category = "выходные"
    elif "рекоменд" in user_input or "посоветуй" in user_input:
        import random
        category = random.choice(list(BOOK_DATABASE.keys()))
    
    if category and category in BOOK_DATABASE:
        found_books = BOOK_DATABASE[category][:3]
        response_text = f"Вот несколько книг из категории '{category}', которые могут вам понравиться:"
        return ChatResponse(response=response_text, recommendations=found_books)
    
    return ChatResponse(
        response="Извините, я не совсем понял ваш запрос. Попробуйте спросить о книгах конкретного жанра."
    )

@app.get("/recommend/random", response_model=BookRecommendation)
async def get_random_recommendation(current_user: User = Depends(get_current_active_user)):
    """Получить случайные рекомендации"""
    import random
    category = random.choice(list(BOOK_DATABASE.keys()))
    books = random.sample(BOOK_DATABASE[category], min(3, len(BOOK_DATABASE[category])))
    return BookRecommendation(category=category, books=books)

# Эндпоинты для избранного
@app.post("/favorites/add/{book_title}")
async def add_to_favorites(book_title: str, current_user: User = Depends(get_current_active_user)):
    """Добавить книгу в избранное"""
    # Находим книгу во всех категориях
    for category, books in BOOK_DATABASE.items():
        for book in books:
            if book.title.lower() == book_title.lower():
                if book_title not in fake_users_db[current_user.username]["favorite_books"]:
                    fake_users_db[current_user.username]["favorite_books"].append(book_title)
                return {"message": f"Книга '{book_title}' добавлена в избранное"}
    
    raise HTTPException(status_code=404, detail="Книга не найдена")

@app.get("/favorites", response_model=List[str])
async def get_favorites(current_user: User = Depends(get_current_active_user)):
    """Получить список избранных книг"""
    return fake_users_db[current_user.username]["favorite_books"]

if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)