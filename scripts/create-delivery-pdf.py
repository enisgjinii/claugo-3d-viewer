"""Simple seven-page review using real application screenshots."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.lib.colors import Color
from textwrap import wrap

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'delivery/CLAUGO_Phase1_Delivery.pdf'
W, H = A4
M = 48
INK = Color(.12, .12, .12)
c = canvas.Canvas(str(OUTPUT), pagesize=A4, pageCompression=1)
c.setTitle('CLAUGO Phase 1 - Development Review')
c.setAuthor('Enis Gjini')
c.setSubject('Development review; contracted Phase 1 remains incomplete')

def text(lines, y, size=10, leading=16):
    c.setFillColor(INK)
    c.setFont('Helvetica', size)
    for line in lines:
        c.drawString(M, y, line)
        y -= leading
    return y

def para(content, y, width=85, size=10):
    return text(wrap(content, width), y, size) - 8

def header(title):
    c.setFillColor(INK)
    c.setFont('Helvetica-Bold', 15)
    c.drawString(M, H-M-12, title)

def footer(page):
    c.setFillColor(INK)
    c.setFont('Helvetica', 8)
    c.drawString(M, 31, 'CLAUGO | Development Review | October 2026')
    c.drawRightString(W-M, 31, f'{page} / 7')

def screenshot_page(page, title, filename, caption, note=None):
    header(title)
    reader = ImageReader(str(ROOT / 'delivery/screenshots' / filename))
    iw, ih = reader.getSize()
    maxw, maxh = W-2*M, H-280
    scale = min(maxw/iw, maxh/ih)
    dw, dh = iw*scale, ih*scale
    top = H-114
    c.drawImage(reader, (W-dw)/2, top-dh, width=dw, height=dh)
    y = top-dh-27
    y = para(caption, y, width=90, size=9)
    if note:
        para(note, y-5, width=90, size=9)
    footer(page)
    c.showPage()

header('CLAUGO Phase 1 - Development Review')
y = text(['Prepared for Cédric', 'October 2026'], H-117, size=11, leading=20)
y = text(['Preview URL:'], y-28)
c.setFont('Helvetica', 10)
c.drawString(M, y, 'https://claugo-3d-viewer.vercel.app/')
c.linkURL('https://claugo-3d-viewer.vercel.app/', (M,y-3,W-M,y+12), relative=0)
y = para('Source package included separately: CLAUGO_Phase1_Source.zip.', y-40)
y = para('This document shows the current viewer using real application screenshots. It is a development review, not a final Phase 1 delivery.', y-22)
y = para('The separate organizer model is missing. Cognac is generated from the supplied Ink texture and requires client reference or approval. Physical dimensions have not been independently verified.', y-12)
y = para('The Shopify integration package is ready for installation. Live client theme installation and acceptance have not occurred. The available source handoff includes the actual FBX, texture maps and open GLB; the native Blender project is absent.', y-12)
y = para('Recommendation: do not submit this as a completed Phase 1 Fiverr delivery until the remaining obligations are resolved.', y-12)
footer(1)
c.showPage()
screenshot_page(2, 'Open Tote - Desktop', '01-desktop-open-ink.png',
                'Supplied open tote with 360-degree viewing and zoom. Original geometry and 4K texture detail are retained in the optimized web asset.')
screenshot_page(3, 'Interior View', '02-desktop-interior.png',
                'The real open tote exposes the interior. The Interior camera provides an inspection angle that can be rotated and zoomed.')
screenshot_page(4, 'Colour Preview', '03-desktop-cognac.png',
                'Reversible Ink / Cognac colour switching is implemented.',
                'Cognac is a generated recolour preview, not a supplied second-colour texture. Factual colour accuracy requires client reference or approval.')
screenshot_page(5, 'Closed Product View', '04-desktop-closed.png',
                'The supplied closed tote is available as an additional product view. Advanced open/close interaction is not a contracted Phase 1 requirement.')
screenshot_page(6, 'Mobile Viewer', '05-mobile-open.png',
                'Responsive mobile presentation captured from the real application at 390 x 844.',
                'Chromium and WebKit viewport checks cover the implementation. Physical mobile GPU/pinch acceptance and native Safari testing remain separate.')
header('Review Package Summary')
y = H-112
y = text(['Included in the review/source package:'], y, 11)
for line in ['Interactive 3D viewer with open/interior presentation',
             '360-degree viewing, zoom, camera presets and colour switching',
             'Responsive desktop/mobile implementation',
             'Shopify section package and installation instructions',
             'Optimized web-ready open and closed GLBs',
             'Web source code',
             'Actual closed-tote FBX, four maps and original open GLB']:
    y = para('- '+line, y-3, 86)
y = text(['Required before final Phase 1 delivery:'], y-20, 11)
for line in ['Genuine separate organizer model and relevant source assets',
             'Approved Cognac reference and dimensional confirmation',
             'Live Shopify installation and client product-page validation',
             'Native authoring project or accepted FBX/GLB source handoff']:
    y = para('- '+line, y-3, 86)
y = para('WebP optimization lowers download size by 56% for open and 42% for closed, with identical decoded texture pixels. It does not lower decoded GPU texture memory.', y-15, 86, 9)
y = para('Phase 2 is separate: future organizer extraction, See What Fits Inside and the Rimowa-inspired interactive experience.', y-10, 86, 9)
footer(7)
c.save()
print(OUTPUT)
