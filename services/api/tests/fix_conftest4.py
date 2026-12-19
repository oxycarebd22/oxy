with open('conftest.py', 'rb') as f:
    content = f.read()

# Find the exact bytes to replace
old = b'@pytest.fixture(autouse=True)\ndef _clear_token_blacklist():\n    """Clear token blacklist before each test for isolation."""\n    clear_token_blacklist()\n    yield\n    clear_token_blacklist()\n\nfrom app.db.models import (\n    Article, ArticleStatus, Author, Category, Site, SiteStatus, Tag, User, UserRole\n)'
new = b'@pytest.fixture(autouse=True)\ndef _clear_token_blacklist():\n    """Clear token blacklist before each test for isolation."""\n    clear_token_blacklist()\n    yield\n    clear_token_blacklist()\n\n\n@pytest.fixture(autouse=True)\ndef _reset_rate_limiter():\n    """Reset rate limiter storage before each test for isolation."""\n    from app.core.rate_limiter import limiter\n    if hasattr(limiter, '_storage') and limiter._storage:\n        limiter._storage.storage.clear()\n    yield\n    if hasattr(limiter, '_storage') and limiter._storage:\n        limiter._storage.storage.clear()\n\nfrom app.db.models import (\n    Article, ArticleStatus, Author, Category, Site, SiteStatus, Tag, User, UserRole\n)'

if old in content:
    print('FOUND!')
    content = content.replace(old, new)
    with open('conftest.py', 'wb') as f:
        f.write(content)
    print('REPLACED!')
else:
    print('NOT FOUND')
    idx = content.find(b'from app.db.models import (')
    print(content[idx-100:idx+50])