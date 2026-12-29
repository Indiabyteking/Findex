from pypdf import PdfReader
text='\n'.join(p.extract_text() or '' for p in PdfReader('_shanken.pdf').pages)
for i,line in enumerate(text.split('\n')):
 if 'Shanken' in line or '1 +' in line or 'Omega' in line: print(i,line)
