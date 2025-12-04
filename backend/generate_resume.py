from reportlab.pdfgen import canvas

def create_resume():
    c = canvas.Canvas("sample_resume.pdf")
    c.drawString(100, 750, "John Doe")
    c.drawString(100, 730, "Software Engineer")
    c.drawString(100, 700, "Experience:")
    c.drawString(100, 680, "- Built a Resume Analyzer using Next.js and FastAPI")
    c.drawString(100, 660, "- optimized Docker builds")
    c.drawString(100, 630, "Skills: Python, JavaScript, Docker, SQL")
    c.save()

if __name__ == "__main__":
    create_resume()
