from fastapi import FastAPI, File, UploadFile, Depends, BackgroundTasks
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import shutil
import os
import uuid

import models, database, ocr_engine

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI()

# Mount frontend directory to serve static files
# app.mount("/", StaticFiles(directory="../frontend", html=True), name="frontend")
# We will do this slightly differently to allow API routes to take precedence

# CORS for development if frontend is run separately
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def process_invoice_task(invoice_id: int, file_path: str, db: Session):
    # This runs in background
    try:
        # Update status to processing
        invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
        invoice.status = "processing"
        db.commit()
        
        # Run OCR Pipeline
        result = ocr_engine.run_pipeline(file_path)
        
        # Update with result
        invoice.extracted_text = result["raw_text"]
        invoice.structured_data = result["structured_data"]
        invoice.status = "completed" # or "review_needed" based on validation
        db.commit()
        
    except Exception as e:
        print(f"Error processing invoice {invoice_id}: {e}")
        invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
        invoice.status = "failed"
        invoice.validation_errors = {"error": str(e)}
        db.commit()

@app.post("/api/upload")
async def upload_invoice(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # Save file
    file_extension = file.filename.split(".")[-1]
    unique_filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Create DB entry
    db_invoice = models.Invoice(filename=file.filename, status="pending")
    db.add(db_invoice)
    db.commit()
    db.refresh(db_invoice)
    
    # Trigger background task
    background_tasks.add_task(process_invoice_task, db_invoice.id, file_path, db)
    
    return {"message": "Upload successful, processing started", "id": db_invoice.id}

@app.get("/api/invoices")
def get_invoices(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    invoices = db.query(models.Invoice).offset(skip).limit(limit).all()
    return invoices

@app.get("/api/invoices/{invoice_id}")
def get_invoice(invoice_id: int, db: Session = Depends(get_db)):
    return db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()

# Serve frontend at root - must be last
app.mount("/", StaticFiles(directory="../frontend", html=True), name="static")
