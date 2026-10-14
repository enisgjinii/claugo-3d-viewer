"""Build an allowlisted customer review package; never invent source assets."""
from pathlib import Path
import hashlib
import json
import os
import shutil
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'delivery/package'
SOURCE = Path(os.environ.get('CLAUGO_SOURCE_3D', '/Users/enisgjini/Documents/transfer-01a10329'))
URL = 'https://claugo-3d-viewer.vercel.app/'

def copy(source, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)

def main():
    pdf = ROOT / 'delivery/CLAUGO_Phase1_Delivery.pdf'
    if not pdf.exists():
        raise SystemExit('Create and verify the Development Review PDF first.')
    # This generated directory is ignored, and contains only this script's copies.
    if DEST.exists():
        shutil.rmtree(DEST)
    DEST.mkdir(parents=True)
    for name in ['src', 'shopify']:
        shutil.copytree(ROOT / name, DEST / ('web/src' if name == 'src' else 'shopify'))
    for name in ['package.json', 'package-lock.json', 'index.html', 'vite.config.ts',
                 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', '.gitignore', 'README.md']:
        copy(ROOT / name, DEST / 'web' / name)
    for name in ['brand', 'draco']:
        shutil.copytree(ROOT / 'public' / name, DEST / 'web/public' / name)
    for name in ['Qanta_Hapur.glb', 'Qanta_Claugo.glb']:
        original = ROOT / 'public/models/claugo/optimized' / name
        copy(original, DEST / 'web/public/models/claugo/optimized' / name)
        copy(original, DEST / 'models' / name)
    for name in ['Qanta_Claugo.fbx', 'qanta_diffuse.png', 'qanta_normal.png',
                 'qanta_roughness.png', 'qanta_metalness.png']:
        copy(SOURCE / name, DEST / 'source-3d' / name)
    copy(ROOT / 'public/models/claugo/original/Qanta_Hapur.glb', DEST / 'source-3d/Qanta_Hapur.glb')
    copy(pdf, DEST / pdf.name)
    for name in ['PHASE1_READINESS.md', 'FIVERR_DELIVERY_BLOCKERS.txt']:
        copy(ROOT / 'delivery' / name, DEST / name)
    # The slim runtime package contains optimized assets. Asset-authoring tools
    # stay in the repository with the preserved original GLBs and QA evidence.
    manifest = json.loads((DEST / 'web/package.json').read_text())
    for name in ['optimize:models', 'inspect:models']:
        manifest['scripts'].pop(name, None)
    (DEST / 'web/package.json').write_text(json.dumps(manifest, indent=2) + '\n')
    (DEST / 'web/README.md').write_text(
        '# CLAUGO viewer source\n\n'
        'This is the slim runtime source package. Read ../PHASE1_READINESS.md '
        'and ../FIVERR_DELIVERY_BLOCKERS.txt before making completion claims.\n\n'
        'Node.js ^20.19.0 or >=22.12.0 is required by the installed Vite version '
        '(tested with Node 26.4.0). Inside this directory:\n\n'
        '```sh\nnpm install\nnpm run dev\nnpm run lint\nnpm run build\n'
        'npm run preview\nnpm run inspect:optimized\n```\n\n'
        'Deploy dist/ as a static Vite site. No backend or environment secrets '
        'are required. Runtime models are in public/models/claugo/optimized/; '
        'the Draco decoder is local in public/draco/. Original source/interchange '
        'assets are in ../source-3d/. Repository-only optimization and QA scripts '
        'are intentionally omitted from this slim runtime package.\n\n'
        'Initial query choices: ?color=ink|cognac&view=open|closed. Unknown '
        'values default to Ink/open; arbitrary model URLs are ignored. Cognac '
        'is a generated recolor preview requiring client approval. No separate '
        'organizer asset or native Blender project is included.\n\n'
        'Mobile controls use a compact top row with zoom/turntable behind More. '
        'Measured toolbar/panel clearance guides the full-canvas camera framing. '
        'WebP lowers download bytes, not decoded 4K GPU texture memory. Physical '
        'mobile acceptance remains unverified.\n\n'
        'Shopify: see ../shopify/README.md. Live theme installation is pending.\n')
    (DEST / 'source-3d/README_SOURCE.txt').write_text(
        'Actual supplied source/interchange files\n\n'
        'Qanta_Claugo.fbx is the original binary FBX, unchanged. Its texture links '
        'reference the original artist Windows paths. Relink the four included '
        'qanta_*.png maps after importing (for example Blender File > External Data '
        '> Find Missing Files). Qanta_Hapur.glb is the original supplied open tote.\n\n'
        'No native CLAUGO .blend or separate organizer model is available. '
        'This folder does not represent a complete native authoring project. '
        'Obtain the missing files or explicit acceptance of FBX/GLB interchange.\n')
    sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    dirty = bool(subprocess.check_output(['git', 'status', '--porcelain'], cwd=ROOT, text=True).strip())
    provenance = f'Base commit: {sha}; uncommitted delivery changes included.' if dirty else f'Source commit: {sha}'
    (DEST / 'README_DELIVERY.txt').write_text(
        'CLAUGO Phase 1 - Development Review\n\n'
        'STATUS: DO NOT DELIVER YET. This is a review/source handoff, not a final '
        'Phase 1 completion package.\n\n'
        f'Preview URL: {URL}\n{provenance}\n\n'
        'Contents:\n- web/: production viewer source and optimized runtime assets\n'
        '- models/: web-ready open and closed GLBs\n'
        '- source-3d/: actual closed FBX, its four maps, original open GLB\n'
        '- shopify/: responsive section and installation instructions\n'
        '- CLAUGO_Phase1_Delivery.pdf: Development Review with real screenshots\n'
        '- PHASE1_READINESS.md and FIVERR_DELIVERY_BLOCKERS.txt\n'
        '- MANIFEST_SHA256.json: checksums of included files\n\n'
        'Run locally, inside web/:\nnpm install\nnpm run dev\nnpm run build\n'
        'npm run preview\nnpm run lint\nnpm run inspect:optimized\n\n'
        'The runtime package omits original closed GLB duplication and repository '
        'QA/optimization tools. Preserved originals and optimization evidence remain '
        'in the Git repository. Runtime build requires no secrets or backend.\n\n'
        'Shopify: see shopify/README.md. Package ready for installation; no live '
        'client theme installation is claimed.\n\n'
        'Missing/approval items: genuine separate organizer model; approved Cognac '
        'texture/reference; dimensional approval; live Shopify installation; native '
        'authoring project or acceptance of the available FBX/GLB formats.\n\n'
        'Physical mobile GPU/pinch acceptance and native Safari testing remain '
        'separate from Chromium/WebKit viewport checks. WebP preserves 4K pixels '
        'and reduces transfer bytes, not decoded GPU map memory.\n\n'
        'Phase 2: organizer extraction, See What Fits Inside and Rimowa-style '
        'interactions are not included in this review handoff.\n')
    checksums = {str(p.relative_to(DEST)): hashlib.sha256(p.read_bytes()).hexdigest()
                 for p in sorted(DEST.rglob('*')) if p.is_file()}
    (DEST / 'MANIFEST_SHA256.json').write_text(json.dumps(checksums, indent=2) + '\n')
    archive = ROOT / 'delivery/CLAUGO_Phase1_Source.zip'
    with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for p in sorted(DEST.rglob('*')):
            if p.is_file():
                z.write(p, p.relative_to(DEST))
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        forbidden = {'node_modules', '.git', '__MACOSX', 'cache', 'dist', '.env'}
        assert not any(forbidden.intersection(Path(n).parts) or Path(n).name == '.DS_Store' for n in z.namelist())
        assert not any(n.endswith('.blend') for n in z.namelist())
        for name, digest in checksums.items():
            assert hashlib.sha256(z.read(name)).hexdigest() == digest
    print(json.dumps({'archive': str(archive), 'bytes': archive.stat().st_size,
                      'files': len(checksums)+1, 'integrity': 'PASS', 'provenance': provenance}, indent=2))

if __name__ == '__main__':
    main()
