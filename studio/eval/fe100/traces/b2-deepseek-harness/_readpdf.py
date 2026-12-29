from pypdf import PdfReader
r=PdfReader('_sbe1.pdf')
text='\n'.join(p.extract_text() or '' for p in r.pages)
idx=text.find('Bacon')
for i in range(len(text)):
 if 'Theorem' in text[i:i+200] and 'Goodman' in text[i:i+500]:
  print(text[i:i+2000]); break
