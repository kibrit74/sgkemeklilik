# SGK Asistan Test Belgeleri

Bu klasördeki PDF dosyaları yalnızca geliştirme, eğitim ve test amacıyla üretilir.

- Gerçek T.C. kimlik numarası içermez.
- Gerçek sağlık raporu, hizmet dökümü veya SGK kararı değildir.
- e-Devlet barkodlu SGK hizmet dökümü, SGK tahsis red kararı ve erişkin engelli sağlık kurulu raporu alanlarına benzeyen sentetik veriler kullanır.
- LLM analiz, belge yükleme, OCR, fixture kataloğu ve rapor üretimi senaryolarını güvenli şekilde denemek için kullanılır.

Üretilen ana test seti 10 PDF’den oluşur:

- 4 hizmet dökümü: yeterli 4A, eksik prim 4A, yeterli 4B, eksik süre 4A.
- 2 SGK red kararı: prim eksikliği ve sağlık kurulu oranı sınır altı.
- 4 engelli sağlık kurulu raporu: iki olumlu oran, bir sınır altı oran, bir süreli/kontrollü rapor.

Belgeleri yeniden üretmek için:

```bash
node scripts/generate-fixtures.mjs
```
