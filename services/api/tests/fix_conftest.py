with open('conftest.py', 'rb') as f:
    content = f.read()

# Find the exact bytes to replace - note there's no blank line before def _ensure_test_database
old = b'from app.core.config import settings  # noqa: E402\nfrom app.core.security import get_password_hash  # noqa: E402\nfrom app.db.session import get_db  # noqa: E402\nfrom app.main import app  # noqa: E402\nfrom app.db.models import (\n    Article, ArticleStatus, Author, Category, Site, SiteStatus, Tag, User, UserRole\n)\n\n\ndef _ensure_test_database'
new = b'from app.core.config import settings  # noqa: E402\nfrom app.core.security import clear_token_blacklist, get_password_hash  # noqa: E402\nfrom app.db.session import get_db  # noqa: E402\nfrom app.main import app  # noqa: E402\n\n\n@pytest.fixture(autouse=True)\ndef _clear_token_blacklist():\n    """Clear token blacklist before each test for isolation."""\n    clear_token_blacklist()\n    yield\n    clear_token_blacklist()\n\nfrom app.db.models import (\n    Article, ArticleStatus, Author, Category, Site, SiteStatus, Tag, User, UserRole\n)\n\n\ndef _ensure_test_database'

if old in content:
    print('FOUND!')
    content = content.replace(old, new)
    with open('conftest.py', 'wb') as f:
        f.write(content)
    print('REPLACED!')
else:
    print('NOT FOUND')
    # Show what we have
    idx = content.find(b'def _ensure_test_database')
    print(content[idx-300:idx+50])