from sqlalchemy import Column, Integer, String, JSON, DateTime, Float
from sqlalchemy.sql import func
from database import Base

class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, index=True)
    upload_date = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String, default="pending") # pending, processing, completed, failed, review_needed
    extracted_text = Column(String, nullable=True) # Check if this needs to be typically large
    structured_data = Column(JSON, nullable=True) # To store parsed fields like date, amount, vendor
    validation_errors = Column(JSON, nullable=True)
