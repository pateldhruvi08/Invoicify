# Invoice Digitizer

An AI-powered invoice digitization system using FastAPI, Tesseract OCR, and a modern Glassmorphism UI.

## Project Structure

- **frontend/**: Contains the HTML/CSS/JS for the UI.
- **backend/**: Contains the FastAPI application and OCR logic.
- **uploads/**: Stores uploaded invoice images.
- **invoices.db**: SQLite database (created on first run).

## Setup & Run

1. **Install Dependencies**
   ```bash
   pip install -r backend/requirements.txt
   ```
   *Note: You also need [Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki) installed on your system and added to your PATH.*

2. **Run the Application**
   From the root `invoice` folder:
   ```bash
   uvicorn backend.main:app --reload
   ```

3. **Open in Browser**
   Go to: [http://localhost:8000](http://localhost:8000)

## Features

- **Upload**: Drag & drop invoice images or PDFs.
- **Processing**: Automatically processes images in the background using Tesseract OCR.
- **Dashboard**: View list of processed invoices with status and extracted data.
- **Real-time**: Auto-refreshes to show status updates.
