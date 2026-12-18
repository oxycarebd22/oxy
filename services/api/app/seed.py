"""Seed data script for development/demo purposes."""

import sys
import asyncio
from sqlalchemy import text


async def seed_database(engine, admin_email="admin@example.com", admin_password="admin123"):
    """Create initial seed data."""
    from app.config import settings
    from app.db import get_db_session
    from app.models import User, Site, Category, Author
    
    print("🌱 Seeding database...")
    
    async with get_db_session() as session:
        # Create admin user
        hashed = "not-hashed-in-demo-mode"  # Use real hashing in production
        
        admin_user = User(
            email=admin_email,
            hashed_password=hashed,
            full_name="Admin User",
            role="admin",
            is_verified=True
        )
        
        session.add(admin_user)
        print("✅ Created admin user")
        
        # Create default site (AI & Technology)
        ai_site = Site(
            domain="ai-tech.local",
            name="AI & Technology",
            description="Exploring artificial intelligence, machine learning, and technology trends",
            status="active"
        )
        session.add(ai_site)
        print("✅ Created default site (AI & Technology)")
        
        # Create categories
        tech_categories = [
            Category(slug="llms", name="LLMs", description="Large Language Models"),
            Category(slug="rag", name="RAG", description="Retrieval Augmented Generation"),
            Category(slug="mcp", name="MCP", description="Model Context Protocol"),
            Category(slug="agents", name="Agents", description="AI Agents and Workflows"),
        ]
        
        for cat in tech_categories:
            session.add(cat)
            print(f"✅ Created category: {cat.name}")
        
        # Create default author
        default_author = Author(
            slug="admin-author",
            name="Admin Author",
            bio="Default author for demo content"
        )
        session.add(default_author)
        print("✅ Created default author")
    
    print("\n🎉 Seeding complete!")
    print(f"\nTo access admin: {admin_email} / {admin_password}")
    print("\n⚠️  Remember to update .env with your SECRET_KEY before production use!")


def main():
    """Entry point."""
    from app.db import get_engine
    
    engine = get_engine()
    asyncio.run(seed_database(engine))


if __name__ == "__main__":
    main()
