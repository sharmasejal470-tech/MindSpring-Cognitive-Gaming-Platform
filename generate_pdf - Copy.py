import os
import re
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, HRFlowable, Preformatted
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT

md_path = r'Conference_Paper_Draft.md'
pdf_path = r'Conference_Paper_Draft.pdf'

with open(md_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

doc = SimpleDocTemplate(
    pdf_path,
    pagesize=letter,
    rightMargin=54,
    leftMargin=54,
    topMargin=54,
    bottomMargin=54
)

styles = getSampleStyleSheet()

# Custom Styles
title_style = ParagraphStyle(
    'DocTitle',
    parent=styles['Normal'],
    fontName='Helvetica-Bold',
    fontSize=16,
    leading=20,
    alignment=TA_CENTER,
    textColor=colors.HexColor('#1A365D'),
    spaceAfter=12
)

author_style = ParagraphStyle(
    'DocAuthor',
    parent=styles['Normal'],
    fontName='Helvetica-Oblique',
    fontSize=9.5,
    leading=13,
    alignment=TA_CENTER,
    textColor=colors.HexColor('#2D3748'),
    spaceAfter=12
)

h1_style = ParagraphStyle(
    'Heading1_Custom',
    parent=styles['Normal'],
    fontName='Helvetica-Bold',
    fontSize=12,
    leading=15,
    textColor=colors.HexColor('#1A365D'),
    spaceBefore=14,
    spaceAfter=6,
    keepWithNext=True
)

h2_style = ParagraphStyle(
    'Heading2_Custom',
    parent=styles['Normal'],
    fontName='Helvetica-Bold',
    fontSize=10.5,
    leading=13.5,
    textColor=colors.HexColor('#2B6CB0'),
    spaceBefore=10,
    spaceAfter=4,
    keepWithNext=True
)

body_style = ParagraphStyle(
    'Body_Custom',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=9,
    leading=13,
    alignment=TA_JUSTIFY,
    textColor=colors.HexColor('#1A202C'),
    spaceAfter=6
)

bullet_style = ParagraphStyle(
    'Bullet_Custom',
    parent=styles['Normal'],
    fontName='Helvetica',
    fontSize=9,
    leading=13,
    textColor=colors.HexColor('#1A202C'),
    leftIndent=15,
    spaceAfter=4
)

code_style = ParagraphStyle(
    'Code_Custom',
    parent=styles['Normal'],
    fontName='Courier',
    fontSize=7,
    leading=8.5,
    textColor=colors.HexColor('#2D3748'),
    backColor=colors.HexColor('#F7FAFC'),
    borderColor=colors.HexColor('#E2E8F0'),
    borderWidth=1,
    borderPadding=6,
    spaceBefore=6,
    spaceAfter=8
)

story = []
in_code = False
code_lines = []

def clean_md(text):
    text = text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    text = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', text)
    text = re.sub(r'\*(.*?)\*', r'<i>\1</i>', text)
    text = re.sub(r'`(.*?)`', r'<font face="Courier" size="8" color="#2B6CB0"><b>\1</b></font>', text)
    return text.strip()

i = 0
while i < len(lines):
    line = lines[i]
    stripped = line.strip()

    if not stripped:
        i += 1
        continue

    # Title
    if stripped.startswith('# '):
        story.append(Paragraph(clean_md(stripped[2:]), title_style))
        i += 1
        continue

    # Authors block
    if stripped.startswith('**Authors:**'):
        author_text = clean_md(stripped)
        i += 1
        while i < len(lines) and (lines[i].strip().startswith('$^') or lines[i].strip().startswith('**Authors:**')):
            author_text += '<br/>' + clean_md(lines[i].strip())
            i += 1
        story.append(Paragraph(author_text, author_style))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E2E8F0'), spaceBefore=4, spaceAfter=10))
        continue

    # Headings
    if stripped.startswith('## '):
        story.append(Paragraph(clean_md(stripped[3:]), h1_style))
        i += 1
        continue
    if stripped.startswith('### '):
        story.append(Paragraph(clean_md(stripped[4:]), h2_style))
        i += 1
        continue

    # Code block / ASCII diagram
    if stripped.startswith('```'):
        if in_code:
            in_code = False
            code_text = ''.join(code_lines)
            story.append(Preformatted(code_text, code_style))
            code_lines = []
        else:
            in_code = True
            code_lines = []
        i += 1
        continue

    if in_code:
        code_lines.append(line)
        i += 1
        continue

    # Markdown Table
    if stripped.startswith('|'):
        table_rows = []
        while i < len(lines) and lines[i].strip().startswith('|'):
            t_line = lines[i].strip()
            if '---' in t_line:
                i += 1
                continue
            cells = [clean_md(c.strip()) for c in t_line.split('|')[1:-1]]
            if cells:
                table_rows.append(cells)
            i += 1
        
        if table_rows:
            formatted_table_data = []
            for r_idx, row in enumerate(table_rows):
                formatted_row = []
                for cell in row:
                    p_style = ParagraphStyle(
                        'TableCellHeader' if r_idx == 0 else 'TableCellBody',
                        parent=styles['Normal'],
                        fontName='Helvetica-Bold' if r_idx == 0 else 'Helvetica',
                        fontSize=8,
                        leading=10,
                        textColor=colors.HexColor('#1A365D') if r_idx == 0 else colors.HexColor('#2D3748')
                    )
                    formatted_row.append(Paragraph(cell, p_style))
                formatted_row_clean = formatted_row
                formatted_table_data.append(formatted_row_clean)

            col_count = len(table_rows[0])
            avail_width = letter[0] - 108
            col_w = avail_width / col_count

            t_flowable = Table(formatted_table_data, colWidths=[col_w]*col_count)
            t_flowable.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#EDF2F7')),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E0')),
                ('TOPPADDING', (0,0), (-1,-1), 4),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
                ('LEFTPADDING', (0,0), (-1,-1), 5),
                ('RIGHTPADDING', (0,0), (-1,-1), 5),
                ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ]))
            story.append(Spacer(1, 4))
            story.append(t_flowable)
            story.append(Spacer(1, 6))
        continue

    # Bullet lists
    if stripped.startswith('* ') or stripped.startswith('- '):
        story.append(Paragraph('&bull; ' + clean_md(stripped[2:]), bullet_style))
        i += 1
        continue
    if re.match(r'^\d+\.', stripped):
        num = stripped.split('.')[0]
        content = stripped[len(num)+1:].strip()
        story.append(Paragraph(f'<b>{num}.</b> ' + clean_md(content), bullet_style))
        i += 1
        continue

    # Paragraph Body
    story.append(Paragraph(clean_md(stripped), body_style))
    i += 1

def add_footer(canvas, doc):
    canvas.saveState()
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(colors.HexColor('#718096'))
    canvas.drawString(54, 30, 'MindSpring: Adaptive Cognitive Gaming Platform for Dementia Patients')
    canvas.drawRightString(letter[0] - 54, 30, f'Page {doc.page}')
    canvas.setStrokeColor(colors.HexColor('#E2E8F0'))
    canvas.setLineWidth(0.5)
    canvas.line(54, 42, letter[0] - 54, 42)
    canvas.restoreState()

doc.build(story, onFirstPage=add_footer, onLaterPages=add_footer)
print(f'PDF GENERATED SUCCESSFULLY! File size: {os.path.getsize(pdf_path)} bytes')
