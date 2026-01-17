import pytesseract
import cv2
import numpy as np
import os
import sys
from pdf2image import convert_from_path, pdfinfo_from_path
from pypdf import PdfReader

# SET TESSERACT PATH MANUALLY IF NEEDED (Common Windows Paths)
# pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

def preprocess_image(image_path):
    print(f"Processing file: {image_path}")
    
    # Check if file is PDF
    if image_path.lower().endswith('.pdf'):
        # 1. Try Native Text Extraction (No Poppler needed)
        try:
            reader = PdfReader(image_path)
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            
            # If we found substantial text, return it directly (bypass OCR)
            if len(text.strip()) > 10:
                print("Found digital text in PDF, skipping OCR.")
                return text # processed_img will be this text string
        except Exception as e:
            print(f"Native PDF extraction failed: {e}")

        # 2. If no text found (Scanned PDF), try Image Conversion (Needs Poppler)
        try:
            # Check if poppler is likely installed/configured
            # This is a basic check; real robustness requires checking the system PATH or specific env var
            # We will try to convert and catch the specific error
            images = convert_from_path(image_path, poppler_path=r'C:\Program Files\poppler\bin')
            
            if images:
                # Convert PIL image to OpenCV format
                open_cv_image = np.array(images[0]) 
                # Convert RGB to BGR 
                return open_cv_image[:, :, ::-1].copy() 
            else:
                 raise ValueError("PDF was empty or could not be converted.")
                 
        except Exception as e:
            error_msg = str(e)
            print(f"PDF Error: {error_msg}")
            if "poppler" in error_msg.lower():
                raise ImportError("Poppler is not installed or not in PATH. Please install Poppler for Windows to process PDFs.")
            raise e
    
    # Load image using OpenCV
    img = cv2.imread(image_path)
    if img is None:
         raise ValueError(f"Could not read image file at {image_path}. Format might not be supported.")
    
    return img

def extract_text(image):
    # Check if we already have text (from digital PDF)
    if isinstance(image, str):
        return image

    try:
        # Pre-processing for OCR
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        # Apply gentle thresholding
        thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]

        # Config: --oem 3 (Default engine), --psm 6 (Assume single uniform block of text)
        custom_config = r'--oem 3 --psm 3' 
        text = pytesseract.image_to_string(thresh, config=custom_config)
        return text
    except Exception as e:
        print(f"OCR Error: {e}")
        error_msg = str(e)
        if "tesseract" in error_msg.lower() or "not found" in error_msg.lower():
             return "Error: Tesseract OCR is not installed or not found in PATH."
        return f"Error during OCR extraction: {e}"

def parse_data(text):
    data = {
        "vendor": "Unknown",
        "date": "Unknown",
        "amount": "0.00",
        "invoice_number": "Unknown"
    }
    
    if not text:
        return data

    # Simple keyword parsing (Can be improved with Regex)
    lower_text = text.lower().split('\n')
    for line in lower_text:
        if "total" in line:
            # simple logic to find numbers in the same line
            words = line.split()
            for word in words:
                clean_word = word.replace('$', '').replace(',', '')
                try:
                    float(clean_word)
                    data["amount"] = clean_word
                except:
                    continue
                    
    return data

def run_pipeline(file_path):
    print(f"Starting pipeline for {file_path}")
    try:
        processed_img = preprocess_image(file_path)
        raw_text = extract_text(processed_img)
        structured_data = parse_data(raw_text)
        
        return {
            "raw_text": raw_text,
            "structured_data": structured_data
        }
    except Exception as e:
        print(f"Pipeline failed: {e}")
        return {
            "raw_text": f"Processing Failed: {str(e)}",
            "structured_data": {}
        }
