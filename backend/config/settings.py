"""Django configuration for local development and production deployments.

Local values are loaded from ``backend/.env``. Production platforms should
inject environment variables through their secret manager instead of storing
real credentials in the repository.
"""

import logging.config
import os
from datetime import timedelta
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def env_bool(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def env_list(name: str, default: str = "") -> list[str]:
    return [item.strip() for item in os.getenv(name, default).split(",") if item.strip()]


DEBUG = env_bool("DJANGO_DEBUG", True)
ALLOW_INSECURE_LOCAL_PRODUCTION = env_bool("ALLOW_INSECURE_LOCAL_PRODUCTION", False)
SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "")
if not DEBUG and (len(SECRET_KEY) < 50 or SECRET_KEY == "local-secret-generated-by-setup"):  # noqa: S105
    raise ImproperlyConfigured("DJANGO_SECRET_KEY must be a unique value of at least 50 characters in production.")
if DEBUG and not SECRET_KEY:
    SECRET_KEY = "development-only-secret-not-for-production"  # noqa: S105

ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")
ADMIN_URL = os.getenv("DJANGO_ADMIN_URL", "admin/").strip("/") + "/"

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "drf_spectacular",
    "dealership",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "dealership.middleware.RequestIdMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# PostgreSQL is mandatory in every environment. Use DATABASE_URL on hosted
# platforms or the explicit POSTGRES_* variables for local and Docker setups.
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if DATABASE_URL:
    database_config = dj_database_url.parse(
        DATABASE_URL,
        conn_max_age=int(os.getenv("DB_CONN_MAX_AGE", "60")),
        conn_health_checks=True,
        ssl_require=env_bool("DB_SSL_REQUIRED", not DEBUG),
    )
    if database_config.get("ENGINE") != "django.db.backends.postgresql":
        raise ImproperlyConfigured("DATABASE_URL must point to a PostgreSQL database.")
    DATABASES = {"default": database_config}
else:
    required_postgres_settings = {
        "POSTGRES_DB": os.getenv("POSTGRES_DB", "").strip(),
        "POSTGRES_USER": os.getenv("POSTGRES_USER", "").strip(),
        "POSTGRES_PASSWORD": os.getenv("POSTGRES_PASSWORD", ""),
        "POSTGRES_HOST": os.getenv("POSTGRES_HOST", "").strip(),
    }
    missing_postgres_settings = [
        name for name, value in required_postgres_settings.items() if not value
    ]
    if missing_postgres_settings:
        missing = ", ".join(missing_postgres_settings)
        raise ImproperlyConfigured(
            f"PostgreSQL is required. Set DATABASE_URL or all required POSTGRES_* variables. Missing: {missing}."
        )

    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": required_postgres_settings["POSTGRES_DB"],
            "USER": required_postgres_settings["POSTGRES_USER"],
            "PASSWORD": required_postgres_settings["POSTGRES_PASSWORD"],
            "HOST": required_postgres_settings["POSTGRES_HOST"],
            "PORT": os.getenv("POSTGRES_PORT", "5432"),
            "CONN_MAX_AGE": int(os.getenv("DB_CONN_MAX_AGE", "60")),
            "CONN_HEALTH_CHECKS": True,
            "OPTIONS": {"sslmode": os.getenv("POSTGRES_SSLMODE", "prefer")},
        }
    }

AUTH_USER_MODEL = "dealership.CustomerUser"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 12}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = os.getenv("DJANGO_TIME_ZONE", "UTC")
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

REDIS_URL = os.getenv("REDIS_URL", "")
if not DEBUG and not REDIS_URL:
    raise ImproperlyConfigured("REDIS_URL is required in production so throttling is shared across workers.")
CACHES = (
    {
        "default": {
            "BACKEND": "django_redis.cache.RedisCache",
            "LOCATION": REDIS_URL,
            "OPTIONS": {"CLIENT_CLASS": "django_redis.client.DefaultClient"},
            "TIMEOUT": 300,
        }
    }
    if REDIS_URL
    else {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache", "LOCATION": "daou-local"}}
)

CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS", "http://localhost:3000")
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = env_list("CSRF_TRUSTED_ORIGINS", ",".join(CORS_ALLOWED_ORIGINS))

COOKIE_SECURE = env_bool("COOKIE_SECURE", not DEBUG)
COOKIE_SAMESITE = os.getenv("COOKIE_SAMESITE", "Lax")
COOKIE_DOMAIN = os.getenv("COOKIE_DOMAIN") or None
SESSION_COOKIE_SECURE = COOKIE_SECURE
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = COOKIE_SAMESITE
SESSION_COOKIE_DOMAIN = COOKIE_DOMAIN
CSRF_COOKIE_SECURE = COOKIE_SECURE
CSRF_COOKIE_SAMESITE = COOKIE_SAMESITE
CSRF_COOKIE_DOMAIN = COOKIE_DOMAIN
CSRF_COOKIE_HTTPONLY = False  # The frontend reads this value only to return it in the X-CSRFToken header.
CSRF_COOKIE_NAME = "daou_csrftoken"

REST_FRAMEWORK = {
    "NUM_PROXIES": int(os.getenv("API_NUM_PROXIES", "1")) if not DEBUG else None,
    "DEFAULT_AUTHENTICATION_CLASSES": (
    "dealership.api.authentication.CookieJWTAuthentication",
),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticated",),
    "DEFAULT_PAGINATION_CLASS": "dealership.api.pagination.StandardResultsSetPagination",
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_THROTTLE_CLASSES": (
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
        "rest_framework.throttling.ScopedRateThrottle",
    ),
    "DEFAULT_THROTTLE_RATES": {
        "anon": os.getenv("API_ANON_RATE", "120/hour"),
        "user": os.getenv("API_USER_RATE", "1200/hour"),
        "login": os.getenv("API_LOGIN_RATE", "10/minute"),
        "register": os.getenv("API_REGISTER_RATE", "5/hour"),
        "refresh": os.getenv("API_REFRESH_RATE", "60/hour"),
        "password_reset": os.getenv("API_PASSWORD_RESET_RATE", "5/hour"),
        "verification": os.getenv("API_VERIFICATION_RATE", "5/hour"),
        "public_forms": os.getenv("API_PUBLIC_FORM_RATE", "20/hour"),
        "vehicle_actions": os.getenv("API_VEHICLE_ACTION_RATE", "30/hour"),
    },
    "DEFAULT_RENDERER_CLASSES": ("rest_framework.renderers.JSONRenderer",)
    if not DEBUG
    else ("rest_framework.renderers.JSONRenderer", "rest_framework.renderers.BrowsableAPIRenderer"),
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=int(os.getenv("JWT_ACCESS_MINUTES", "15"))),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=int(os.getenv("JWT_REFRESH_DAYS", "7"))),
    "ROTATE_REFRESH_TOKENS": False,
    "UPDATE_LAST_LOGIN": True,
    "SIGNING_KEY": os.getenv("JWT_SIGNING_KEY", SECRET_KEY),
    "CHECK_REVOKE_TOKEN": True,
}


FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
PASSWORD_RESET_TIMEOUT = int(os.getenv("PASSWORD_RESET_TIMEOUT", "3600"))
EMAIL_VERIFICATION_TIMEOUT = int(os.getenv("EMAIL_VERIFICATION_TIMEOUT", "86400"))
EMAIL_BACKEND = os.getenv(
    "EMAIL_BACKEND",
    "django.core.mail.backends.console.EmailBackend"
    if DEBUG
    else "django.core.mail.backends.smtp.EmailBackend",
)
EMAIL_HOST = os.getenv("EMAIL_HOST", "")
EMAIL_PORT = int(os.getenv("EMAIL_PORT", "587"))
EMAIL_HOST_USER = os.getenv("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.getenv("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = env_bool("EMAIL_USE_TLS", True)
EMAIL_USE_SSL = env_bool("EMAIL_USE_SSL", False)
EMAIL_TIMEOUT = int(os.getenv("EMAIL_TIMEOUT", "10"))
DEFAULT_FROM_EMAIL = os.getenv("DEFAULT_FROM_EMAIL", "Daou Motors <no-reply@localhost>")
if EMAIL_USE_TLS and EMAIL_USE_SSL:
    raise ImproperlyConfigured("EMAIL_USE_TLS and EMAIL_USE_SSL cannot both be enabled.")
if not DEBUG and EMAIL_BACKEND.endswith("smtp.EmailBackend") and not EMAIL_HOST:
    raise ImproperlyConfigured("EMAIL_HOST is required when the production SMTP email backend is enabled.")
if (
    not DEBUG
    and EMAIL_BACKEND.endswith("console.EmailBackend")
    and not ALLOW_INSECURE_LOCAL_PRODUCTION
):
    raise ImproperlyConfigured("The console email backend is allowed only for local production-like testing.")

JWT_ACCESS_COOKIE = os.getenv("JWT_ACCESS_COOKIE", "daou_access")
JWT_REFRESH_COOKIE = os.getenv("JWT_REFRESH_COOKIE", "daou_refresh")

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
USE_X_FORWARDED_HOST = env_bool("USE_X_FORWARDED_HOST", not DEBUG)
SECURE_SSL_REDIRECT = env_bool("SECURE_SSL_REDIRECT", not DEBUG)
SECURE_HSTS_SECONDS = int(os.getenv("SECURE_HSTS_SECONDS", "0" if DEBUG else "31536000"))
SECURE_HSTS_INCLUDE_SUBDOMAINS = not DEBUG
SECURE_HSTS_PRELOAD = not DEBUG
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
X_FRAME_OPTIONS = "DENY"
DATA_UPLOAD_MAX_MEMORY_SIZE = int(os.getenv("DATA_UPLOAD_MAX_MEMORY_SIZE", str(2 * 1024 * 1024)))


if not DEBUG and not ALLOW_INSECURE_LOCAL_PRODUCTION:
    insecure_origins = [
        origin
        for origin in [FRONTEND_URL, *CORS_ALLOWED_ORIGINS, *CSRF_TRUSTED_ORIGINS]
        if not origin.startswith("https://")
    ]
    if insecure_origins:
        raise ImproperlyConfigured("Production browser origins must use HTTPS.")
    if "*" in ALLOWED_HOSTS:
        raise ImproperlyConfigured("DJANGO_ALLOWED_HOSTS cannot contain a wildcard in production.")
    if not COOKIE_SECURE or not SECURE_SSL_REDIRECT or SECURE_HSTS_SECONDS < 300:
        raise ImproperlyConfigured("Production cookies, HTTPS redirect, and HSTS must be enabled.")

SPECTACULAR_SETTINGS = {
    "TITLE": "Daou Motors API",
    "DESCRIPTION": "Public inventory plus authenticated test-drive, rental, buy, and trade-in actions.",
    "VERSION": "2.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "ENUM_NAME_OVERRIDES": {
        "VehicleStatusEnum": "dealership.models.Vehicle.Status",
        "VehicleConditionEnum": "dealership.models.Vehicle.Condition",
        "LeadStatusEnum": "dealership.models.LeadStatus",
        "BookingStatusEnum": "dealership.models.BookingStatus",
        "TransactionStatusEnum": "dealership.models.Transaction.Status",
        "TransactionTypeEnum": "dealership.models.Transaction.Type",
    },
}

LOG_LEVEL = os.getenv("DJANGO_LOG_LEVEL", "INFO")
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "standard": {"format": "{asctime} {levelname} {name} {message}", "style": "{"},
    },
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "standard"}},
    "root": {"handlers": ["console"], "level": LOG_LEVEL},
    "loggers": {
        "django.request": {"handlers": ["console"], "level": "WARNING", "propagate": False},
        "django.security": {"handlers": ["console"], "level": "WARNING", "propagate": False},
    },
}
logging.config.dictConfig(LOGGING)
