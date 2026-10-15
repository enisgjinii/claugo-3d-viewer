"""Client delivery note for Cédric, using the real viewer screenshots."""
from pathlib import Path

from PIL import Image
from reportlab.lib.colors import Color
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / 'delivery/screenshots'
OUT = ROOT / 'delivery/CLAUGO_Fiverr_Delivery.pdf'
LOGO = Path('/tmp/claugo-logo-delivery.png')

pdfmetrics.registerFont(TTFont('Georgia', '/System/Library/Fonts/Supplemental/Georgia.ttf'))
pdfmetrics.registerFont(TTFont('Georgia-Bold', '/System/Library/Fonts/Supplemental/Georgia Bold.ttf'))
pdfmetrics.registerFont(TTFont('Georgia-Italic', '/System/Library/Fonts/Supplemental/Georgia Italic.ttf'))

W, H = A4
M = 48
PAGES = 9
INK = Color(0x1c / 255, 0x19 / 255, 0x17 / 255)
MUTED = Color(0x6f / 255, 0x67 / 255, 0x5f / 255)
CREAM = Color(0xf3 / 255, 0xf0 / 255, 0xea / 255)
COGNAC = Color(0x87 / 255, 0x48 / 255, 0x29 / 255)
LINE = Color(0x1c / 255, 0x19 / 255, 0x17 / 255, alpha=0.14)
PREVIEW = 'https://claugo-3d-viewer.vercel.app/'


def prepare_logo() -> None:
    image = Image.open(ROOT / 'public/brand/claugo-logo.webp').convert('RGBA')
    pixels = []
    for red, green, blue, alpha in image.getdata():
        if red > 236 and green > 236 and blue > 236:
            pixels.append((red, green, blue, 0))
        else:
            pixels.append((red, green, blue, alpha))
    image.putdata(pixels)
    image.save(LOGO)


def new_page(pdf: canvas.Canvas) -> None:
    pdf.setFillColor(CREAM)
    pdf.rect(0, 0, W, H, fill=1, stroke=0)


def footer(pdf: canvas.Canvas, page: int) -> None:
    pdf.setStrokeColor(LINE)
    pdf.setLineWidth(0.4)
    pdf.line(M, 40, W - M, 40)
    pdf.setFillColor(MUTED)
    pdf.setFont('Helvetica', 8)
    pdf.drawString(M, 26, 'CLAUGO  ·  Delivery  ·  15 October 2026')
    pdf.drawRightString(W - M, 26, f'{page}  /  {PAGES}')


def paragraph(pdf: canvas.Canvas, content: str, x: float, y: float, width: float, font: str, size: float, leading: float, color: Color) -> float:
    pdf.setFillColor(color)
    pdf.setFont(font, size)
    line = ''
    for word in content.split():
        trial = word if not line else f'{line} {word}'
        if pdf.stringWidth(trial, font, size) <= width:
            line = trial
            continue
        pdf.drawString(x, y, line)
        y -= leading
        line = word
    if line:
        pdf.drawString(x, y, line)
        y -= leading
    return y


def eyebrow(pdf: canvas.Canvas, label: str, y: float) -> None:
    pdf.setFillColor(COGNAC)
    pdf.setFont('Helvetica', 8)
    pdf.drawString(M, y, label.upper())


def shot(pdf: canvas.Canvas, page: int, kicker: str, title: str, filename: str, caption: str) -> None:
    new_page(pdf)
    eyebrow(pdf, kicker, H - 58)
    pdf.setFillColor(INK)
    pdf.setFont('Georgia', 22)
    pdf.drawString(M, H - 86, title)
    reader = ImageReader(str(SHOTS / filename))
    iw, ih = reader.getSize()
    maxw = W - 2 * M
    maxh = 520
    scale = min(maxw / iw, maxh / ih)
    dw, dh = iw * scale, ih * scale
    top = H - 112
    pdf.drawImage(reader, (W - dw) / 2, top - dh, width=dw, height=dh, mask='auto')
    paragraph(pdf, caption, M, top - dh - 28, W - 2 * M, 'Helvetica', 10, 14, INK)
    footer(pdf, page)
    pdf.showPage()


def main() -> None:
    prepare_logo()
    pdf = canvas.Canvas(str(OUT), pagesize=A4, pageCompression=1)
    pdf.setTitle('CLAUGO — Delivery')
    pdf.setAuthor('Enis Gjini')
    pdf.setSubject('Interactive 3D viewer delivery for Cédric Maes')

    new_page(pdf)
    logo = ImageReader(str(LOGO))
    lw, lh = logo.getSize()
    logo_w = 148
    logo_h = logo_w * lh / lw
    pdf.drawImage(logo, (W - logo_w) / 2, H - 118, width=logo_w, height=logo_h, mask='auto')
    pdf.setFillColor(COGNAC)
    pdf.rect((W - 36) / 2, H - 142, 36, 1.2, fill=1, stroke=0)
    pdf.setFillColor(MUTED)
    pdf.setFont('Helvetica', 8)
    pdf.drawCentredString(W / 2, H - 164, 'PHASE 1   ·   15 OCTOBER 2026')
    pdf.setFillColor(INK)
    pdf.setFont('Georgia', 32)
    pdf.drawCentredString(W / 2, H - 206, 'Delivery')
    pdf.setFont('Georgia-Italic', 13)
    pdf.drawCentredString(W / 2, H - 228, 'Interactive 3D viewer for the CLAUGO tote')
    pdf.setFillColor(MUTED)
    pdf.setFont('Helvetica', 9)
    pdf.drawCentredString(W / 2, H - 252, 'Prepared for Cédric Maes')

    y = paragraph(
        pdf,
        'Cédric, the viewer is ready to open. Turn the tote, look inside, switch between Ink and Cognac, and compare the two colourways on desktop or on your phone. This note shows each view and how to use it.',
        M,
        H - 300,
        W - 2 * M,
        'Helvetica',
        11,
        16,
        INK,
    )
    y -= 18
    pdf.setStrokeColor(LINE)
    pdf.setLineWidth(0.6)
    pdf.roundRect(M, y - 78, W - 2 * M, 92, 8, fill=0, stroke=1)
    pdf.setFillColor(MUTED)
    pdf.setFont('Helvetica', 8)
    pdf.drawString(M + 16, y - 4, 'OPEN THE PREVIEW')
    pdf.setFillColor(INK)
    pdf.setFont('Helvetica', 11)
    pdf.drawString(M + 16, y - 26, PREVIEW)
    pdf.linkURL(PREVIEW, (M + 16, y - 32, W - M - 16, y - 12), relative=0)
    pdf.setFillColor(MUTED)
    pdf.setFont('Helvetica', 9)
    pdf.drawString(M + 16, y - 48, 'No login. Works in the browser. Drag to turn, scroll to zoom.')
    footer(pdf, 1)
    pdf.showPage()

    new_page(pdf)
    eyebrow(pdf, 'What you received', H - 58)
    pdf.setFillColor(INK)
    pdf.setFont('Georgia', 22)
    pdf.drawString(M, H - 86, 'The viewer')
    y = paragraph(
        pdf,
        'A studio presentation of the supplied tote. The original files are unchanged. The version on the web is a lighter copy of the same model and the same 4K print.',
        M,
        H - 118,
        W - 2 * M,
        'Helvetica',
        11,
        16,
        INK,
    )
    items = [
        ('Turn it', 'A full 360° orbit. Drag on desktop, swipe on a phone.'),
        ('Zoom', 'Scroll, pinch, or the plus and minus buttons. Reset returns to the overview.'),
        ('Five cameras', 'Overview, Front, Side, Interior, and Detail, from the bar at the bottom.'),
        ('Open and closed', 'The open tote is the main view. Closed is one switch away.'),
        ('Two colourways', 'Ink, as supplied, and Cognac #874829. Leather, lining, hardware, logo, and stitching stay as they are.'),
        ('Compare', 'Both colours side by side, on one shared camera. On a phone they stack.'),
        ('Turntable', 'A slow spin you can stop by touching the bag.'),
        ('Phone and desktop', 'The same viewer, with a compact bar on a small screen and fullscreen when you want the bag alone.'),
    ]
    y -= 16
    for title, body in items:
        pdf.setFillColor(COGNAC)
        pdf.circle(M + 3, y + 3, 2.2, fill=1, stroke=0)
        pdf.setFillColor(INK)
        pdf.setFont('Georgia', 12)
        pdf.drawString(M + 16, y, title)
        y -= 16
        y = paragraph(pdf, body, M + 16, y, W - 2 * M - 16, 'Helvetica', 10, 14, MUTED)
        y -= 10
    footer(pdf, 2)
    pdf.showPage()

    shot(
        pdf,
        3,
        '01  —  Open',
        'Ink',
        '01-desktop-open-ink.png',
        'The supplied open tote. Handles, white stitching, navy lining, zipper, and the logo plate are the authored materials. Drag anywhere on the bag to orbit.',
    )
    shot(
        pdf,
        4,
        '02  —  Colour',
        'Cognac',
        '03-desktop-cognac.png',
        'The second fabric colour, #874829. The print ground becomes cognac, the light ribbons go black, and the white ribbons stay white. Hover a swatch to see the hex, RGB, and HSL, then click a line to copy it.',
    )
    shot(
        pdf,
        5,
        '03  —  Inside',
        'Interior',
        '02-desktop-interior.png',
        'Interior looks down into the real open tote: navy lining, zipper, and the inner pocket. From here you can still orbit and zoom.',
    )
    shot(
        pdf,
        6,
        '04  —  Closed',
        'Closed tote',
        '04-desktop-closed.png',
        'The closed tote, on the same studio and the same controls. Switch it from the bar at the bottom. Opening the interior camera returns to the open tote.',
    )
    shot(
        pdf,
        7,
        '05  —  Compare',
        'Ink beside Cognac',
        '06-color-comparison.png',
        'Compare locks the two colourways to one camera. Turn either bag and the other follows. Done returns you to the single viewer.',
    )
    shot(
        pdf,
        8,
        '06  —  Phone',
        'On a phone',
        '05-mobile-open.png',
        'At phone width the colours, reset, fullscreen, and more controls sit on one row. Cameras, open or closed, and compare stay in the bar at the bottom. Zoom and the turntable are inside More.',
    )

    new_page(pdf)
    eyebrow(pdf, 'Using it', H - 58)
    pdf.setFillColor(INK)
    pdf.setFont('Georgia', 22)
    pdf.drawString(M, H - 86, 'Links, colour, and the shop')
    y = H - 122
    links = [
        ('Ink, open', PREVIEW + '?color=ink&view=open'),
        ('Cognac, open', PREVIEW + '?color=cognac&view=open'),
        ('Closed', PREVIEW + '?view=closed'),
    ]
    for label, url in links:
        pdf.setFillColor(INK)
        pdf.setFont('Georgia', 11)
        pdf.drawString(M, y, label)
        pdf.setFillColor(MUTED)
        pdf.setFont('Helvetica', 9)
        pdf.drawString(M + 108, y, url)
        pdf.linkURL(url, (M + 108, y - 3, W - M, y + 11), relative=0)
        y -= 22

    y -= 8
    pdf.setStrokeColor(LINE)
    pdf.line(M, y, W - M, y)
    y -= 28
    pdf.setFillColor(INK)
    pdf.setFont('Georgia', 14)
    pdf.drawString(M, y, 'The two colours')
    y -= 22
    colours = [
        ('Ink', '#14181E', 'rgb(20, 24, 30)', 'The colourway in the supplied file.'),
        ('Cognac', '#874829', 'rgb(135, 72, 41)', 'The second fabric. hsl(20, 53%, 35%).'),
    ]
    for name, hex_code, rgb, note in colours:
        swatch = INK if name == 'Ink' else COGNAC
        pdf.setFillColor(swatch)
        pdf.circle(M + 7, y + 3, 7, fill=1, stroke=0)
        pdf.setFillColor(INK)
        pdf.setFont('Georgia', 11)
        pdf.drawString(M + 24, y, name)
        pdf.setFont('Helvetica', 9)
        pdf.setFillColor(MUTED)
        pdf.drawString(M + 92, y, f'{hex_code}    {rgb}    {note}')
        y -= 24

    y -= 10
    pdf.setStrokeColor(LINE)
    pdf.line(M, y, W - M, y)
    y -= 28
    pdf.setFillColor(INK)
    pdf.setFont('Georgia', 14)
    pdf.drawString(M, y, 'On the product page')
    y -= 20
    y = paragraph(
        pdf,
        'A Shopify section is in the package, with the steps to add it to the theme. It embeds this preview and does not touch the cart or checkout. Share theme access and I will place it on the product page with you, or your theme editor can paste the section and set the preview address above.',
        M,
        y,
        W - 2 * M,
        'Helvetica',
        10,
        14,
        INK,
    )
    y -= 12
    y = paragraph(
        pdf,
        'The web copies are smaller to download: about 56% for the open tote and 42% for the closed tote, with the same picture. Source files, the closed-tote FBX, and the texture maps are in the package beside this note.',
        M,
        y,
        W - 2 * M,
        'Helvetica',
        10,
        14,
        INK,
    )
    y -= 12
    y = paragraph(
        pdf,
        'Send the organizer model when you have it and I will add that view. The extraction sequence and “see what fits inside” stay as the next phase.',
        M,
        y,
        W - 2 * M,
        'Helvetica',
        10,
        14,
        INK,
    )
    footer(pdf, 9)
    pdf.showPage()
    pdf.save()
    print(OUT)


if __name__ == '__main__':
    main()
