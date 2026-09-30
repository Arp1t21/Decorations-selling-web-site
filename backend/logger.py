import logging
from logging.handlers import RotatingFileHandler
import sys
from .config import LOG_FILE_PATH

def setup_logger():
    """
    Настройка логирования проекта ARU STONE:
    - Вывод логов в консоль (stdout);
    - Запись логов в файл backend/logs/app.log с ротацией (максимум 5 МБ на файл, хранение 5 резервных копий);
    - Форматирование даты, уровня лога и сообщения.
    """
    logger = logging.getLogger("arustone")
    logger.setLevel(logging.INFO)

    # Проверка, чтобы не добавлять хэндлеры повторно
    if not logger.handlers:
        formatter = logging.Formatter(
            "[%(asctime)s] [%(levelname)s] [%(name)s]: %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S"
        )

        # 1. Лог-файл с ротацией
        file_handler = RotatingFileHandler(
            LOG_FILE_PATH, 
            maxBytes=5 * 1024 * 1024, # 5 MB
            backupCount=5, 
            encoding="utf-8"
        )
        file_handler.setFormatter(formatter)
        file_handler.setLevel(logging.INFO)
        logger.addHandler(file_handler)

        # 2. Вывод в консоль
        console_handler = logging.StreamHandler(sys.stdout)
        console_handler.setFormatter(formatter)
        console_handler.setLevel(logging.INFO)
        logger.addHandler(console_handler)

    return logger

logger = setup_logger()
