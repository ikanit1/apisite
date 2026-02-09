"""Конфигурация приложения"""
import os
from pathlib import Path

# API настройки
B2B_API_URL = "https://complex.com.kz/index.php?route=api/b2b/products_json"
B2B_API_XML_URL = "https://complex.com.kz/index.php?route=api/b2b/download"
B2B_API_BASE_URL = "https://complex.com.kz"
API_KEY = os.getenv("API_KEY", "67b947f52e43a1fcd96cba842d77be0ce3fc3126f8c08310742b638b9b1f725f")

# Пути для изображений (возможные варианты)
IMAGE_PATHS = [
    "/image/catalog/products/",
    "/image/catalog/data/",  # Предсказуемый путь по бренду
    "/images/products/",
    "/catalog/products/",
    "/upload/products/",
]

# Google Custom Search API
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY", "AIzaSyBtVMTD2scFSTxXyqTgGOZkjYttOxpGJcI")
GOOGLE_CSE_ID = os.getenv("GOOGLE_CSE_ID", "5198f2f4048814c52")

# Настройки скрейпинга
SCRAPING_ENABLED = os.getenv("SCRAPING_ENABLED", "true").lower() == "true"
SCRAPING_DELAY = float(os.getenv("SCRAPING_DELAY", "1.0"))  # Задержка между запросами

# Настройки обновления
UPDATE_INTERVAL_MINUTES = 10
CACHE_FILE = Path(__file__).parent / "data" / "products_cache.json"
XML_CACHE_FILE = Path(__file__).parent / "data" / "xml_cache.json"  # Опциональный локальный кэш XML
LOCAL_XML_FILE = Path(__file__).parent / "products.xml"  # Локальный XML файл в корне проекта

# Настройки парсера изображений
IMAGE_PARSER_ENABLED = os.getenv("IMAGE_PARSER_ENABLED", "true").lower() == "true"
IMAGE_PARSER_MAX_PAGES = int(os.getenv("IMAGE_PARSER_MAX_PAGES", "0"))  # 0 = все страницы, None = все
IMAGE_PARSER_STARTUP_DELAY = int(os.getenv("IMAGE_PARSER_STARTUP_DELAY", "30"))  # Задержка перед запуском (секунды)

# Настройки сервера
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", 8000))

# Создаем директорию для данных
CACHE_FILE.parent.mkdir(exist_ok=True)
