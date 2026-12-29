from pypdf import PdfReader
text='\n'.join(p.extract_text() or '' for p in PdfReader('_shanken2.pdf').pages)
lines=text.split('\n')
for i in range(1515,1560): print(i,lines[i])
