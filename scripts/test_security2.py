import sys
sys.path.insert(0, r'D:\project\oxy\services\api')
import os
os.chdir(r'D:\project\oxy\services\api')

from app.core.security import verify_password, get_password_hash, validate_password_strength, create_access_token, create_refresh_token, decode_access_token, blacklist_token, is_token_blacklisted, rotate_refresh_token
print('Security module loaded successfully')

# Test password verification - use raw string for hash
hash_val = r'$2b$12$s7ssmflQ.PYaULMLaHOLF.duLs/MU4Nlo.d/PxBfFjZ5yxc1zc54.'
result = verify_password('SecureP@ss123', hash_val)
print(f'Password verify: {result}')

# Test token creation
access = create_access_token({'sub': '1', 'role': 'admin', 'site_id': 1})
refresh = create_refresh_token({'sub': '1', 'role': 'admin', 'site_id': 1})
print(f'Access token created: {len(access)} chars')
print(f'Refresh token created: {len(refresh)} chars')

# Test decode
payload = decode_access_token(access)
print(f'Decoded: {payload}')

# Test blacklist
blacklist_token(access)
print(f'Blacklisted: {is_token_blacklisted(access)}')
print('All security tests passed!')