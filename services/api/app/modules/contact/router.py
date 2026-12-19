from fastapi import APIRouter, status

from app.modules.contact.schemas import ContactRequest, ContactResponse

router = APIRouter(prefix="/contact", tags=["Contact"])


@router.post("", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
def submit_contact(contact: ContactRequest) -> ContactResponse:
    """Submit a contact form message."""
    # In production, this would send an email or store in a database.
    # For now, acknowledge receipt.
    return ContactResponse(
        message="Thank you for your message. We will get back to you shortly.",
    )
