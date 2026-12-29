from pypdf import PdfReader
text='\n'.join(p.extract_text() or '' for p in PdfReader('_shanken.pdf').pages)
lines=text.split('\n')
for i in range(590,650): print(i,lines[i])
