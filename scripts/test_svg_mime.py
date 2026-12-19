import magic
svg_content = b'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="40"/></svg>'
mime_type = magic.from_buffer(svg_content, mime=True)
print(f'MIME type: {mime_type}')