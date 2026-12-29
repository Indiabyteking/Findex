from pypdf import PdfReader
text='\n'.join(p.extract_text() or '' for p in PdfReader('_sbe1.pdf').pages)
for term in ['Vk,U','Vk,ℓ','V (','Vˆ']:
 print('TERM',term, text.find(term))
# print pages with formula
for i,t in enumerate(text.split('\n')):
 if 'sk,U' in t or 'Vk,U' in t or 'Vk,ℓ' in t: print(i, t)
