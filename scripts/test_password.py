from passlib.context import CryptContext
pwd = CryptContext(schemes=['bcrypt'], deprecated='auto')
hash_val = "$2b$12$52MOpByAvPYGOFQ/yJ1nZuDcZrPZLFyRoFiol5lGxKw1cAX5WMKXy"
result = pwd.verify("SecureP@ss123", hash_val)
print(f"Result: {result}")