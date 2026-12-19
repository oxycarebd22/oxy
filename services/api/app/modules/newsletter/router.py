from fastapi import APIRouter, status

from app.modules.newsletter.schemas import NewsletterSubscribeRequest, NewsletterSubscribeResponse

router = APIRouter(prefix="/newsletter", tags=["Newsletter"])


@router.post("", response_model=NewsletterSubscribeResponse, status_code=status.HTTP_201_CREATED)
def subscribe_newsletter(request: NewsletterSubscribeRequest) -> NewsletterSubscribeResponse:
    """Subscribe to the newsletter."""
    # In production, this would add the email to a mailing list service.
    return NewsletterSubscribeResponse(
        message="You have been subscribed to the newsletter.",
    )
